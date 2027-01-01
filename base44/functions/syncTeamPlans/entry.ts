import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { seatLimit } from '../../shared/plans.ts';
import { schedulerGate } from '../../shared/throttle.ts';

// Daily: team members inherit the owner's plan. If the owner's plan no longer
// includes seats (downgrade/cancel), members are detached and set to free.
// Admin or scheduler only.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let me: any = null;
    try { me = await base44.auth.me(); } catch (_) { /* scheduler */ }
    if (me && me.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    if (!me && !(await schedulerGate(base44, 'syncTeamPlans', 20 * 3600 * 1000))) return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });

    const svc = base44.asServiceRole.entities;
    const owners = await svc.User.filter({ team_role: 'owner' });
    const out = { teams: owners.length, synced: 0, detached: 0, errors: 0 };

    for (const owner of owners) {
      const members = (await svc.User.filter({ team_id: owner.team_id })).filter((u: any) => u.id !== owner.id);
      const seats = seatLimit(owner.plan);
      // Over the seat limit (e.g. Agency Plus → Agency): keep the oldest members.
      members.sort((a: any, b: any) => String(a.created_date).localeCompare(String(b.created_date)));
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        try {
          if (seats === 0 || i + 1 >= seats) {
            await svc.User.update(m.id, { team_id: String(m.email).toLowerCase(), team_role: null, team_owner_email: null, plan: 'free' });
            out.detached++;
          } else if (m.plan !== owner.plan) {
            await svc.User.update(m.id, { plan: owner.plan });
            out.synced++;
          }
        } catch (e) {
          console.error(`sync member ${m.id} failed:`, e);
          out.errors++;
        }
      }
    }
    return Response.json(out);
  } catch (error) {
    console.error('syncTeamPlans error:', error);
    return Response.json({ error: 'Sync failed' }, { status: 500 });
  }
});
