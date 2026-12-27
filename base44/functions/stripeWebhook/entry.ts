import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import Stripe from 'npm:stripe@17.5.0';

const PRICE_TO_PLAN = {
  'price_1Tcjv2GjV1Qo4p4LKt36Qo1F': 'starter_monthly',
  'price_1Tcjv3GjV1Qo4p4LJPH9Zydf': 'starter_annual',
  'price_1Tcjv3GjV1Qo4p4LWHmc6FdI': 'pro_monthly',
  'price_1Tcjv3GjV1Qo4p4LQqQ8i6Cg': 'pro_annual',
  'price_1ThF5oGjV1Qo4p4LTSgY7bU4': 'lifetime_pro',
  'price_1ThF5oGjV1Qo4p4L0N1CrZKI': 'lifetime_agency',
};

const KNOWN_PLANS = new Set([
  'free',
  'starter_monthly',
  'starter_annual',
  'pro_monthly',
  'pro_annual',
  'agency_monthly',
  'agency_annual',
  'agency_plus_monthly',
  'agency_plus_annual',
  'lifetime_pro',
  'lifetime_agency',
]);

function resolvePlan(items, metadataPlan) {
  for (const item of items?.data ?? []) {
    const plan = PRICE_TO_PLAN[item.price?.id];
    if (plan) return plan;
  }
  return metadataPlan || null;
}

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
  return commitUserWrite(base44, user, data);
}

async function upsertSubscription(base44, email, sub, plan) {
  if (!sub?.id) return;
  const existing = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: sub.id });
  // A stored owner is never replaced by a later billing-email or metadata change.
  const userEmail = existing[0]?.user_email || email;
  if (!userEmail) return;
  const payload = {
    user_email: userEmail,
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

// Marketing KPI "New paid subscriptions".
// Emits `first_subscription_payment` once per subscription, on its first real payment:
// only the first invoice (billing_reason subscription_create), only live mode, only a
// positive amount, and never a lifetime/book/add-on purchase (those carry no subscription
// invoice). Retries of the same event are already deduped by stripe_event_id; a durable
// AuditLog marker covers the narrow case of a crash between emitting and completing.
const FIRST_PAYMENT_EVENT = 'first_subscription_payment';
const FIRST_PAYMENT_MARKER = 'analytics_first_subscription_payment';

async function emitFirstSubscriptionPayment(base44, { invoice, sub, plan }) {
  if (!invoice || invoice.billing_reason !== 'subscription_create') return;
  if (invoice.livemode === false) return;                       // test-mode invoice
  if (!(Number(invoice.amount_paid) > 0)) return;               // free / fully-discounted invoice
  if (!plan || String(plan).startsWith('lifetime_')) return;    // lifetime is a one-time purchase
  if (sub?.metadata?.base44_test_checkout === 'true') return;   // Base44 self-test charge
  const subscriptionId = String(sub?.id || '');
  if (!subscriptionId) return;

  try {
    const prior = await base44.asServiceRole.entities.AuditLog.filter(
      { action: FIRST_PAYMENT_MARKER, target_id: subscriptionId }, '-created_date', 1,
    );
    if (Array.isArray(prior) && prior.length > 0) return;
  } catch (e) {
    console.warn('first-payment marker check failed:', String(e?.message || e));
  }

  // The app's existing analytics call. Properties carry no personal data.
  try {
    base44.analytics.track({ eventName: FIRST_PAYMENT_EVENT, properties: { plan } });
  } catch (e) {
    console.warn('first_subscription_payment emit failed:', String(e?.message || e));
  }

  try {
    await base44.asServiceRole.entities.AuditLog.create({
      actor_email: 'stripe-webhook',
      action: FIRST_PAYMENT_MARKER,
      target_type: 'Subscription',
      target_id: subscriptionId,
      status: 'info',
      details: { plan, currency: invoice.currency || null },
      message: `Analytics: first paid invoice for subscription ${subscriptionId} (${plan}).`,
    });
  } catch (e) {
    console.warn('first-payment marker write failed:', String(e?.message || e));
  }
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

// Ownership is a metadata user_email or a Subscription/User row keyed by Stripe id.
// The Stripe customer's billing email is not an owner and must not reassign one.
async function resolveOwner(base44, { metadataEmail, subscriptionId, customerId }) {
  if (subscriptionId) {
    const rows = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: subscriptionId });
    if (rows[0]?.user_email) return { email: String(rows[0].user_email), source: 'stored_subscription' };
  }
  if (customerId) {
    const subs = await base44.asServiceRole.entities.Subscription.filter({
      stripe_customer_id: customerId,
      user_email: { $ne: null },
    });
    if (subs[0]?.user_email) return { email: String(subs[0].user_email), source: 'stored_customer' };
    const users = await base44.asServiceRole.entities.User.filter({ stripe_customer_id: customerId });
    if (users[0]?.email) return { email: String(users[0].email), user: users[0], source: 'stored_user' };
  }
  if (metadataEmail) return { email: String(metadataEmail), source: 'metadata' };
  return { email: null, source: 'none' };
}

