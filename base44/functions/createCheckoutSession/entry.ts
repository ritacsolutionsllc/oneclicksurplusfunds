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

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    let authUser = null;

    try {
      authUser = await base44.auth.me();
    } catch (_error) {
      authUser = null;
    }

    const { price_id, user_email, success_url, cancel_url, referral_code, discount_code } = await req.json();
    if (!price_id || !PRICE_TO_PLAN[price_id]) {
      return Response.json({ error: 'Invalid price_id' }, { status: 400 });
    }

    const plan = PRICE_TO_PLAN[price_id];
    const isLifetime = plan.startsWith('lifetime_');

    const checkoutEmail = authUser?.email || String(user_email || '').trim().toLowerCase();
    // Lifetime checkouts can run unauthenticated — Stripe collects the email at checkout.
    if (!checkoutEmail && !isLifetime) {
      return Response.json({ error: 'Email is required to start checkout.' }, { status: 400 });
    }

    const isProPlan = plan.startsWith('pro_');
    // No trials — payment required immediately.
    const trialDays = 0;

    let couponId = null;
    let normalizedReferralCode = String(referral_code || '').trim().toUpperCase();
    let referralId = null;

    // Discount code support (July 4th early supporter campaign)
    const DISCOUNT_CODES = {
      'JULY4PRO': { percent_off: null, amount_off: 5000, currency: 'usd', name: 'July 4th Early Supporter $50 off' },
      'EARLYBIRD': { percent_off: null, amount_off: 3000, currency: 'usd', name: 'Early Bird $30 off' },
      'FOUNDER99': { percent_off: null, amount_off: 0, currency: 'usd', name: 'Founder Rate' },
    };
    const normalizedDiscountCode = String(discount_code || '').trim().toUpperCase();
    if (normalizedDiscountCode && DISCOUNT_CODES[normalizedDiscountCode] && isLifetime) {
      const dc = DISCOUNT_CODES[normalizedDiscountCode];
      if (dc.amount_off > 0) {
        const coupon = await stripe.coupons.create({
          amount_off: dc.amount_off,
          currency: dc.currency,
          duration: 'once',
          name: dc.name,
          metadata: { base44_app_id: Deno.env.get('BASE44_APP_ID'), discount_code: normalizedDiscountCode }
        });
        couponId = coupon.id;
        console.log(`Discount code ${normalizedDiscountCode} applied: coupon ${couponId}`);
      }
    }

    if (isProPlan && normalizedReferralCode) {
      const codeRecords = await base44.asServiceRole.entities.ReferralCode.filter({ code: normalizedReferralCode, status: 'active' });
      const codeRecord = codeRecords[0];
      const existingReferralDiscount = await base44.asServiceRole.entities.Referral.filter({ referred_email: checkoutEmail, discount_applied: true });

      if (codeRecord && codeRecord.user_email !== checkoutEmail && existingReferralDiscount.length === 0) {
        const referrals = await base44.asServiceRole.entities.Referral.filter({ referred_email: checkoutEmail, referral_code: normalizedReferralCode });
        referralId = referrals[0]?.id || null;
        const coupon = await stripe.coupons.create({
          percent_off: 50,
          duration: 'repeating',
          duration_in_months: 3,
          name: `OneClick referral ${normalizedReferralCode}`,
          metadata: {
            base44_app_id: Deno.env.get('BASE44_APP_ID'),
            referral_code: normalizedReferralCode,
            referred_email: checkoutEmail
          }
        });
        couponId = coupon.id;
      }
    }

    const metadata = {
      base44_app_id: Deno.env.get('BASE44_APP_ID'),
      user_email: checkoutEmail || '',
      plan,
      referral_code: normalizedReferralCode || '',
      referral_id: referralId || '',
      referral_discount_applied: couponId ? 'true' : 'false',
      referral_coupon_id: couponId || ''
    };

    const session = await stripe.checkout.sessions.create({
      mode: isLifetime ? 'payment' : 'subscription',
      line_items: [{ price: price_id, quantity: 1 }],
      ...(checkoutEmail ? { customer_email: checkoutEmail } : {}),
      success_url: success_url || `${new URL(req.url).origin}/upgrade?status=success`,
      cancel_url: cancel_url || `${new URL(req.url).origin}/upgrade?status=cancelled`,
      ...(couponId ? { discounts: [{ coupon: couponId }] } : {}),
      metadata,
      ...(isLifetime
        ? { payment_intent_data: { metadata } }
        : {
            subscription_data: {
              ...(trialDays > 0 ? { trial_period_days: trialDays } : {}),
              metadata,
            },
          }),
    });

    return Response.json({ url: session.url, referral_discount_applied: !!couponId });
  } catch (error) {
    console.error('createCheckoutSession error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});