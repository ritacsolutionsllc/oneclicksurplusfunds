import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { schedulerGate } from '../../shared/throttle.ts';
import { isPaidPlan } from '../../shared/plans.ts';

// Daily: ends admin-granted Pro access (adminRewards.grantManualPro) once manual_pro_access_until passes.
// - User with an active/trialing Stripe subscription: return to the plan they pay for and clear the manual-grant fields.
// - Everyone else: plan -> 'free'.
// Every change is written to AuditLog. Scheduler (no user token) or admins only. Idempotent.

const ACTIVE_STRIPE = new Set(['active', 'trialing', 'past_due']);

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let caller = null;
    try { caller = await base44.auth.me(); } catch (_) { /* scheduler: no user token */ }
    if (caller && caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    if (!caller && !(await schedulerGate(base44, 'expireManualProAccess', 20 * 3600 * 1000))) return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });

    const svc = base44.asServiceRole;
    const now = Date.now();
    const users = await svc.entities.User.list('-updated_date', 5000);
    const expired = users.filter((u) => u.manual_pro_access_until && Date.parse(u.manual_pro_access_until) <= now);

    let downgraded = 0, cleared = 0, errors = 0;
    for (const u of expired) {
      const hasStripe = !!u.stripe_subscription_id && ACTIVE_STRIPE.has(String(u.stripe_subscription_status || '').toLowerCase());
      // A paying customer goes back to the plan they pay for (a Starter customer may have been lifted to Pro).
      const row = hasStripe
        ? (await svc.entities.Subscription.filter({ stripe_subscription_id: u.stripe_subscription_id }).catch(() => []))[0]
        : null;
      const newPlan = hasStripe ? (isPaidPlan(row?.plan_name) ? row.plan_name : u.plan) : 'free';
      const previousPlan = u.plan || null;
      const update = { plan: newPlan, manual_pro_access_until: null, manual_pro_access_reason: null };
      try {
        await svc.entities.User.update(u.id, update);
        hasStripe ? cleared++ : downgraded++;
        await svc.entities.AuditLog.create({
          actor_email: caller?.email || 'system:expireManualProAccess',
          action: hasStripe ? 'manual_pro_expired_kept_stripe_plan' : 'manual_pro_expired_downgraded',
          status: 'success',
          target_type: 'User',
          target_id: u.id,
          message: `Manual Pro access ended (was until ${u.manual_pro_access_until}; reason: ${u.manual_pro_access_reason || 'n/a'}).`,
          details: { previous_plan: previousPlan, new_plan: newPlan || null },
        }).catch((e) => console.warn(`audit log write failed for ${u.id}: ${e?.message || e}`));
      } catch (e) {
        errors++;
        console.error(`expire manual pro for user ${u.id} failed: ${e?.message || e}`);
      }
    }

    return Response.json({ ok: true, checked: users.length, expired: expired.length, downgraded, cleared, errors });
  } catch (error) {
    console.error('expireManualProAccess error:', error);
    return Response.json({ error: 'Expiry run failed' }, { status: 500 });
  }
});
