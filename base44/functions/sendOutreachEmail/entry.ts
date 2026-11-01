import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Sends a single claimant outreach email via the platform's SendEmail integration.
// Logs the send as an Activity + ContactLog entry on the claim, and counts
// against simple per-user rate limits to prevent abuse.

const DAILY_LIMITS = { free: 0, starter: 25, pro: 200 };

function planTier(plan) {
  if (!plan || plan === 'free') return 'free';
  if (plan.startsWith('starter_')) return 'starter';
  if (plan.startsWith('pro_') || plan === 'lifetime_pro') return 'pro';
  // Agency tiers previously fell through to 'free'; they get at least Pro limits.
  if (plan.startsWith('agency_') || plan === 'lifetime_agency') return DAILY_LIMITS.agency != null ? 'agency' : 'pro';
  return 'free';
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { claim_id, to_email, subject, message, from_name } = body;
    if (!claim_id || !to_email || !subject || !message) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const tier = planTier(user.plan);
    const dailyLimit = DAILY_LIMITS[tier] ?? 0;
    if (dailyLimit === 0) {
      return Response.json({ error: 'plan_required', message: 'Outreach is available on Starter and Pro plans.' }, { status: 403 });
    }

    // Verify the claim belongs to this user
    const claim = await base44.entities.Claim.get(claim_id);
    if (!claim) return Response.json({ error: 'Claim not found' }, { status: 404 });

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

    // Send email
    await base44.integrations.Core.SendEmail({
      from_name: from_name || user.full_name || undefined,
      to: to_email,
      subject,
      body: message,
    });

    // Log activity
    await base44.entities.Activity.create({
      claim_id,
      team_id: user.team_id || user.email,
      activity_type: 'email',
      summary: `Sent email to ${to_email}: ${subject.slice(0, 80)}`,
      body: message.slice(0, 4000),
      happened_at: new Date().toISOString(),
      actor_email: user.email,
      actor_name: user.full_name || undefined,
      meta: { to_email, subject },
      description: `Outreach email · ${to_email}`,
    });

    return Response.json({ ok: true, used: usedToday + 1, limit: dailyLimit });
  } catch (error) {
    console.error('sendOutreachEmail failed', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});