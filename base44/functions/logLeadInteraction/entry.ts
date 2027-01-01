import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Use the authenticated user — never trust a client-supplied user_id.
    let user = null;
    try { user = await base44.auth.me(); } catch (_) {}
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { lead_id, event_type, context, plan, score, probability, tag, session_id, position, is_fresh, is_hot } = body;

    if (!event_type) {
      return Response.json({ error: 'Missing required field: event_type' }, { status: 400 });
    }

    await base44.asServiceRole.entities.LeadInteraction.create({
      user_id: user.id,
      team_id: user.team_id || user.email,
      lead_id: lead_id || null,
      session_id: session_id || null,
      event_type,
      context: context || null,
      plan: plan || user.plan || null,
      score: score ?? null,
      probability: probability ?? null,
      tag: tag || null,
      position: position ?? null,
      is_fresh: is_fresh ?? null,
      is_hot: is_hot ?? null,
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('LeadInteraction log error:', error.message);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});