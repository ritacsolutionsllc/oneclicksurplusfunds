import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// One-time admin migration: stamp team_id on every existing record.
// Per-entity: try bulkUpdate (team_id = created_by_id, or "system" if no creator);
// if that fails on legacy rows, fall back to updateMany $set (no schema validation).
// Users → team_id = email.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    let me = null;
    try { me = await base44.auth.me(); } catch (_) {}
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (me.role !== 'admin') return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });

    const ENTITIES = [
      'Claimant', 'Claim', 'Agreement', 'ClaimPayment', 'ClaimDocument',
      'ContactLog', 'ClaimMessage', 'ClaimDeficiency', 'ClaimEscalation',
      'ClaimReminder', 'ClaimVerificationSnapshot', 'Submission', 'SubmissionPacket',
      'MailingEvent', 'MailingProof', 'OsintSearch', 'OsintEnrichment', 'OsintCache',
      'LeadInteraction', 'LeadOutcome', 'ClaimantPreference', 'Task', 'Activity', 'Alert'
    ];

    const results = {};
    for (const name of ENTITIES) {
      const records = await base44.asServiceRole.entities[name].list('-created_date', 1000);
      const need = records.filter((r) => !r.team_id);
      let backfilled = 0;
      let method = 'none';
      if (need.length > 0) {
        try {
          const updates = need.map((r) => ({ id: r.id, team_id: r.created_by_id || 'system' }));
          await base44.asServiceRole.entities[name].bulkUpdate(updates);
          backfilled = updates.length;
          method = 'bulkUpdate:created_by_id';
        } catch (bulkErr) {
          // Legacy rows may fail full-record validation; fall back to $set (no schema validation).
          await base44.asServiceRole.entities[name].updateMany({ team_id: { $exists: false } }, { $set: { team_id: 'system' } });
          backfilled = need.length;
          method = 'updateMany:system (fallback)';
        }
      }
      results[name] = { total: records.length, backfilled, method };
    }

    // Users → team_id = email (bulk ops on User are blocked; update one at a time, never throw)
    const users = await base44.asServiceRole.entities.User.list('-created_date', 1000);
    const userNeed = users.filter((u) => !u.team_id);
    let userBackfilled = 0;
    let userErrors = 0;
    for (const u of userNeed) {
      try {
        await base44.asServiceRole.entities.User.update(u.id, { team_id: u.email || u.id });
        userBackfilled++;
      } catch (_) {
        userErrors++;
      }
    }
    results['User'] = { total: users.length, backfilled: userBackfilled, errors: userErrors };

    return Response.json({ results });
  } catch (error) {
    console.error('backfillTeamId error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}