import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Runs daily — sends email alerts for claims with deadlines exactly 3 days away

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // This is a scheduled/service function — use service role
    const allClaims = await base44.asServiceRole.entities.Claim.list('-deadline_date', 1000);

    const now = new Date();
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() + 3);
    const targetStr = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD

    // Find claims with a deadline in exactly 3 days and still active
    const dueIn3Days = allClaims.filter((c) => {
      if (!c.deadline_date) return false;
      const dl = c.deadline_date.split('T')[0];
      const activeStatuses = ['intake', 'researching', 'outreach', 'packet_prep', 'submitted', 'awaiting_response'];
      return dl === targetStr && activeStatuses.includes(c.status);
    });

    if (dueIn3Days.length === 0) {
      return Response.json({ sent: 0, message: 'No deadlines in 3 days' });
    }

    // Group by creator (user) to send one email per user
    const byUser = {};
    for (const claim of dueIn3Days) {
      const uid = claim.created_by_id || 'unknown';
      if (!byUser[uid]) byUser[uid] = [];
      byUser[uid].push(claim);
    }

    const appBaseUrl = 'https://superagent-b2d614b7.base44.app';
    let sent = 0;

    for (const [userId, userClaims] of Object.entries(byUser)) {
      // Get user email
      let userEmail = null;
      try {
        const users = await base44.asServiceRole.entities.User.filter({ id: userId });
        userEmail = users[0]?.email;
      } catch (_) { /* skip */ }
      if (!userEmail) continue;

      const rows = userClaims.map((c) => {
        const claimUrl = `${appBaseUrl}/workspace/${c.id}`;
        const amount = c.surplus_amount ? `$${Number(c.surplus_amount).toLocaleString()}` : '—';
        return `
          <tr>
            <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">${c.owner_name || '—'}</td>
            <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">${c.county_name || '—'}${c.state ? `, ${c.state}` : ''}</td>
            <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">${amount}</td>
            <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">
              <a href="${claimUrl}" style="color:#3b82f6;text-decoration:none;font-weight:600;">Open Claim →</a>
            </td>
          </tr>`;
      }).join('');

      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:640px;margin:0 auto;color:#111827;">
          <div style="background:linear-gradient(135deg,#1e3a5f,#2563eb);padding:28px 32px;border-radius:12px 12px 0 0;">
            <h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;">⏰ Deadline Alert — 3 Days Remaining</h1>
            <p style="color:#bfdbfe;margin:8px 0 0;font-size:14px;">You have ${userClaims.length} claim${userClaims.length > 1 ? 's' : ''} with filing deadlines in 3 days.</p>
          </div>
          <div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;">
            <p style="color:#374151;margin:0 0 20px;">Take action now to avoid missing these filing windows:</p>
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <thead>
                <tr style="background:#f9fafb;">
                  <th style="padding:10px 8px;text-align:left;font-weight:600;color:#374151;border-bottom:2px solid #e5e7eb;">Owner</th>
                  <th style="padding:10px 8px;text-align:left;font-weight:600;color:#374151;border-bottom:2px solid #e5e7eb;">County</th>
                  <th style="padding:10px 8px;text-align:left;font-weight:600;color:#374151;border-bottom:2px solid #e5e7eb;">Amount</th>
                  <th style="padding:10px 8px;text-align:left;font-weight:600;color:#374151;border-bottom:2px solid #e5e7eb;">Action</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
            <div style="margin-top:28px;padding:16px;background:#fef3c7;border-radius:8px;border:1px solid #fde68a;">
              <p style="margin:0;font-size:13px;color:#92400e;">
                <strong>⚠️ Don't miss it:</strong> Filing deadline is <strong>${targetStr}</strong>. Make sure your claim packet is complete and submitted on time.
              </p>
            </div>
            <div style="margin-top:24px;text-align:center;">
              <a href="${appBaseUrl}/workspace" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
                Open Workspace →
              </a>
            </div>
          </div>
          <div style="padding:16px 32px;background:#f9fafb;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px;">
            <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
              OneClick Surplus Funds · Automated deadline reminder · <a href="${appBaseUrl}/workspace" style="color:#6b7280;">Manage claims</a>
            </p>
          </div>
        </div>`;

      await base44.asServiceRole.integrations.Core.SendEmail({
        to: userEmail,
        subject: `⏰ Action Required: ${userClaims.length} filing deadline${userClaims.length > 1 ? 's' : ''} in 3 days`,
        body: html,
      });
      sent++;
    }

    return Response.json({ sent, claimsAlerted: dueIn3Days.length });
  } catch (error) {
    console.error('sendDeadlineReminders error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});