import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const FROM_NAME = 'OneClick SurplusFunds';
const SUBJECT = '🎉 Early Supporter Special — Lifetime PRO for $99 (Ends July 4th)';
const OFFER_DEADLINE = new Date('2026-07-04T23:59:59-07:00');

function buildEmailBody(firstName) {
  return `Hi ${firstName},

Welcome to OneClick SurplusFunds — and thank you for joining us! 🙌

We wanted to reach out personally because we have something special just for our earliest supporters.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 EARLY SUPPORTER EXCLUSIVE OFFER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Lock in Lifetime PRO Membership for just $99 — ONE TIME. No monthly fees. Ever.

This offer expires July 4th, 2026. After that, it's gone for good.

👉 Claim your Lifetime PRO now:
https://oneclick-surplus-funds.base44.app/upgrade

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Here's what you get with Lifetime PRO:

✅ Unlimited claims — no caps, ever
✅ Full 47-state surplus funds database
✅ AI-powered lead scoring & enrichment
✅ OSINT lab & skip tracing tools
✅ Outreach playbooks & templates
✅ Pro Hub with weekly expert tips
✅ Deal share pipeline
✅ Priority support
✅ Every future PRO feature — for life

We have put in countless hours of work to bring you the most comprehensive surplus funds CRM and learning platform on the net — and we stand behind it 100%, guaranteed.

This is your chance to lock in the best price we will ever offer. Help us keep building, and we'll keep delivering tools that give you a real edge.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👉 https://oneclick-surplus-funds.base44.app/upgrade
Offer ends July 4th, 2026
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Thank you for being here from the beginning. It means everything to us.

With gratitude,
The OneClick SurplusFunds Team

---
You're receiving this because you created an account on OneClick SurplusFunds.
`;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });


    // Offer expired — stop sending
    if (new Date() > OFFER_DEADLINE) {
      console.log('sendEarlySupporterEmail: offer deadline passed, nothing to do');
      return Response.json({ success: true, skipped: true, reason: 'offer_expired', sent: 0 });
    }

    // Fetch all users; filter those who haven't received the email yet
    const users = await base44.asServiceRole.entities.User.list('-created_date', 200);
    const pending = (users || []).filter(u => u && u.email && !u.earlySupporterEmailSentAt);

    console.log(`sendEarlySupporterEmail: ${pending.length} pending users`);

    const results = [];
    for (const user of pending) {
      const firstName = (user.full_name || '').trim().split(/\s+/)[0] || 'there';
      let sent = false;
      let errMsg = null;

      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          from_name: FROM_NAME,
          to: user.email,
          subject: SUBJECT,
          body: buildEmailBody(firstName),
        });
        sent = true;
        console.log(`sendEarlySupporterEmail: sent to ${user.email}`);
      } catch (e) {
        errMsg = e.message;
        console.error(`sendEarlySupporterEmail: failed for ${user.email}: ${errMsg}`);
      }

      // Always mark so we don't retry failed addresses endlessly
      await base44.asServiceRole.entities.User.update(user.id, {
        earlySupporterEmailSentAt: new Date().toISOString(),
        earlySupporterEmailStatus: sent ? 'sent' : 'failed',
      });

      results.push({ email: user.email, sent, error: errMsg });
    }

    return Response.json({ success: true, processed: results.length, results });

  } catch (error) {
    console.error('sendEarlySupporterEmail: unexpected error', error);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});