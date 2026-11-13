import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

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
    // Version-tolerant: Basil+ moved the billing period onto subscription items; Clover+ reworked discounts.
    current_period_end: toIso(sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end),
    discount_active: !!(sub.discount || sub.discounts?.length),
    discount_coupon_id: sub.discount?.coupon?.id ?? sub.discount?.source?.coupon,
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
  if (referrals.length === 0 && email && code) {
    referrals = await base44.asServiceRole.entities.Referral.filter({ referred_email: email, referral_code: code });
  }
  if (referrals[0]) {
    await base44.asServiceRole.entities.Referral.update(referrals[0].id, {
      discount_applied: true,
      discount_coupon_id: metadata.referral_coupon_id,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
    });
  }
}

// Book sales are their own product: record the buyer as a lead, never touch their plan.
async function recordBookPurchase(base44, session) {
  const email = String(session.customer_details?.email || session.customer_email || '').toLowerCase();
  if (!email) return;
  const { items } = await base44.asServiceRole.entities.BookLead.filter({ email }, { limit: 1 });
  const patch = {
    status: 'purchased',
    purchased_at: new Date().toISOString(),
    stripe_session_id: session.id,
  };
  if (items.length > 0) {
    if (items[0].stripe_session_id !== session.id) {
      await base44.asServiceRole.entities.BookLead.update(items[0].id, patch);
    }
  } else {
    await base44.asServiceRole.entities.BookLead.create({
      name: session.customer_details?.name || '',
      email,
      source: 'book_purchase',
      ...patch,
    });
  }
}

// Add-on purchase: one AddOnOrder per Checkout Session (idempotent on stripe_session_id).
async function recordAddOnOrder(base44, session) {
  if (session.payment_status !== 'paid') {
    console.log(`Add-on session ${session.id} not paid (${session.payment_status}) — waiting.`);
    return;
  }
  const svc = base44.asServiceRole.entities;
  const existing = await svc.AddOnOrder.filter({ stripe_session_id: session.id }, '-created_date', 1);
  if (existing.length > 0) return;
  const md = session.metadata || {};
  const addon = (await svc.AddOn.filter({ slug: md.addon_slug }, '-created_date', 1))[0];
  const userId = md.user_id || '';
  const user = userId ? await svc.User.get(userId).catch(() => null) : null;
  const email = String(session.customer_details?.email || session.customer_email || md.user_email || '').toLowerCase();
  await svc.AddOnOrder.create({
    addon_slug: md.addon_slug,
    addon_name: addon?.name || md.addon_slug,
    user_email: email,
    user_id: userId,
    team_id: user?.team_id || email,
    amount_cents: session.amount_total,
    currency: session.currency,
    stripe_session_id: session.id,
    stripe_payment_intent: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id,
    customer_notes: String(md.notes || '').slice(0, 1000),
    status: 'paid',
  });
  try {
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: 'support@oneclickit.online',
      from_name: 'OneClick SurplusFunds',
      subject: `New add-on order: ${addon?.name || md.addon_slug} ($${((session.amount_total || 0) / 100).toFixed(2)})`,
      body: `<p>${email} bought <b>${addon?.name || md.addon_slug}</b>.</p><p>Notes: ${String(md.notes || '—').replace(/[<>&]/g, '')}</p><p>Fulfil it in Admin → Add-on orders.</p>`,
    });
  } catch (e) {
    console.error('add-on order email failed:', e);
  }
}

