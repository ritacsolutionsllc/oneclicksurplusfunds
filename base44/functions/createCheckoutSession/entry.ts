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

// Pre-created Stripe coupons — never create coupons dynamically per request.
// Create these once in the Stripe dashboard and paste the coupon IDs here.
const DISCOUNT_COUPON_IDS = {
  'JULY4PRO':  Deno.env.get('COUPON_JULY4PRO')  || '',   // $50 off lifetime
  'EARLYBIRD': Deno.env.get('COUPON_EARLYBIRD')  || '',   // $30 off lifetime
};

// Referral discount: 50% off for 3 months — pre-create in Stripe and set env var.
const REFERRAL_COUPON_ID = Deno.env.get('COUPON_REFERRAL') || '';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

    let authUser = null;
    try { authUser = await base44.auth.me(); } catch (_) {}

    const { price_id, user_email, success_url, cancel_url, referral_code, discount_code } = await req.json();

    if (!price_id || !PRICE_TO_PLAN[price_id]) {
      return Response.json({ error: 'Invalid price_id' }, { status: 400 });
    }

    const plan = PRICE_TO_PLAN[price_id];
    const isLifetime = plan.startsWith('lifetime_');
    const isProPlan = plan.startsWith('pro_');

    // Lock email to authenticated user — prevents referral/discount abuse.
    // Lifetime checkouts can run unauthenticated (Stripe collects email at checkout).
    const checkoutEmail = authUser
      ? authUser.email
      : (isLifetime ? String(user_email || '').trim().toLowerCase() : null);

    if (!checkoutEmail && !isLifetime) {
      return Response.json({ error: 'Email is required to start checkout.' }, { status: 400 });
    }

    let couponId = null;
    let referralId = null;
    const normalizedReferralCode = String(referral_code || '').trim().toUpperCase();
    const normalizedDiscountCode = String(discount_code || '').trim().toUpperCase();

    // Discount code — lifetime plans only, use pre-created coupons
    if (normalizedDiscountCode && isLifetime) {
      const mapped = DISCOUNT_COUPON_IDS[normalizedDiscountCode];
      if (mapped) {
        couponId = mapped;
        console.log(`Discount code ${normalizedDiscountCode} → coupon ${couponId}`);
      }
    }

    // Referral discount — pro plans only, use pre-created referral coupon
    if (!couponId && isProPlan && normalizedReferralCode && checkoutEmail && REFERRAL_COUPON_ID) {
      const [codeRecords, existingDiscount] = await Promise.all([
        base44.asServiceRole.entities.ReferralCode.filter({ code: normalizedReferralCode, status: 'active' }),
        base44.asServiceRole.entities.Referral.filter({ referred_email: checkoutEmail, discount_applied: true }),
      ]);
      const codeRecord = codeRecords[0];

      if (codeRecord && codeRecord.user_email !== checkoutEmail && existingDiscount.length === 0) {
        const referrals = await base44.asServiceRole.entities.Referral.filter({ referred_email: checkoutEmail, referral_code: normalizedReferralCode });
        referralId = referrals[0]?.id || null;
        couponId = REFERRAL_COUPON_ID;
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
    const idempotencyKey = `checkout-${checkoutEmail || 'anon'}-${price_id}-${Date.now()}`;

    const session = await stripe.checkout.sessions.create(
      {
        mode: isLifetime ? 'payment' : 'subscription',
        line_items: [{ price: price_id, quantity: 1 }],
        ...(checkoutEmail ? { customer_email: checkoutEmail } : {}),
        success_url: success_url || `${new URL(req.url).origin}/upgrade?status=success`,
        cancel_url: cancel_url || `${new URL(req.url).origin}/upgrade?status=cancelled`,
        ...(couponId ? { discounts: [{ coupon: couponId }] } : {}),
        expires_at: Math.floor(Date.now() / 1000) + 1800, // 30-minute session expiry
        metadata,
        ...(isLifetime
          ? { payment_intent_data: { metadata } }
          : { subscription_data: { metadata } }),
      },
      { idempotencyKey }
    );

    return Response.json({ url: session.url, referral_discount_applied: !!couponId });
  } catch (error) {
    console.error('createCheckoutSession error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});