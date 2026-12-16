import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// SupportTicket automation (create + update).
//  create → email support@oneclickit.online once (notified_at guard), stamp user_email/team_id.
//  update with a new admin_reply → email the ticket owner once per reply (reply_notified_at guard).
// The ticket is re-read with the service role, so a forged call can only re-trigger
// notifications that the guards already suppress.

const SUPPORT = 'support@oneclickit.online';
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const payload = await req.json().catch(() => ({}));
    const id = String(payload?.event?.entity_id || payload?.data?.id || '');
    if (!/^[a-f0-9]{24}$/i.test(id)) return Response.json({ skipped: 'no ticket id' });
    const svc = base44.asServiceRole.entities;
    const t = await svc.SupportTicket.get(id).catch(() => null);
    if (!t) return Response.json({ skipped: 'ticket not found' });
    const mail = base44.asServiceRole.integrations.Core;

    if (!t.notified_at) {
      const owner = t.created_by_id ? await svc.User.get(t.created_by_id).catch(() => null) : null;
      const email = owner?.email || t.created_by || '';
      await svc.SupportTicket.update(t.id, {
        notified_at: new Date().toISOString(),
        user_email: email,
        team_id: owner?.team_id || email,
      });
      await mail.SendEmail({
        to: SUPPORT,
        from_name: 'OneClick SurplusFunds',
        subject: `[Ticket ${t.priority === 'urgent' ? 'URGENT' : t.priority || 'normal'}] ${String(t.subject).slice(0, 120)}`,
        body: `<p><b>From:</b> ${esc(email)} (plan: ${esc(owner?.plan || 'unknown')})<br><b>Category:</b> ${esc(t.category)}<br><b>Page:</b> ${esc(t.page_url)}</p><p>${esc(t.body).replace(/\n/g, '<br>')}</p><p><a href="https://surplusclickit.com/support?ticket=${t.id}">Reply in the app</a></p>`,
      });
      return Response.json({ ok: true, notified: 'support' });
    }

    if (t.admin_reply && t.replied_at && (!t.reply_notified_at || t.reply_notified_at < t.replied_at)) {
      await svc.SupportTicket.update(t.id, { reply_notified_at: new Date().toISOString() });
      if (t.user_email) {
        await mail.SendEmail({
          to: t.user_email,
          from_name: 'OneClick SurplusFunds Support',
          subject: `Re: ${String(t.subject).slice(0, 120)}`,
          body: `<p>${esc(t.admin_reply).replace(/\n/g, '<br>')}</p><p>Status: ${esc(String(t.status).replace(/_/g, ' '))}</p><p><a href="https://surplusclickit.com/support">View your tickets</a> · Reply-to: ${SUPPORT}</p>`,
        });
      }
      return Response.json({ ok: true, notified: 'user' });
    }
    return Response.json({ skipped: 'nothing to notify' });
  } catch (error) {
    console.error('notifySupportTicket error:', error);
    return Response.json({ error: 'Notification failed' }, { status: 500 });
  }
});