function customerIdOf(customer) {
  return typeof customer === 'string' ? customer : customer?.id || null;
}

// Prefer the user row already linked by Stripe id so a lowercased copy of their email cannot miss them.
async function findLinkedUser(base44, { email, subscriptionId, customerId }) {
  if (customerId) {
    const byCustomer = await base44.asServiceRole.entities.User.filter({ stripe_customer_id: customerId });
    if (byCustomer[0]) return byCustomer[0];
  }
  if (subscriptionId) {
    const bySub = await base44.asServiceRole.entities.User.filter({ stripe_subscription_id: subscriptionId });
    if (bySub[0]) return bySub[0];
  }
  if (!email) return null;
  const exact = await base44.asServiceRole.entities.User.filter({ email: String(email) });
  return exact[0] || null;
}

// Re-read immediately before the write. A disputed/refunded hold is never replaced by a paid grant
// or by a status that would clear it. The SDK update has no compare-and-swap.
async function commitUserWrite(base44, user, data) {
  const fresh = await base44.asServiceRole.entities.User.get(user.id);
  const held = BILLING_HOLD.has(fresh.stripe_subscription_status);
  const setsPaidPlan = data.plan && data.plan !== 'free';
  const clearsHold = Object.prototype.hasOwnProperty.call(data, 'stripe_subscription_status')
    && !BILLING_HOLD.has(data.stripe_subscription_status);
  if (held && (setsPaidPlan || clearsHold)) {
    await audit(base44, 'billing_grant_blocked', 'failed', fresh.id, `Write blocked: access is ${fresh.stripe_subscription_status} and this event would replace that hold.`, { plan: data.plan || null, status: data.stripe_subscription_status || null });
    return fresh;
  }
  await base44.asServiceRole.entities.User.update(fresh.id, data);
  return base44.asServiceRole.entities.User.get(fresh.id);
}

async function audit(base44, action, status, targetId, message, details) {
  await base44.asServiceRole.entities.AuditLog.create({
    actor_email: 'stripe-webhook',
    action,
    target_type: 'User',
    target_id: targetId || '',
    status,
    details: details || {},
    message: String(message || '').slice(0, 2000),
  });
}

function appIdOf(metadata) {
  const id = metadata?.base44_app_id;
  return id ? String(id) : null;
}

function belongsToThisApp(metadataOrAppId) {
  const appId = typeof metadataOrAppId === 'string' || metadataOrAppId == null
    ? metadataOrAppId
    : appIdOf(metadataOrAppId);
  const thisAppId = Deno.env.get('BASE44_APP_ID');
  return !!(appId && thisAppId && appId === thisAppId);
}

const BILLING_HOLD = new Set(['disputed', 'refunded']);

// Destructive updates require the same stored entitlement id. An empty id is not a match:
// a refund or cancellation with nothing stored is audited, not applied.
function storedEntitlementMatches(user, fundedId) {
  const current = String(user?.stripe_subscription_id || '');
  const funded = String(fundedId || '');
  return current !== '' && funded !== '' && current === funded;
}

