import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Scheduled job: emails claimants who received a sign link >= 48h ago and still haven't signed.
// Idempotent: skips agreements where reminder_sent_at is already set.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const FORTY_EIGHT_H = 48 * 60 * 60 * 1000;
    const now = Date.now();
    const cutoffIso = new Date(now - FORTY_EIGHT_H).toISOString();

    // Pull all "sent" agreements (service role so the scheduler can see across users).
    const candidates = await base44.asServiceRole.entities.Agreement.filter({ status: 'sent' });

    const due = candidates.filter((a) =>
      a.sent_at &&
      a.sent_at <= cutoffIso &&
      !a.reminder_sent_at &&
      a.recipient_email &&
      a.sign_token
    );

    // Build base URL for sign links from the request origin.
    const baseUrl = new URL(req.url).origin.replace(/\/$/, '');

    const results = [];
    for (const a of due) {
      const signLink = `${baseUrl}/sign/${a.sign_token}`;

      const name = a.recipient_name || 'there';
      const subject = 'Reminder: please sign your surplus funds agreement';
      const body =
`Hi ${name},

This is a friendly reminder to sign your surplus funds recovery agreement. We sent the link about 48 hours ago, and it's still waiting on your signature.

Sign here: ${signLink}

Signing takes less than a minute — just type your name and draw your signature. If you have any questions before signing, simply reply to this email.

Thank you,
The Surplus Recovery Team`;

      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: a.recipient_email,
          subject,
          body,
        });
        await base44.asServiceRole.entities.Agreement.update(a.id, {
          reminder_sent_at: new Date().toISOString(),
        });
        results.push({ agreement_id: a.id, ok: true });
      } catch (e) {
        results.push({ agreement_id: a.id, ok: false, error: e.message });
      }
    }

    return Response.json({
      checked: candidates.length,
      due: due.length,
      sent: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});