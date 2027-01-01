import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';
import { appOrigin } from '../../shared/site.ts';

// Retired price IDs that old links may still send, mapped to their plan key.
const PRICE_TO_PLAN = {
  'price_1Tcjv2GjV1Qo4p4LKt36Qo1F': 'starter_monthly',
  'price_1Tcjv3GjV1Qo4p4LJPH9Zydf': 'starter_annual',
  'price_1Tcjv3GjV1Qo4p4LWHmc6FdI': 'pro_monthly',
  'price_1Tcjv3GjV1Qo4p4LQqQ8i6Cg': 'pro_annual',
};

// Subscription catalog — the ONLY source of truth for what a subscription costs. Amounts are
// in cents and must match /pricing (src/pages/Pricing.jsx) and PLAN_PRICING in src/lib/plan.js.
// Charged via inline price_data, so the browser can never choose the amount. Annual = ~20% off.
const SUBSCRIPTION_CATALOG = {
  // Starter raised $29 -> $49 on 2026-11-01 for NEW signups. Existing subscriptions keep the price they were
  // created with (Stripe stores it on the subscription), so nobody already subscribed is repriced.
  starter_monthly: { tier: 'Starter', amount: 4900,   interval: 'month', trial_days: 7 },
  starter_annual:  { tier: 'Starter', amount: 47000,  interval: 'year',  trial_days: 7 },
  pro_monthly:     { tier: 'Pro',     amount: 9900,   interval: 'month', trial_days: 7 },
  pro_annual:      { tier: 'Pro',     amount: 95000,  interval: 'year',  trial_days: 7 },
  agency_monthly:  { tier: 'Agency',  amount: 24900,  interval: 'month', trial_days: 7 },
  agency_annual:   { tier: 'Agency',  amount: 239000, interval: 'year',  trial_days: 7 },
  agency_plus_monthly: { tier: 'Agency Plus', amount: 49900,  interval: 'month', trial_days: 7 },
  agency_plus_annual:  { tier: 'Agency Plus', amount: 479000, interval: 'year',  trial_days: 7 },
};

// Subscriptions in these states still bill, or can start billing again.
const LIVE_STATUSES = new Set(['active', 'trialing', 'past_due', 'unpaid', 'paused']);

// The caller's own live subscription for this app, confirmed with Stripe. A stored id that
// Stripe no longer knows is skipped; any other Stripe failure stops checkout, because
// guessing "none" would bill the customer twice.
async function findLiveSubscription(stripe, user, rows) {
  const ids = new Set([user.stripe_subscription_id, ...rows.map((r) => r.stripe_subscription_id)]
    .filter((id) => String(id || '').startsWith('sub_')));
  for (const id of ids) {
    try {
      const sub = await stripe.subscriptions.retrieve(id);
      if (sub && LIVE_STATUSES.has(sub.status)) return sub;
    } catch (e) {
      if (e?.code !== 'resource_missing') throw e;
    }
  }
  return null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);

    const origin = appOrigin(req);
    if (!origin) return Response.json({ error: 'Missing app URL' }, { status: 400 });

    const { plan: requestedPlan, price_id: requestedPriceId, referral_code } = await req.json().catch(() => ({}));
    const plan = typeof requestedPlan === 'string' ? requestedPlan : PRICE_TO_PLAN[String(requestedPriceId)];
    const offer = Object.hasOwn(SUBSCRIPTION_CATALOG, plan || '') ? SUBSCRIPTION_CATALOG[plan] : null;
    if (!offer) return Response.json({ error: 'Invalid plan' }, { status: 400 });
    if (!user) return Response.json({ error: 'Sign in to start checkout.', code: 'AUTH_REQUIRED' }, { status: 401 });

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    const email = user.email;
    const svc = base44.asServiceRole.entities;
    const subscriptions = await svc.Subscription.filter({ user_email: email });

    // One subscription per account: an existing subscriber changes plans in the billing portal.
    const live = await findLiveSubscription(stripe, user, subscriptions);
    if (live) {
      const portal = await stripe.billingPortal.sessions.create({
        customer: typeof live.customer === 'string' ? live.customer : live.customer.id,
        return_url: `${origin}/billing`,
      });
      return Response.json({ url: portal.url, existing_subscription: true });
    }

    // Referral discount: Pro plans only, once per account, never on your own code.
    let couponId = null;
    let referralId = null;
    const referralCode = String(referral_code || '').trim().toUpperCase();
    if (plan.startsWith('pro_') && referralCode) {
      const [codeRecords, existingDiscount] = await Promise.all([
        svc.ReferralCode.filter({ code: referralCode, status: 'active' }),
        svc.Referral.filter({ referred_email: email, discount_applied: true }),
      ]);
      if (codeRecords[0] && codeRecords[0].user_email !== email && existingDiscount.length === 0) {
        const referrals = await svc.Referral.filter({ referred_email: email, referral_code: referralCode });
        referralId = referrals[0]?.id || null;
        const coupon = await stripe.coupons.create({
          percent_off: 50, duration: 'repeating', duration_in_months: 3,
          name: `OneClick referral ${referralCode}`,
          metadata: { base44_app_id: Deno.env.get('BASE44_APP_ID'), referral_code: referralCode, referred_email: email },
        });
        couponId = coupon.id;
      }
    }

    const metadata = {
      base44_app_id: Deno.env.get('BASE44_APP_ID'),
      user_email: email,
      plan,
      referral_code: referralCode,
      referral_id: referralId || '',
      referral_discount_applied: couponId ? 'true' : 'false',
      referral_coupon_id: couponId || '',
    };

    // The free trial is for first-time subscribers only.
    const hadSubscription = subscriptions.length > 0 || String(user.stripe_subscription_id || '').startsWith('sub_');

    const session = await stripe.checkout.sessions.create(
      {
        mode: 'subscription',
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: offer.amount,
            recurring: { interval: offer.interval },
            product_data: { name: `OneClick Surplus Funds — ${offer.tier}`, metadata: { plan } },
          },
        }],
        customer_email: email,
        success_url: `${origin}/upgrade?status=success`,
        cancel_url: `${origin}/upgrade?status=cancelled`,
        ...(couponId ? { discounts: [{ coupon: couponId }] } : {}),
        expires_at: Math.floor(Date.now() / 1000) + 1800, // 30-minute session expiry
        metadata,
        subscription_data: { metadata, ...(hadSubscription ? {} : { trial_period_days: offer.trial_days }) },
        saved_payment_method_options: { payment_method_save: 'enabled' },
      },
      // Same caller, site, plan and coupon within five minutes reuses one session (double-clicks, retries).
      { idempotencyKey: `checkout-${new URL(origin).host}-${email}-${plan}-${couponId || 'none'}-${hadSubscription ? 'notrial' : 'trial'}-${Math.floor(Date.now() / 300000)}` },
    );

    return Response.json({ url: session.url, referral_discount_applied: !!couponId });
  } catch (error) {
    console.error('createCheckoutSession error:', error?.message || error);
    return Response.json({ error: 'Could not start checkout' }, { status: 500 });
  }
}