// Disputes and refunds: who paid, and for what? Resolved from the verified charge and,
// when available, the Checkout Session or subscription that created it.
async function chargeContext(stripe, chargeOrId) {
  const charge = typeof chargeOrId === 'string' ? await stripe.charges.retrieve(chargeOrId) : chargeOrId;
  const paymentContact = charge?.billing_details?.email || charge?.receipt_email || null;
  let session = null;
  const pi = typeof charge?.payment_intent === 'string' ? charge.payment_intent : charge?.payment_intent?.id;
  if (pi && stripe.checkout?.sessions?.list) {
    const sessions = await stripe.checkout.sessions.list({ payment_intent: pi, limit: 1 });
    session = sessions?.data?.[0] || null;
  }
  const md = session?.metadata || {};
  let accountEmail = md.user_email || null;
  let appId = appIdOf(md) || appIdOf(charge?.metadata);
  let kind = 'unknown';
  let subscriptionId = null;
  if (md.product === 'surplus_book' || md.product === 'addon') kind = md.product;
  else if (md.plan) {
    kind = 'plan';
    if (String(md.plan).startsWith('lifetime_') && session?.id) subscriptionId = `lifetime_${session.id}`;
    else if (session?.subscription) {
      subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
    }
  }
  // Renewal charges have no Checkout Session. The invoice points at the subscription that was billed.
  const invoiceId = typeof charge?.invoice === 'string' ? charge.invoice : charge?.invoice?.id;
  if (invoiceId && typeof stripe.invoices?.retrieve === 'function') {
    const invoice = await stripe.invoices.retrieve(invoiceId);
    const rawSub = invoice?.subscription ?? invoice?.parent?.subscription_details?.subscription;
    const subId = typeof rawSub === 'string' ? rawSub : rawSub?.id;
    if (subId && typeof stripe.subscriptions?.retrieve === 'function') {
      const sub = await stripe.subscriptions.retrieve(subId);
      if (sub) {
        if (!accountEmail) accountEmail = sub.metadata?.user_email || null;
        if (!appId) appId = appIdOf(sub.metadata);
        if (!subscriptionId) subscriptionId = sub.id;
        if (kind === 'unknown') kind = 'plan';
      }
    }
  }
  if (kind === 'unknown' && (charge?.invoice || charge?.metadata?.plan)) kind = 'plan';
  return {
    chargeId: charge?.id,
    email: accountEmail ? String(accountEmail) : null,
    paymentContact: paymentContact || null,
    kind,
    fullyRefunded: !!charge?.refunded,
    customerId: typeof charge?.customer === 'string' ? charge.customer : charge?.customer?.id,
    appId,
    subscriptionId,
  };
}

