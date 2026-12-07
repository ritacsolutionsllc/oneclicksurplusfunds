import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Sends a single claimant outreach email via the platform's SendEmail integration.
// Logs the send as an Activity entry on the claim, and counts against simple
// per-user rate limits to prevent abuse.
//
// Trust boundary: the recipient must be the email address on file for THIS
// claim's claimant (never an address the caller supplies freely), and the body
// is sent as escaped text so the function cannot be used as an open mail relay.

const DAILY_LIMITS = { free: 0, starter: 25, pro: 200 };
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MAX_SUBJECT = 200;
const MAX_BODY = 20000;

function planTier(plan) {
  if (!plan || plan === 'free') return 'free';
  if (plan.startsWith('starter_')) return 'starter';
  if (plan.startsWith('pro_') || plan === 'lifetime_pro') return 'pro';
  // Agency tiers previously fell through to 'free'; they get at least Pro limits.
  if (plan.startsWith('agency_') || plan === 'lifetime_agency') return 'pro';
  return 'free';
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Plain-text outreach message → safe HTML (line breaks preserved, no raw markup).
function toSafeBody(text) {
  return esc(String(text).slice(0, MAX_BODY)).replace(/\r\n?/g, '\n').replace(/\n/g, '<br>');
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { claim_id, to_email, subject, message } = body;
    if (!claim_id || !to_email || !subject || !message) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const tier = planTier(user.plan);
    const dailyLimit = DAILY_LIMITS[tier] ?? 0;
    if (dailyLimit === 0) {
      return Response.json({ error: 'plan_required', message: 'Outreach is available on Starter and Pro plans.' }, { status: 403 });
    }

    // Verify the claim exists and belongs to this user (RLS also enforces this).
    const claim = await base44.entities.Claim.get(claim_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!claim) return Response.json({ error: 'Claim not found' }, { status: 404 });
    const ownsClaim =
      claim.created_by_id === user.id ||
      claim.user_id === user.email ||
      (!!claim.team_id && claim.team_id === user.team_id) ||
      user.role === 'admin';
    if (!ownsClaim) return Response.json({ error: 'Claim not found' }, { status: 404 });

    // The recipient must be an email address on file for this claim's claimant.
    let claimants = await base44.entities.Claimant.filter({ claim_id });
    claimants = Array.isArray(claimants) ? claimants : [];
    if (claim.claimant_id && !claimants.some((c) => c.id === claim.claimant_id)) {
      const linked = await base44.entities.Claimant.get(claim.claimant_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (linked) claimants = [...claimants, linked];
    }
    const allowedRecipients = new Set(
      claimants
        .map((c) => String(c.email || '').trim().toLowerCase())
        .filter((email) => EMAIL_RE.test(email))
    );

    const recipient = String(to_email).trim();
    if (!EMAIL_RE.test(recipient)) {
      return Response.json({ error: 'invalid_recipient', message: 'Enter a valid email address.' }, { status: 400 });
    }
    if (!allowedRecipients.has(recipient.toLowerCase())) {
      return Response.json({
        error: 'recipient_not_allowed',
        message: 'Outreach can only be sent to the email address on file for this claim\u2019s claimant. Add the claimant\u2019s email on the claim, then try again.',
      }, { status: 403 });
    }

    const cleanSubject = String(subject).replace(/[\r\n]+/g, ' ').trim().slice(0, MAX_SUBJECT);
    if (!cleanSubject) {
      return Response.json({ error: 'invalid_subject', message: 'Subject is required.' }, { status: 400 });
    }
    const safeBody = toSafeBody(message);
    if (!safeBody.trim()) {
      return Response.json({ error: 'invalid_message', message: 'Message is required.' }, { status: 400 });
    }

    // Rate-limit by counting today's outreach activities for this user
    const today = new Date().toISOString().slice(0, 10);
    const todaysActivity = await base44.entities.Activity.filter({
      activity_type: 'email',
      actor_email: user.email,
    }, '-happened_at', 500);
    const usedToday = todaysActivity.filter((a) => (a.happened_at || a.created_date || '').startsWith(today)).length;
    if (usedToday >= dailyLimit) {
      return Response.json({ error: 'rate_limited', message: `Daily email limit reached (${dailyLimit}).`, used: usedToday, limit: dailyLimit }, { status: 429 });
    }

    // Send email — sender name is the verified account name, never caller-supplied.
    await base44.asServiceRole.integrations.Core.SendEmail({
      from_name: user.full_name || undefined,
      to: recipient,
      subject: cleanSubject,
      body: safeBody,
    });

    // Log activity
    await base44.entities.Activity.create({
      claim_id,
      team_id: user.team_id || user.email,
      activity_type: 'email',
      summary: `Sent email to ${recipient}: ${cleanSubject.slice(0, 80)}`,
      body: String(message).slice(0, 4000),
      happened_at: new Date().toISOString(),
      actor_email: user.email,
      actor_name: user.full_name || undefined,
      meta: { to_email: recipient, subject: cleanSubject },
      description: `Outreach email · ${recipient}`,
    });

    return Response.json({ ok: true, used: usedToday + 1, limit: dailyLimit });
  } catch (error) {
    console.error('sendOutreachEmail failed', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});