import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Thresholds (days) for how long a claim can sit in each status before it's "stale"
const STALE_DAYS = {
  open: 7,
  in_progress: 14,
  submitted: 30,
};

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  submitted: 'Submitted',
  paid: 'Paid',
  closed: 'Closed',
  rejected: 'Rejected',
};

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const daysBetween = (a, b) => Math.floor((a.getTime() - b.getTime()) / 86400000);

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 1. Tasks due today or overdue (and not completed)
    const allTasks = await base44.entities.Task.list('-due_date', 500);
    const dueTasks = allTasks.filter((t) => {
      if (!t.due_date || t.completed_at) return false;
      const due = new Date(t.due_date);
      return due <= today;
    });

    // 2. Claims stuck in the same status too long
    const allClaims = await base44.entities.Claim.list('-updated_date', 500);
    const staleClaims = allClaims.filter((c) => {
      const threshold = STALE_DAYS[c.status];
      if (!threshold) return false;
      const last = new Date(c.updated_date || c.created_date);
      return daysBetween(today, last) >= threshold;
    });

    if (dueTasks.length === 0 && staleClaims.length === 0) {
      return Response.json({ sent: false, reason: 'nothing to report', dueTasks: 0, staleClaims: 0 });
    }

    // Build email
    const taskRows = dueTasks.map((t) => {
      const due = new Date(t.due_date);
      const overdue = daysBetween(today, due);
      const status = overdue === 0 ? 'Due today' : `${overdue}d overdue`;
      return `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(t.title)}</td><td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(t.priority || 'medium')}</td><td style="padding:8px;border-bottom:1px solid #eee;color:${overdue > 0 ? '#b91c1c' : '#92400e'};">${status}</td></tr>`;
    }).join('');

    const claimRows = staleClaims.map((c) => {
      const last = new Date(c.updated_date || c.created_date);
      const days = daysBetween(today, last);
      return `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(c.owner_name)} — ${escapeHtml(c.county_name)}, ${escapeHtml(c.state || '')}</td><td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(STATUS_LABELS[c.status] || c.status)}</td><td style="padding:8px;border-bottom:1px solid #eee;color:#b91c1c;">${days}d</td></tr>`;
    }).join('');

    const html = `
      <div style="font-family:-apple-system,sans-serif;max-width:640px;margin:0 auto;color:#111;">
        <h2 style="font-weight:600;">Workspace daily digest</h2>
        <p style="color:#555;">${dueTasks.length} task(s) need attention, ${staleClaims.length} claim(s) are stale.</p>

        ${dueTasks.length ? `
          <h3 style="margin-top:24px;">Tasks due or overdue</h3>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <thead><tr style="background:#f9fafb;text-align:left;"><th style="padding:8px;">Task</th><th style="padding:8px;">Priority</th><th style="padding:8px;">Status</th></tr></thead>
            <tbody>${taskRows}</tbody>
          </table>` : ''}

        ${staleClaims.length ? `
          <h3 style="margin-top:24px;">Claims stuck in status</h3>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <thead><tr style="background:#f9fafb;text-align:left;"><th style="padding:8px;">Claim</th><th style="padding:8px;">Status</th><th style="padding:8px;">Time in status</th></tr></thead>
            <tbody>${claimRows}</tbody>
          </table>` : ''}

        <p style="color:#888;font-size:12px;margin-top:24px;">Thresholds: Open ${STALE_DAYS.open}d · In Progress ${STALE_DAYS.in_progress}d · Submitted ${STALE_DAYS.submitted}d.</p>
      </div>`;

    await base44.integrations.Core.SendEmail({
      to: user.email,
      subject: `Workspace digest: ${dueTasks.length} due, ${staleClaims.length} stale`,
      body: html,
    });

    return Response.json({ sent: true, to: user.email, dueTasks: dueTasks.length, staleClaims: staleClaims.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});