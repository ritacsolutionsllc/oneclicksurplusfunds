import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Daily: ends admin-granted Pro access (adminRewards.grantManualPro) once manual_pro_access_until passes.
// - User with an active/trialing Stripe subscription: keep their plan, just clear the manual-grant fields.
// - Everyone else: plan -> 'free'.
// Every change is written to AuditLog. Scheduler (no user token) or admins only. Idempotent.

const ACTIVE_STRIPE = new Set(['active', 'trialing', 'past_due']);

// Anonymous callers are treated as the workflow scheduler: throttled via SystemSetting
// so a public caller cannot run this job more often than its schedule.
async function schedulerGate(base44: any, key: string, minMs: number): Promise<boolean> {
  const svc = base44.asServiceRole.entities.SystemSetting;
  const k = `job_last_run:${key}`;
  const row = (await svc.filter({ key: k }, '-updated_date', 1))[0];
  const last = Date.parse(row?.value || '') || 0;
  if (Date.now() - last < minMs) return false;
  const now = new Date().toISOString();
  if (row) await svc.update(row.id, { value: now });
  else await svc.create({ key: k, category: 'jobs', label: `Last run: ${key}`, value_type: 'string', value: now, enabled: true });
  return true;
}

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
      const update = hasStripe
        ? { manual_pro_access_until: null, manual_pro_access_reason: null }
        : { plan: 'free', manual_pro_access_until: null, manual_pro_access_reason: null };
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
          details: { previous_plan: u.plan || null, new_plan: hasStripe ? u.plan || null : 'free' },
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