export default async function (req) {
  // ── STEP 1: signature header MUST exist. No body parsing or entity access before this. ──
  const sig = req.headers.get('stripe-signature');
  if (!sig) {
    return Response.json({ error: 'Missing Stripe signature' }, { status: 400 });
  }

  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set — cannot verify webhook');
    return Response.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  // ── STEP 2: read RAW body, then verify. Any verification failure → 400 invalid signature. ──
  let rawBody;
  try {
    rawBody = await req.text();
  } catch (_) {
    return Response.json({ error: 'Invalid Stripe signature' }, { status: 400 });
  }

  let event;
  try {
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    event = await stripe.webhooks.constructEventAsync(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error('Stripe signature verification failed:', String(err?.message || err));
    return Response.json({ error: 'Invalid Stripe signature' }, { status: 400 });
  }

  // ── STEP 3: use ONLY event.id, event.type, event.data.object from the VERIFIED event. ──
  const base44 = createClientFromRequest(req);

  // Skip the merchant's Base44 self-test charge — not a customer order.
  if (event.data?.object?.metadata?.base44_test_checkout === 'true') {
    return Response.json({ received: true, test: true });
  }

  // ── STEP 4: idempotency — replay protection by the real verified event id. ──
  // Only events that FINISHED (processed/ignored) are duplicates. A 'received' or 'failed' record means a
  // previous attempt crashed mid-way, so Stripe's retry must be allowed to run again (otherwise a transient
  // failure permanently drops the payment fulfillment).
  let priorRecord = null;
  try {
    const existing = await base44.asServiceRole.entities.BillingEvent.filter({ stripe_event_id: event.id });
    if (existing && existing.some((r) => r.status === 'processed' || r.status === 'ignored')) {
      return Response.json({ duplicate: true });
    }
    priorRecord = (existing && existing[0]) || null;
  } catch (e) {
    console.error('Idempotency check failed:', String(e?.message || e));
    return Response.json({ error: 'Idempotency check failed' }, { status: 500 });
  }

  // ── STEP 5: process only known event types; ignore others. ──
  const knownTypes = [
    'checkout.session.completed',
    'checkout.session.async_payment_succeeded',
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
    'invoice.paid',
    'invoice.payment_failed',
  ];
  if (!knownTypes.includes(event.type)) {
    return Response.json({ ignored: true });
  }

  // Persist the verified event for audit BEFORE mutating plans.
  let billingEvent;
  try {
    if (priorRecord) {
      await base44.asServiceRole.entities.BillingEvent.update(priorRecord.id, { status: 'received' });
      billingEvent = priorRecord;
    } else {
      billingEvent = await base44.asServiceRole.entities.BillingEvent.create({
        stripe_event_id: event.id,
        event_type: event.type,
        status: 'received',
        payload_summary: { object_id: event.data?.object?.id, object: event.data?.object?.object },
      });
    }
  } catch (e) {
    // Return 500 so Stripe retries instead of silently dropping the event.
    console.error('Could not record billing event:', String(e?.message || e));
    return Response.json({ error: 'Could not record billing event' }, { status: 500 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object;
        const email = session.customer_email || session.metadata?.user_email || session.customer_details?.email;

        // A book order is a separate product — it must never overwrite a buyer's plan.
        if (session.metadata?.product === 'surplus_book') {
          await recordBookPurchase(base44, session);
          break;
        }

        // Add-on orders are one-time purchases — record the order, never touch the plan.
        if (session.metadata?.product === 'addon') {
          await recordAddOnOrder(base44, session);
          break;
        }

        // A completed session can still be unpaid. Only confirmed payment grants access.
        if (session.mode === 'payment' && session.payment_status !== 'paid') {
          console.log(`Session ${session.id} not paid (${session.payment_status}) — deferring access grant.`);
          break;
        }

        const plan = session.metadata?.plan;
        if (!plan) {
          console.warn(`Session ${session.id} has no plan metadata — skipping plan update.`);
          break;
        }
        const isLifetime = plan.startsWith('lifetime_');
        const updated = await updateUserPlan(base44, email, {
          plan,
          stripe_customer_id: session.customer,
          stripe_subscription_id: session.subscription || '',
          stripe_subscription_status: isLifetime ? 'lifetime' : 'checkout_completed',
        });
        if (isLifetime) {
          if (!updated) console.error(`Lifetime purchase (${plan}) — no user found for ${email}; needs manual fulfillment.`);
          const existing = await base44.asServiceRole.entities.Subscription.filter({
            stripe_subscription_id: `lifetime_${session.id}`,
          });
          if (existing.length === 0) {
            await base44.asServiceRole.entities.Subscription.create({
              user_email: email || '',
              stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id,
              stripe_subscription_id: `lifetime_${session.id}`,
              plan_name: plan,
              status: 'lifetime',
              description: 'One-time lifetime purchase via Stripe checkout',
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
        await markReferralDiscount(
          base44,
          sub.metadata,
          typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
          sub.id,
        );
        if (sub.status === 'active' || sub.status === 'trialing') {
          await updateUserPlan(base44, email, {
            plan,
            stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
            stripe_subscription_id: sub.id,
            stripe_subscription_status: sub.status,
          });
        } else if (sub.status === 'incomplete' || sub.status === 'past_due') {
          await updateUserPlan(base44, email, { stripe_subscription_status: sub.status });
        }
        break;
      }
      case 'invoice.paid': {
        const invoice = event.data.object;
        // Version-tolerant: Basil+ moved the link to invoice.parent.subscription_details.subscription.
        const rawSub = invoice.subscription ?? invoice.parent?.subscription_details?.subscription;
        const subscriptionId = typeof rawSub === 'string' ? rawSub : rawSub?.id;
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
        // Version-tolerant: Basil+ moved the link to invoice.parent.subscription_details.subscription.
        const rawSub = invoice.subscription ?? invoice.parent?.subscription_details?.subscription;
        const subscriptionId = typeof rawSub === 'string' ? rawSub : rawSub?.id;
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
    }

    await base44.asServiceRole.entities.BillingEvent.update(billingEvent.id, {
      status: 'processed',
      processed_at: new Date().toISOString(),
    });
    return Response.json({ received: true });
  } catch (error) {
    console.error('stripeWebhook processing error:', error);
    await base44.asServiceRole.entities.BillingEvent.update(billingEvent.id, {
      status: 'failed',
      processed_at: new Date().toISOString(),
    }).catch(() => {});
    return Response.json({ error: error.message }, { status: 500 });
  }
}