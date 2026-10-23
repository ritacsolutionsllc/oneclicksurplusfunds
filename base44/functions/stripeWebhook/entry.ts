import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

// Webhook secret. The owner must confirm this env var is set:
//   STRIPE_WEBHOOK_SECRET
const PRICE_TO_PLAN = {
  'price_1TZfvfGjV1Qo4p4LRYkolVHt': 'starter_weekly',
  'price_1TZfvfGjV1Qo4p4L3RqM9vVV': 'starter_monthly',
  'price_1TZfvfGjV1Qo4p4LhZL9QbBO': 'starter_annual',
  'price_1TZfvfGjV1Qo4p4LrCo3kKyZ': 'pro_monthly',
  'price_1TZfvfGjV1Qo4p4LVYaCt9JU': 'pro_annual',
};

function toIso(seconds) {
  return seconds ? new Date(seconds * 1000).toISOString() : undefined;
}

async function findUser(base44, email) {
  if (!email) return null;
  const users = await base44.asServiceRole.entities.User.filter({ email });
  return users[0] || null;
}

async function updateUserPlan(base44, email, data) {
  const user = await findUser(base44, email);
  if (!user) {
    console.warn(`No user found for email: ${email}`);
    return null;
  }
  await base44.asServiceRole.entities.User.update(user.id, data);
  return user;
}

async function upsertSubscription(base44, email, sub, plan) {
  if (!email) return;
  const existing = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: sub.id });
  const payload = {
    user_email: email,
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
    stripe_subscription_id: sub.id,
    plan_name: plan,
    status: sub.status,
    current_period_end: toIso(sub.current_period_end),
    discount_active: !!sub.discount,
    discount_coupon_id: sub.discount?.coupon?.id
  };
  if (existing[0]) await base44.asServiceRole.entities.Subscription.update(existing[0].id, payload);
  else await base44.asServiceRole.entities.Subscription.create(payload);
}

async function markReferralDiscount(base44, metadata, customerId, subscriptionId) {
  if (metadata?.referral_discount_applied !== 'true') return;
  const referralId = metadata.referral_id;
  const code = metadata.referral_code;
  const email = metadata.user_email;
  let referrals = [];
  if (referralId) referrals = await base44.asServiceRole.entities.Referral.filter({ id: referralId });
  if (referrals.length === 0 && email && code) referrals = await base44.asServiceRole.entities.Referral.filter({ referred_email: email, referral_code: code });
  if (referrals[0]) {
    await base44.asServiceRole.entities.Referral.update(referrals[0].id, {
      discount_applied: true,
      discount_coupon_id: metadata.referral_coupon_id,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId
    });
  }
}

export default async function (req) {
  // ── FIX 1: STRICT signature verification ──
  // 1. Read raw body + signature header.
  const signature = req.headers.get('stripe-signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

  if (!signature) {
    return Response.json({ error: 'Missing Stripe signature' }, { status: 400 });
  }
  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set — cannot verify webhook');
    return Response.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  let rawBody;
  try {
    rawBody = await req.text();
  } catch (_) {
    return Response.json({ error: 'Missing Stripe signature' }, { status: 400 });
  }

  // 2. Verify with the Stripe SDK. Any failure → 400 invalid signature.
  let event;
  try {
    const base44 = createClientFromRequest(req);
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    event = await stripe.webhooks.constructEventAsync(rawBody, signature, webhookSecret);
    // 3. event.id / event.type / event.data.object come ONLY from the verified event.

    // Skip the merchant's Base44 self-test charge — not a customer order.
    const isTestCheckout = event.data?.object?.metadata?.base44_test_checkout === 'true';
    if (isTestCheckout) {
      return Response.json({ received: true, test: true });
    }

    // 4. Idempotency: reject replays by the real event id.
    const existingEvent = await base44.asServiceRole.entities.BillingEvent.filter({ stripe_event_id: event.id });
    if (existingEvent.length > 0) {
      return Response.json({ received: true, duplicate: true });
    }

    const billingEvent = await base44.asServiceRole.entities.BillingEvent.create({
      stripe_event_id: event.id,
      event_type: event.type,
      status: 'received',
      payload_summary: { object_id: event.data?.object?.id, object: event.data?.object?.object }
    });

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const email = session.customer_email || session.metadata?.user_email || session.customer_details?.email;
        const plan = session.metadata?.plan;
        const isLifetime = !!plan && plan.startsWith('lifetime_');
        const updated = await updateUserPlan(base44, email, {
          plan,
          stripe_customer_id: session.customer,
          stripe_subscription_id: session.subscription || '',
          stripe_subscription_status: isLifetime ? 'lifetime' : 'checkout_completed'
        });
        if (isLifetime) {
          if (!updated) console.error(`Lifetime purchase (${plan}) — no user found for ${email}; needs manual fulfillment.`);
          const existing = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: `lifetime_${session.id}` });
          if (existing.length === 0) {
            await base44.asServiceRole.entities.Subscription.create({
              user_email: email || '',
              stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id,
              stripe_subscription_id: `lifetime_${session.id}`,
              plan_name: plan,
              status: 'lifetime',
              description: 'One-time lifetime purchase via Stripe checkout'
            });
          }
        }
        await markReferralDiscount(base44, session.metadata, session.customer, session.subscription);
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object;
        const priceId = sub.items?.data?.[0]?.price?.id;
        const plan = sub.metadata?.plan || PRICE_TO_PLAN[priceId];
        const email = sub.metadata?.user_email;
        await upsertSubscription(base44, email, sub, plan);
        await markReferralDiscount(base44, sub.metadata, typeof sub.customer === 'string' ? sub.customer : sub.customer?.id, sub.id);
        if (sub.status === 'active' || sub.status === 'trialing') {
          await updateUserPlan(base44, email, {
            plan,
            stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
            stripe_subscription_id: sub.id,
            stripe_subscription_status: sub.status
          });
        } else if (sub.status === 'incomplete' || sub.status === 'past_due') {
          await updateUserPlan(base44, email, { stripe_subscription_status: sub.status });
        }
        break;
      }
      case 'invoice.paid': {
        const invoice = event.data.object;
        const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id;
        if (subscriptionId) {
          const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          const email = sub.metadata?.user_email || invoice.customer_email;
          const priceId = sub.items?.data?.[0]?.price?.id;
          const plan = sub.metadata?.plan || PRICE_TO_PLAN[priceId];
          await upsertSubscription(base44, email, sub, plan);
          await updateUserPlan(base44, email, { plan, stripe_subscription_status: sub.status });
        }
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id;
        if (subscriptionId) {
          const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          const email = sub.metadata?.user_email || invoice.customer_email;
          await updateUserPlan(base44, email, { stripe_subscription_status: 'payment_failed' });
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const email = sub.metadata?.user_email;
        await upsertSubscription(base44, email, sub, sub.metadata?.plan);
        await updateUserPlan(base44, email, { plan: 'free', stripe_subscription_status: 'deleted' });
        break;
      }
      default:
        console.log(`Unhandled event: ${event.type}`);
    }

    await base44.asServiceRole.entities.BillingEvent.update(billingEvent.id, {
      status: 'processed',
      processed_at: new Date().toISOString()
    });

    return Response.json({ received: true });
  } catch (error) {
    // constructEventAsync throws on signature mismatch — return 400 invalid signature.
    const msg = String(error?.message || error);
    if (/signature|no signatures|tamper|invalid/i.test(msg)) {
      console.error('Stripe signature verification failed:', msg);
      return Response.json({ error: 'Invalid Stripe signature' }, { status: 400 });
    }
    console.error('stripeWebhook error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}