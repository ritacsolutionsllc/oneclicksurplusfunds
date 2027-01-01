import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Admin-only: sets a user's plan. Non-admins can never write `plan` or `role`
// on a User record — this server-side assertion is the only path.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    // Admin guard — first line.
    let caller = null;
    try { caller = await base44.auth.me(); } catch (_) {}
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden — admin only' }, { status: 403 });

    const { user_id, plan } = await req.json();
    if (!user_id) return Response.json({ error: 'user_id is required' }, { status: 400 });

    const ALLOWED_PLANS = ['free', 'starter_monthly', 'starter_annual', 'pro_monthly', 'pro_annual', 'agency_monthly', 'agency_annual', 'agency_plus_monthly', 'agency_plus_annual', 'lifetime_pro', 'lifetime_agency'];
    if (!ALLOWED_PLANS.includes(plan)) {
      return Response.json({ error: 'Invalid plan' }, { status: 400 });
    }

    const svc = base44.asServiceRole.entities;
    const target = await svc.User.get(user_id).catch(() => null);
    if (!target) return Response.json({ error: 'User not found' }, { status: 404 });
    const previousPlan = target.plan || null;
    await svc.User.update(user_id, { plan });
    await svc.AuditLog.create({
      actor_email: caller.email,
      action: 'admin_set_user_plan',
      status: 'success',
      target_type: 'User',
      target_id: user_id,
      message: `Plan changed from ${previousPlan || 'free'} to ${plan}.`,
      details: { previous_plan: previousPlan, new_plan: plan },
    }).catch((e) => console.warn('setUserPlan audit write failed:', e?.message || e));

    return Response.json({ ok: true, user_id, plan });
  } catch (error) {
    console.error('setUserPlan error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}