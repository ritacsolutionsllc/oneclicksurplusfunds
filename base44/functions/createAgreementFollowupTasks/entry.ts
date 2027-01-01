import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { schedulerGate } from '../../shared/throttle.ts';

// Daily: for every agreement sent 3+ days ago and still unsigned, make sure the
// claim's owner has an open follow-up Task. Idempotent via Task.auto_key.
// Complements sendSignatureReminders (which emails the signer); this one puts the
// call/text on the operator's list. Admin or scheduler only.

const DAY = 86400000;
const MIN_AGE_DAYS = 3;

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let me: any = null;
    try { me = await base44.auth.me(); } catch (_) { /* scheduler */ }
    if (me && me.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    if (!me && !(await schedulerGate(base44, 'createAgreementFollowupTasks', 20 * 3600 * 1000))) return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });

    const svc = base44.asServiceRole.entities;
    const now = Date.now();
    const sent = await svc.Agreement.filter({ status: 'sent' }, '-sent_at', 2000);
    const stale = sent.filter((a: any) => a.sent_at && now - new Date(a.sent_at).getTime() >= MIN_AGE_DAYS * DAY);
    const out = { checked: stale.length, created: 0, existing: 0, errors: 0 };

    for (const a of stale) {
      const key = `agreement_followup:${a.id}`;
      try {
        const existing = await svc.Task.filter({ auto_key: key }, '-created_date', 1);
        if (existing.length) { out.existing++; continue; }
        const owner = a.created_by_id ? await svc.User.get(a.created_by_id).catch(() => null) : null;
        const days = Math.floor((now - new Date(a.sent_at).getTime()) / DAY);
        const who = a.recipient_name || a.signer_name || a.recipient_email || 'the claimant';
        await svc.Task.create({
          title: `Follow up: ${who} hasn't signed the ${String(a.type || 'agreement').replace(/_/g, ' ')} (${days} days)`,
          type: 'followup',
          priority: days >= 7 ? 'high' : 'medium',
          claim_id: a.claim_id || undefined,
          // Same visibility rule as sendDeadlineReminders: the creator's team_id (their email when solo).
          team_id: owner?.team_id || owner?.email || a.team_id || a.created_by_id || 'system',
          due_date: new Date().toISOString().slice(0, 10),
          description: `Sent ${String(a.sent_at).slice(0, 10)} to ${a.recipient_email || 'recipient'}. Call or text to confirm they received it, answer questions, or resend the signing link from the claim.`,
          auto_key: key,
          source: 'system',
        });
        out.created++;
      } catch (e) {
        console.error(`follow-up task for agreement ${a.id} failed:`, e);
        out.errors++;
      }
    }
    return Response.json(out);
  } catch (error) {
    console.error('createAgreementFollowupTasks error:', error);
    return Response.json({ error: 'Follow-up task run failed' }, { status: 500 });
  }
});
