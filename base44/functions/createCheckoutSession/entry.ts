import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Price IDs mapped to plan keys — must match lib/plan.js
const PRICE_TO_PLAN = {
  'price_1TZfvfGjV1Qo4p4LRYkolVHt': 'starter_weekly',
  'price_1TZfvfGjV1Qo4p4L3RqM9vVV': 'starter_monthly',
  'price_1TZfvfGjV1Qo4p4LhZL9QbBO': 'starter_annual',
  'price_1TZfvfGjV1Qo4p4LrCo3kKyZ': 'pro_monthly',
  'price_1TZfvfGjV1Qo4p4LVYaCt9JU': 'pro_annual',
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

    const { price_id, user_email, success_url, cancel_url, referral_code } = await req.json();
    if (!price_id || !PRICE_TO_PLAN[price_id]) {
      return Response.json({ error: 'Invalid price_id' }, { status: 400 });
    }

    const checkoutEmail = authUser?.email || String(user_email || '').trim().toLowerCase();
    if (!checkoutEmail) {
      return Response.json({ error: 'Email is required to start checkout.' }, { status: 400 });
    }

    const plan = PRICE_TO_PLAN[price_id];
    const isAnnual = plan.endsWith('_annual');
    const isProMonthly = plan === 'pro_monthly';
    const isProPlan = plan.startsWith('pro_');
    // 14-day trial on Pro monthly, 7-day trial on annual plans, no trial otherwise.
    const trialDays = isProMonthly ? 14 : isAnnual ? 7 : 0;

    let couponId = null;
    let normalizedReferralCode = String(referral_code || '').trim().toUpperCase();
    let referralId = null;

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

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: price_id, quantity: 1 }],
      customer_email: checkoutEmail,
      success_url: success_url || `${new URL(req.url).origin}/upgrade?status=success`,
      cancel_url: cancel_url || `${new URL(req.url).origin}/upgrade?status=cancelled`,
      ...(couponId ? { discounts: [{ coupon: couponId }] } : {}),
      metadata: {
        base44_app_id: Deno.env.get('BASE44_APP_ID'),
        user_email: checkoutEmail,
        plan,
        referral_code: normalizedReferralCode || '',
        referral_id: referralId || '',
        referral_discount_applied: couponId ? 'true' : 'false',
        referral_coupon_id: couponId || ''
      },
      subscription_data: {
        ...(trialDays > 0 ? { trial_period_days: trialDays } : {}),
        metadata: {
          base44_app_id: Deno.env.get('BASE44_APP_ID'),
          user_email: checkoutEmail,
          plan,
          referral_code: normalizedReferralCode || '',
          referral_id: referralId || '',
          referral_discount_applied: couponId ? 'true' : 'false',
          referral_coupon_id: couponId || ''
        },
      },
    });

    return Response.json({ url: session.url, referral_discount_applied: !!couponId });
  } catch (error) {
    console.error('createCheckoutSession error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});