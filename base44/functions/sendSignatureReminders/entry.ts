import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { SITE_URL, appOrigin } from '../../shared/site.ts';

// Scheduled job: emails claimants who received a sign link >= 48h ago and still haven't signed.
// Idempotent: skips agreements where reminder_sent_at is already set.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const HOUR = 60 * 60 * 1000;
    const now = Date.now();
    const cutoff48hIso = new Date(now - 48 * HOUR).toISOString();
    const cutoff72hIso = new Date(now - 72 * HOUR).toISOString();

    // 48h is the earlier of the two cutoffs, so this is the superset both reminder tiers draw from.
    const candidates = await base44.asServiceRole.entities.Agreement.filter({
      status: 'sent',
      sent_at: { $lte: cutoff48hIso },
    });
    const baseUrl = appOrigin(req) || SITE_URL;

    // First reminder at 48h — only if no reminder sent yet.
    const dueFirst = candidates.filter((a) =>
      a.sent_at && a.sent_at <= cutoff48hIso &&
      !a.reminder_sent_at &&
      a.recipient_email && a.sign_token
    );

    // Second reminder at 72h — only if first reminder was sent and second hasn't been.
    const dueSecond = candidates.filter((a) =>
      a.sent_at && a.sent_at <= cutoff72hIso &&
      a.reminder_sent_at && !a.second_reminder_sent_at &&
      a.recipient_email && a.sign_token
    );

    const buildFirst = (a, signLink) => ({
      subject: 'Reminder: please sign your surplus funds agreement',
      body:
`Hi ${a.recipient_name || 'there'},

This is a friendly reminder to sign your surplus funds recovery agreement. We sent the link about 48 hours ago, and it's still waiting on your signature.

Sign here: ${signLink}

Signing takes less than a minute — just type your name and draw your signature. If you have any questions before signing, simply reply to this email.

Thank you,
The Surplus Recovery Team`,
    });

    const buildSecond = (a, signLink) => ({
      subject: 'Final reminder: your surplus funds agreement is waiting',
      body:
`Hi ${a.recipient_name || 'there'},

We're following up one more time — your surplus funds recovery agreement has been waiting on your signature for about three days now. To keep your claim moving and avoid missing any county filing deadlines, please review and sign at your earliest convenience.

Sign here: ${signLink}

It only takes a minute. If you have questions, or if you'd prefer we walk you through it on the phone, just reply to this email.

Thank you,
The Surplus Recovery Team`,
    });

    const results = [];

    const sendBatch = async (list, builder, updateField) => {
      for (const a of list) {
        const signLink = `${baseUrl}/sign/${a.sign_token}`;
        const { subject, body } = builder(a, signLink);
        try {
          await base44.asServiceRole.integrations.Core.SendEmail({ to: a.recipient_email, subject, body });
          await base44.asServiceRole.entities.Agreement.update(a.id, { [updateField]: new Date().toISOString() });
          results.push({ agreement_id: a.id, stage: updateField, ok: true });
        } catch (e) {
          console.error('Reminder send failed', a.id, updateField, e?.message);
          results.push({ agreement_id: a.id, stage: updateField, ok: false, error: e.message });
        }
      }
    };

    await sendBatch(dueFirst, buildFirst, 'reminder_sent_at');
    await sendBatch(dueSecond, buildSecond, 'second_reminder_sent_at');

    return Response.json({
      checked: candidates.length,
      due_first: dueFirst.length,
      due_second: dueSecond.length,
      sent: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});