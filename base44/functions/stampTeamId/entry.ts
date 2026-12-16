import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Entity "create" automation: copy the creator's team_id onto new team-scoped records
// so teammates can see them (RLS matches data.team_id to user.data.team_id).
//
// Caller-agnostic and idempotent: the record and its creator are re-read with the
// service role, and team_id is only ever set to the CREATOR's own team_id. A forged
// call therefore cannot move a record into another team.

const ALLOWED = new Set(['Claim', 'Claimant', 'Agreement', 'Task', 'ContactLog', 'ClaimDocument', 'ClaimMessage', 'Activity', 'ClaimPayment', 'Submission']);

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const payload = await req.json().catch(() => ({}));
    const event = payload?.event || {};
    const id = String(event.entity_id || payload?.data?.id || '');
    let entity = String(event.entity_name || payload?.entity_name || '');
    if (!id || !/^[a-f0-9]{24}$/i.test(id)) return Response.json({ skipped: 'no entity id' });

    const svc = base44.asServiceRole.entities;
    let rec: any = null;
    if (ALLOWED.has(entity)) {
      rec = await svc[entity].get(id).catch(() => null);
    } else {
      // Payload without an entity name: find the record among the allowed entities.
      for (const name of ALLOWED) {
        rec = await svc[name].get(id).catch(() => null);
        if (rec) { entity = name; break; }
      }
    }
    if (!rec?.created_by_id) return Response.json({ skipped: 'no record or creator' });

    const creator = await svc.User.get(rec.created_by_id).catch(() => null);
    const teamId = creator?.team_role ? creator.team_id : null;
    if (!teamId) return Response.json({ skipped: 'creator not on a team' });
    if (rec.team_id === teamId) return Response.json({ skipped: 'already stamped' });

    await svc[entity].update(id, { team_id: teamId });
    return Response.json({ ok: true, entity, team_id: teamId });
  } catch (error) {
    console.error('stampTeamId error:', error);
    return Response.json({ error: 'Could not stamp team' }, { status: 500 });
  }
});
