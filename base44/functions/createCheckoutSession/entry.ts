import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Price IDs mapped to plan keys — must match lib/plan.js
const PRICE_TO_PLAN = {
  'price_1Tcjv2GjV1Qo4p4LKt36Qo1F': 'starter_monthly',
  'price_1Tcjv3GjV1Qo4p4LJPH9Zydf': 'starter_annual',
  'price_1Tcjv3GjV1Qo4p4LWHmc6FdI': 'pro_monthly',
  'price_1Tcjv3GjV1Qo4p4LQqQ8i6Cg': 'pro_annual',
  // Lifetime launch specials — one-time payments
  'price_1ThF5oGjV1Qo4p4LTSgY7bU4': 'lifetime_pro',
  'price_1ThF5oGjV1Qo4p4L0N1CrZKI': 'lifetime_agency',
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
const LIFETIME_PLAN_TO_PRICE = {
  lifetime_pro: 'price_1ThF5oGjV1Qo4p4LTSgY7bU4',
  lifetime_agency: 'price_1ThF5oGjV1Qo4p4L0N1CrZKI',
};

// Pre-created Stripe coupon IDs (preferred — avoids clutter).
// If not set, coupons are created dynamically as a fallback.
const DISCOUNT_COUPON_IDS = {
  'JULY4PRO':  { static_id: '', amount_off: 5000, currency: 'usd', name: 'July 4th Early Supporter $50 off', expires: '2026-07-05T07:00:00Z' },
  'EARLYBIRD': { static_id: '', amount_off: 3000, currency: 'usd', name: 'Early Bird $30 off', expires: '2026-08-01T07:00:00Z' },
};
const REFERRAL_COUPON_ID = ''; // Set to a pre-created Stripe coupon ID to avoid dynamic creation

// Return URLs come from the platform-set app URL header only — never from the request body,
// so a crafted request can never redirect a payer to another site.
function appOrigin(req: Request) {
  const raw = req.headers.get('X-Base44-App-Url');
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.origin : null;
  } catch (_) {
    return null;
  }
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

    let authUser = null;
    try { authUser = await base44.auth.me(); } catch (_) {}

    const origin = appOrigin(req);
    if (!origin) {
      return Response.json({ error: 'Missing app URL' }, { status: 400 });
    }

    const { plan: requestedPlan, price_id: requestedPriceId, user_email, referral_code, discount_code } = await req.json();

    // Accept a plan key (preferred) or a legacy price_id; legacy subscription price IDs are
    // mapped to their plan key and charged at the current catalog amount.
    const plan = typeof requestedPlan === 'string' ? requestedPlan : PRICE_TO_PLAN[requestedPriceId];
    if (!plan || (!SUBSCRIPTION_CATALOG[plan] && !LIFETIME_PLAN_TO_PRICE[plan])) {
      return Response.json({ error: 'Invalid plan' }, { status: 400 });
    }
    const isLifetime = plan.startsWith('lifetime_');
    // The lifetime launch offer ended 2026-07-05. It is no longer for sale (and was the only
    // unauthenticated checkout path). Legacy lifetime price IDs map here too and are refused.
    if (isLifetime) {
      return Response.json({ error: 'This offer has ended.', code: 'OFFER_ENDED' }, { status: 410 });
    }
    const isProPlan = plan.startsWith('pro_');

    // Lock email to authenticated user — prevents referral/discount abuse.
    // Lifetime checkouts can run unauthenticated (Stripe collects email at checkout).
    const checkoutEmail = authUser
      ? authUser.email
      : (isLifetime ? String(user_email || '').trim().toLowerCase() : null);

    if (!checkoutEmail && !isLifetime) {
      return Response.json({ error: 'Sign in to start checkout.', code: 'AUTH_REQUIRED' }, { status: 401 });
    }

    let couponId = null;
    let referralId = null;
    const normalizedReferralCode = String(referral_code || '').trim().toUpperCase();
    const normalizedDiscountCode = String(discount_code || '').trim().toUpperCase();

    // Discount code — lifetime plans only
    if (normalizedDiscountCode && isLifetime) {
      const dc = DISCOUNT_COUPON_IDS[normalizedDiscountCode];
      if (dc && dc.expires && Date.now() > new Date(dc.expires).getTime()) {
        console.log(`Discount code ${normalizedDiscountCode} expired — skipping`);
      } else if (dc) {
        if (dc.static_id) {
          // Use pre-created coupon (preferred)
          couponId = dc.static_id;
        } else if (dc.amount_off > 0) {
          // Fallback: create dynamically
          const coupon = await stripe.coupons.create({
            amount_off: dc.amount_off, currency: dc.currency, duration: 'once', name: dc.name,
            metadata: { base44_app_id: Deno.env.get('BASE44_APP_ID'), discount_code: normalizedDiscountCode }
          });
          couponId = coupon.id;
        }
        console.log(`Discount code ${normalizedDiscountCode} → coupon ${couponId}`);
      }
    }

    // Referral discount — pro plans only
    if (!couponId && isProPlan && normalizedReferralCode && checkoutEmail) {
      const [codeRecords, existingDiscount] = await Promise.all([
        base44.asServiceRole.entities.ReferralCode.filter({ code: normalizedReferralCode, status: 'active' }),
        base44.asServiceRole.entities.Referral.filter({ referred_email: checkoutEmail, discount_applied: true }),
      ]);
      const codeRecord = codeRecords[0];

      if (codeRecord && codeRecord.user_email !== checkoutEmail && existingDiscount.length === 0) {
        const referrals = await base44.asServiceRole.entities.Referral.filter({ referred_email: checkoutEmail, referral_code: normalizedReferralCode });
        referralId = referrals[0]?.id || null;
        if (REFERRAL_COUPON_ID) {
          couponId = REFERRAL_COUPON_ID;
        } else {
          const coupon = await stripe.coupons.create({
            percent_off: 50, duration: 'repeating', duration_in_months: 3,
            name: `OneClick referral ${normalizedReferralCode}`,
            metadata: { base44_app_id: Deno.env.get('BASE44_APP_ID'), referral_code: normalizedReferralCode, referred_email: checkoutEmail }
          });
          couponId = coupon.id;
        }
        console.log(`Referral ${normalizedReferralCode} applied → coupon ${couponId}`);
      }
    }

    const metadata = {
      base44_app_id: Deno.env.get('BASE44_APP_ID'),
      user_email: checkoutEmail || '',
      plan,
      referral_code: normalizedReferralCode || '',
      referral_id: referralId || '',
      referral_discount_applied: couponId ? 'true' : 'false',
      referral_coupon_id: couponId || '',
    };

    // Idempotency key: prevents duplicate sessions on retries
    // Same caller + plan + coupon within a 5-minute window reuses one session (dedupes double-clicks/retries).
    const idempotencyKey = `checkout-${checkoutEmail || 'anon'}-${plan}-${couponId || 'none'}-${Math.floor(Date.now() / 300000)}`;
    const sub = SUBSCRIPTION_CATALOG[plan];
    const lineItem = isLifetime
      ? { price: LIFETIME_PLAN_TO_PRICE[plan], quantity: 1 }
      : {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: sub.amount,
            recurring: { interval: sub.interval },
            product_data: { name: `OneClick Surplus Funds — ${sub.tier}`, metadata: { plan } },
          },
        };

    const session = await stripe.checkout.sessions.create(
      {
        mode: isLifetime ? 'payment' : 'subscription',
        line_items: [lineItem],
        ...(checkoutEmail ? { customer_email: checkoutEmail } : {}),
        success_url: `${origin}/upgrade?status=success`,
        cancel_url: `${origin}/upgrade?status=cancelled`,
        ...(couponId ? { discounts: [{ coupon: couponId }] } : {}),
        expires_at: Math.floor(Date.now() / 1000) + 1800, // 30-minute session expiry
        metadata,
        ...(isLifetime
          ? { payment_intent_data: { metadata } }
          : {
              subscription_data: { metadata, ...(sub.trial_days ? { trial_period_days: sub.trial_days } : {}) },
              saved_payment_method_options: { payment_method_save: 'enabled' },
            }),
      },
      { idempotencyKey }
    );

    return Response.json({ url: session.url, referral_discount_applied: !!couponId });
  } catch (error) {
    console.error('createCheckoutSession error:', error);
    return Response.json({ error: 'Could not start checkout' }, { status: 500 });
  }
});