// Revoke only the entitlement this charge funded. Book/add-on purchases carry no plan.
// A payment-contact email, another app, or a different current plan is flagged instead of guessed.
async function revokeAccess(base44, ctx, reason, eventId) {
  const details = {
    event_id: eventId,
    charge_id: ctx.chargeId,
    customer_id: ctx.customerId,
    kind: ctx.kind,
    subscription_id: ctx.subscriptionId || null,
    payment_contact: ctx.paymentContact || null,
  };
  if (ctx.kind === 'surplus_book' || ctx.kind === 'addon') {
    await audit(base44, `billing_${reason}_nonplan`, 'info', '', `${reason} on ${ctx.kind} charge ${ctx.chargeId} (${ctx.paymentContact || 'no email'}); no plan change.`, details);
    return;
  }
  if (ctx.kind !== 'plan') {
    await audit(base44, `billing_${reason}_review`, 'failed', '', `${reason} on charge ${ctx.chargeId} (${ctx.paymentContact || 'no email'}): could not tell which product it paid for - review manually.`, details);
    return;
  }
  const owner = await resolveOwner(base44, {
    metadataEmail: ctx.email,
    subscriptionId: ctx.subscriptionId,
    customerId: ctx.customerId,
  });
  const user = await findLinkedUser(base44, {
    email: owner.email,
    subscriptionId: ctx.subscriptionId,
    customerId: ctx.customerId,
  });
  if (!user) {
    await audit(base44, `billing_${reason}_review`, 'failed', '', `${reason} on charge ${ctx.chargeId}: payment contact ${ctx.paymentContact || 'none'} is not a linked account (${owner.email || 'no account email'}) - review manually.`, details);
    return;
  }
  if (!storedEntitlementMatches(user, ctx.subscriptionId)) {
    await audit(base44, `billing_${reason}_stale`, 'info', user.id, `${reason} on charge ${ctx.chargeId} funded ${ctx.subscriptionId || 'an unidentified plan'}, not ${user.stripe_subscription_id || 'a stored entitlement'}. Access unchanged.`, { ...details, previous_plan: user.plan || null });
    return;
  }
  await commitUserWrite(base44, user, {
    plan: 'free',
    stripe_subscription_status: reason,
    stripe_subscription_id: ctx.subscriptionId,
  });
  await audit(base44, `billing_${reason}_revoked`, 'success', user.id, `Paid access revoked after ${reason} on charge ${ctx.chargeId}. Previous plan: ${user.plan || 'unknown'}.`, { ...details, previous_plan: user.plan || null });
}

// A dispute/refund hold stays until a person clears it. Subscription and invoice events
// refresh only the entitlement the user holds now. allowReplace is for a new Checkout Session.
async function grantAccess(base44, email, data, opts = {}) {
  if (!data.plan || !KNOWN_PLANS.has(data.plan)) {
    await audit(
      base44,
      'billing_unknown_plan',
      'failed',
      '',
      `Unknown plan "${data.plan || ''}" for ${email}; not granted.`,
      {},
    );
    return null;
  }
  const user = await findLinkedUser(base44, {
    email,
    subscriptionId: data.stripe_subscription_id,
    customerId: data.stripe_customer_id,
  });
  if (!user) {
    console.warn(`No user found for email: ${email}`);
    return null;
  }
  const incoming = String(data.stripe_subscription_id || '');
  const current = String(user.stripe_subscription_id || '');
  if (!opts.allowReplace && incoming && current && incoming !== current) {
    await audit(base44, 'billing_grant_skipped', 'info', user.id, `Ignored grant for ${incoming}; current entitlement stays ${current}.`, { incoming, current, plan: user.plan || null });
    return user;
  }
  return commitUserWrite(base44, user, data);
}

async function downgradeIfCurrent(base44, email, subId, status, eventId, customerId) {
  const user = await findLinkedUser(base44, { email, subscriptionId: subId, customerId });
  if (!user) {
    await audit(base44, 'billing_subscription_unlinked', 'failed', '', `No app user for subscription ${subId} (${email || 'no email'}); not downgraded.`, { event_id: eventId, subscription_id: subId, status });
    return;
  }
  if (!storedEntitlementMatches(user, subId)) {
    await audit(base44, 'billing_subscription_stale', 'info', user.id, `Subscription ${subId} is ${status} but does not match stored entitlement ${user.stripe_subscription_id || 'none'}. Access unchanged.`, { event_id: eventId, subscription_id: subId, status, previous_plan: user.plan || null });
    return;
  }
  if (BILLING_HOLD.has(user.stripe_subscription_status)) {
    await audit(base44, 'billing_hold_kept', 'info', user.id, `Subscription ${subId} is ${status}; ${user.stripe_subscription_status} hold stays in place.`, { event_id: eventId, subscription_id: subId, status });
    return;
  }
  await commitUserWrite(base44, user, { plan: 'free', stripe_subscription_status: status });
}

// Book sales are their own product: record the buyer as a lead, never touch their plan.
async function recordBookPurchase(base44, session) {
  const email = String(session.customer_details?.email || session.customer_email || '').toLowerCase();
  if (!email) return;
  // SDK 0.8.25: filter(query, sort, limit) returns an ARRAY (the options-object/page form only exists in >=0.8.54).
  const items = await base44.asServiceRole.entities.BookLead.filter({ email }, '-created_date', 1);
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
    const verifier = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
    event = await verifier.webhooks.constructEventAsync(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error('Stripe signature verification failed:', String(err?.message || err));
    return Response.json({ error: 'Invalid Stripe signature' }, { status: 400 });
  }

  // ── STEP 3: use ONLY event.id, event.type, event.data.object from the VERIFIED event. ──
  const base44 = createClientFromRequest(req);
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
  let unlinkedNote = null;

  // Skip the merchant's Base44 self-test charge — not a customer order.
  if (event.data?.object?.metadata?.base44_test_checkout === 'true') {
    return Response.json({ received: true, test: true });
  }

  // Events that carry their own app metadata must prove they belong to this app before entity access.
  // Invoices and charges are checked after resolving their subscription/Checkout Session.
  const thisAppId = Deno.env.get('BASE44_APP_ID');
  if (!thisAppId) {
    console.error('BASE44_APP_ID is not set — cannot prove Stripe event ownership');
    return Response.json({ error: 'App ownership is not configured' }, { status: 500 });
  }
  const directOwnershipTypes = new Set([
    'checkout.session.completed',
    'checkout.session.async_payment_succeeded',
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
  ]);
  if (directOwnershipTypes.has(event.type)
    && !belongsToThisApp(event.data?.object?.metadata?.base44_app_id)) {
    return Response.json({ ignored: true, reason: 'other_app' });
  }

  // Dispute and refund objects do not carry the Checkout Session's app id. Resolve the charge
  // before any entity access so another app's charge cannot revoke a local account.
  let chargeCtx = null;
  if (event.type === 'charge.dispute.created' || event.type === 'charge.dispute.closed' || event.type === 'charge.refunded') {
    try {
      const obj = event.data.object;
      chargeCtx = await chargeContext(stripe, event.type === 'charge.refunded' ? obj : obj.charge);
    } catch (e) {
      console.error('Charge lookup failed:', String(e?.message || e));
      return Response.json({ error: 'Webhook processing failed' }, { status: 500 });
    }
    if (!belongsToThisApp(chargeCtx.appId)) {
      return Response.json({ ignored: true, reason: 'other_app' });
    }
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
    'charge.dispute.created',
    'charge.dispute.closed',
    'charge.refunded',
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

        // A book order is a separate product — it must never overwrite a buyer's plan.
        if (session.metadata?.product === 'surplus_book') {
          await recordBookPurchase(base44, session);
          break;
        }

        const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 10 });
        const plan = resolvePlan(lineItems, session.metadata?.plan);
        if (!plan || !KNOWN_PLANS.has(plan)) {
          await audit(base44, 'billing_unknown_plan', 'failed', '', `Checkout session ${session.id} resolved to unknown plan "${plan || ''}"; access unchanged.`, { event_id: event.id, session_id: session.id });
          break;
        }
        const isLifetime = plan.startsWith('lifetime_');
        const entitlementId = isLifetime
          ? `lifetime_${session.id}`
          : (typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || '');
        const updated = await grantAccess(base44, email, {
          plan,
          stripe_customer_id: session.customer,
          stripe_subscription_id: entitlementId,
          stripe_subscription_status: isLifetime ? 'lifetime' : 'checkout_completed',
        }, { allowReplace: true });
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
        const plan = resolvePlan(sub.items, sub.metadata?.plan);
        if (!plan || !KNOWN_PLANS.has(plan)) {
          await audit(base44, 'billing_unknown_plan', 'failed', '', `Subscription ${sub.id} resolved to unknown plan "${plan || ''}"; access unchanged.`, { event_id: event.id, subscription_id: sub.id });
          break;
        }
        const customerId = customerIdOf(sub.customer);
        const owner = await resolveOwner(base44, { metadataEmail: sub.metadata?.user_email, subscriptionId: sub.id, customerId });
        if (!owner.email) {
          unlinkedNote = `No metadata or stored Stripe link for subscription ${sub.id} (customer ${customerId || 'none'}); billing email was not used.`;
          await audit(base44, 'billing_subscription_unlinked', 'failed', '', unlinkedNote, { event_id: event.id, subscription_id: sub.id });
          break;
        }
        await upsertSubscription(base44, owner.email, sub, plan);
        await markReferralDiscount(
          base44,
          sub.metadata,
          customerId,
          sub.id,
        );
        if (sub.status === 'active' || sub.status === 'trialing') {
          await grantAccess(base44, owner.email, {
            plan,
            stripe_customer_id: customerId,
            stripe_subscription_id: sub.id,
            stripe_subscription_status: sub.status,
          });
        } else if (sub.status === 'incomplete' || sub.status === 'past_due') {
          const user = await findLinkedUser(base44, { email: owner.email, subscriptionId: sub.id, customerId });
          if (!user || !storedEntitlementMatches(user, sub.id)) {
            await audit(base44, 'billing_subscription_stale', 'info', user?.id || '', `Subscription ${sub.id} is ${sub.status} but does not match a stored entitlement. Access unchanged.`, { event_id: event.id, subscription_id: sub.id });
          } else {
            await commitUserWrite(base44, user, { stripe_subscription_status: sub.status });
          }
        } else if (sub.status === 'canceled' || sub.status === 'unpaid' || sub.status === 'incomplete_expired') {
          await downgradeIfCurrent(base44, owner.email, sub.id, sub.status, event.id, customerId);
        }
        break;
      }
      case 'invoice.paid': {
        const invoice = event.data.object;
        // Version-tolerant: Basil+ moved the link to invoice.parent.subscription_details.subscription.
        const rawSub = invoice.subscription ?? invoice.parent?.subscription_details?.subscription;
        const subscriptionId = typeof rawSub === 'string' ? rawSub : rawSub?.id;
        if (subscriptionId) {
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          if (!sub || !belongsToThisApp(sub.metadata)) break;
          const customerId = customerIdOf(sub.customer);
          const owner = await resolveOwner(base44, { metadataEmail: sub.metadata?.user_email, subscriptionId: sub.id, customerId });
          if (!owner.email) {
            unlinkedNote = `No metadata or stored Stripe link for invoice subscription ${sub.id}; billing email was not used.`;
            await audit(base44, 'billing_subscription_unlinked', 'failed', '', unlinkedNote, { event_id: event.id, subscription_id: sub.id });
            break;
          }
          const plan = resolvePlan(sub.items, sub.metadata?.plan);
          if (!plan || !KNOWN_PLANS.has(plan)) {
            await audit(base44, 'billing_unknown_plan', 'failed', '', `Paid invoice for subscription ${sub.id} resolved to unknown plan "${plan || ''}"; access unchanged.`, { event_id: event.id, subscription_id: sub.id });
            break;
          }
          await upsertSubscription(base44, owner.email, sub, plan);
          await grantAccess(base44, owner.email, {
            plan,
            stripe_customer_id: customerId,
            stripe_subscription_id: sub.id,
            stripe_subscription_status: sub.status,
          });
          // Marketing KPI: count the subscription's first real payment, once.
          await emitFirstSubscriptionPayment(base44, { invoice, sub, plan });
        }
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        // Version-tolerant: Basil+ moved the link to invoice.parent.subscription_details.subscription.
        const rawSub = invoice.subscription ?? invoice.parent?.subscription_details?.subscription;
        const subscriptionId = typeof rawSub === 'string' ? rawSub : rawSub?.id;
        if (subscriptionId) {
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          if (!sub || !belongsToThisApp(sub.metadata)) break;
          const customerId = customerIdOf(sub.customer);
          const owner = await resolveOwner(base44, { metadataEmail: sub.metadata?.user_email, subscriptionId: sub.id, customerId });
          const user = await findLinkedUser(base44, { email: owner.email, subscriptionId: sub.id, customerId });
          if (!user || !storedEntitlementMatches(user, sub.id)) {
            await audit(base44, 'billing_subscription_stale', 'info', user?.id || '', `Payment failed for subscription ${sub.id}; it is not the stored entitlement. Access unchanged.`, { event_id: event.id, subscription_id: sub.id });
          } else {
            await commitUserWrite(base44, user, { stripe_subscription_status: 'payment_failed' });
            if (!invoice.hosted_invoice_url) {
              throw new Error(`Invoice ${invoice.id} has no hosted invoice URL`);
            }
            await base44.asServiceRole.integrations.Core.SendEmail({
              to: user.email,
              from_name: 'OneClick SurplusFunds',
              subject: "Your payment didn't go through",
              body: `<p>We couldn't charge your card for your ${user.plan} plan.</p>
                     <p><a href="${invoice.hosted_invoice_url}">Update your payment method</a> to keep access.</p>`,
            });
          }
        }
        break;
      }
      case 'charge.dispute.created': {
        // Chargeback opened: revoke the funded entitlement and leave an admin-visible trail.
        await revokeAccess(base44, chargeCtx, 'disputed', event.id);
        break;
      }
      case 'charge.dispute.closed': {
        // Won disputes are flagged for a human to restore access; lost ones stay revoked.
        const dispute = event.data.object;
        const owner = await resolveOwner(base44, { metadataEmail: chargeCtx.email, subscriptionId: chargeCtx.subscriptionId, customerId: chargeCtx.customerId });
        const user = await findLinkedUser(base44, { email: owner.email, subscriptionId: chargeCtx.subscriptionId, customerId: chargeCtx.customerId });
        const email = user?.email || owner.email;
        await audit(
          base44,
          `billing_dispute_closed_${dispute.status}`,
          dispute.status === 'won' ? 'info' : 'success',
          user?.id || '',
          dispute.status === 'won'
            ? `Dispute ${dispute.id} WON for ${email || chargeCtx.paymentContact || 'unknown'} - review and restore access manually if the subscription is still active.`
            : `Dispute ${dispute.id} closed with status ${dispute.status} for ${email || chargeCtx.paymentContact || 'unknown'}; access stays revoked.`,
          { event_id: event.id, dispute_id: dispute.id, charge_id: chargeCtx.chargeId, status: dispute.status },
        );
        break;
      }
      case 'charge.refunded': {
        if (chargeCtx.fullyRefunded) {
          await revokeAccess(base44, chargeCtx, 'refunded', event.id);
        } else {
          await audit(base44, 'billing_partial_refund', 'info', '', `Partial refund on charge ${chargeCtx.chargeId} (${chargeCtx.paymentContact || 'unknown'}); access unchanged.`, { event_id: event.id, charge_id: chargeCtx.chargeId, amount_refunded: event.data.object.amount_refunded });
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const customerId = customerIdOf(sub.customer);
        const owner = await resolveOwner(base44, { metadataEmail: sub.metadata?.user_email, subscriptionId: sub.id, customerId });
        if (!owner.email) {
          unlinkedNote = `No metadata or stored Stripe link for deleted subscription ${sub.id} (customer ${customerId || 'none'}); billing email was not used.`;
          await audit(base44, 'billing_subscription_unlinked', 'failed', '', unlinkedNote, { event_id: event.id, subscription_id: sub.id });
          break;
        }
        await upsertSubscription(base44, owner.email, sub, sub.metadata?.plan);
        await downgradeIfCurrent(base44, owner.email, sub.id, 'deleted', event.id, customerId);
        break;
      }
    }

    await base44.asServiceRole.entities.BillingEvent.update(billingEvent.id, {
      status: 'processed',
      processed_at: new Date().toISOString(),
      ...(unlinkedNote ? { error: unlinkedNote } : {}),
    });
    return Response.json({ received: true });
  } catch (error) {
    console.error('stripeWebhook processing error:', error);
    await base44.asServiceRole.entities.BillingEvent.update(billingEvent.id, {
      status: 'failed',
      processed_at: new Date().toISOString(),
    }).catch(() => {});
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}