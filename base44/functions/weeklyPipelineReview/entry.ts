import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Weekly pipeline review email to app admins (Mondays via workflow).
// Read-only aggregation across Claims, Agreements, add-on orders, tickets and users.
// Admin or scheduler only. Pass { dry_run: true } to get the report without sending.

const OPEN = ['open', 'in_progress', 'submitted'];
const DAY = 86400000;
const usd = (n: number) => '$' + Math.round(n || 0).toLocaleString('en-US');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

// Anonymous callers are treated as the workflow scheduler: throttled via SystemSetting
// so a public caller cannot run this job more often than its schedule.
async function schedulerGate(base44: any, key: string, minMs: number): Promise<boolean> {
  const svc = base44.asServiceRole.entities.SystemSetting;
  const k = `job_last_run:${key}`;
  const row = (await svc.filter({ key: k }, '-updated_date', 1))[0];
  const last = Date.parse(row?.value || '') || 0;
  if (Date.now() - last < minMs) return false;
  const now = new Date().toISOString();
  if (row) await svc.update(row.id, { value: now });
  else await svc.create({ key: k, category: 'jobs', label: `Last run: ${key}`, value_type: 'string', value: now, enabled: true });
  return true;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let me: any = null;
    try { me = await base44.auth.me(); } catch (_) { /* scheduler */ }
    if (me && me.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    if (!me && !(await schedulerGate(base44, 'weeklyPipelineReview', 144 * 3600 * 1000))) return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });
    const body = await req.json().catch(() => ({}));
    const svc = base44.asServiceRole.entities;
    const now = Date.now();
    const weekAgo = new Date(now - 7 * DAY).toISOString();

    const [claims, agreements, users, tickets, orders] = await Promise.all([
      svc.Claim.list('-updated_date', 5000),
      svc.Agreement.filter({ status: 'sent' }, '-sent_at', 1000),
      svc.User.list('-created_date', 5000),
      svc.SupportTicket.filter({ status: 'open' }, '-created_date', 200).catch(() => []),
      svc.AddOnOrder.filter({ status: 'paid' }, '-created_date', 200).catch(() => []),
    ]);

    const open = claims.filter((c: any) => OPEN.includes(c.status));
    const byStage: Record<string, { n: number; amt: number }> = {};
    for (const c of open) {
      const k = c.claim_stage || c.status || 'unknown';
      byStage[k] = byStage[k] || { n: 0, amt: 0 };
      byStage[k].n++; byStage[k].amt += Number(c.amount || 0);
    }
    const newClaims = claims.filter((c: any) => c.created_date >= weekAgo).length;
    const paidThisWeek = claims.filter((c: any) => c.status === 'paid' && (c.paid_date || c.updated_date) >= weekAgo);
    const stalled = open.filter((c: any) => now - new Date(c.updated_date).getTime() > 14 * DAY);
    const deadlines = open
      .filter((c: any) => c.deadline_date && new Date(c.deadline_date).getTime() - now < 30 * DAY && new Date(c.deadline_date).getTime() > now)
      .sort((a: any, b: any) => String(a.deadline_date).localeCompare(String(b.deadline_date)));
    const unsigned = agreements.filter((a: any) => a.sent_at && now - new Date(a.sent_at).getTime() > 3 * DAY);
    const newUsers = users.filter((u: any) => u.created_date >= weekAgo);
    const paidUsers = users.filter((u: any) => /^(starter_|pro_|agency_|lifetime_)/.test(String(u.plan || '')));

    const report = {
      week_ending: new Date().toISOString().slice(0, 10),
      open_claims: open.length,
      open_value: open.reduce((s: number, c: any) => s + Number(c.amount || 0), 0),
      new_claims: newClaims,
      paid_this_week: paidThisWeek.length,
      received_this_week: paidThisWeek.reduce((s: number, c: any) => s + Number(c.amount_received || c.approved_amount || 0), 0),
      stalled_14d: stalled.length,
      deadlines_30d: deadlines.length,
      unsigned_agreements_3d: unsigned.length,
      new_users: newUsers.length,
      paid_users: paidUsers.length,
      open_tickets: tickets.length,
      unfulfilled_addons: orders.length,
      by_stage: byStage,
    };
    if (body.dry_run && me) return Response.json({ report, sent: 0 });

    const stageRows = Object.entries(byStage).sort((a, b) => b[1].n - a[1].n)
      .map(([k, v]) => `<tr><td>${esc(k.replace(/_/g, ' '))}</td><td align="right">${v.n}</td><td align="right">${usd(v.amt)}</td></tr>`).join('');
    const dlRows = deadlines.slice(0, 10)
      .map((c: any) => `<li>${esc(c.deadline_date?.slice(0, 10))} — ${esc(c.owner_name)} (${esc(c.county_name)}, ${esc(c.state)}) ${usd(c.amount)}</li>`).join('');
    const html = `
      <h2>Weekly pipeline review — ${report.week_ending}</h2>
      <p><b>${report.open_claims}</b> open claims worth <b>${usd(report.open_value)}</b> · ${report.new_claims} new this week · ${report.paid_this_week} paid (${usd(report.received_this_week)} received)</p>
      <ul>
        <li>${report.stalled_14d} claims with no update in 14+ days</li>
        <li>${report.deadlines_30d} claim deadlines in the next 30 days</li>
        <li>${report.unsigned_agreements_3d} agreements sent 3+ days ago and still unsigned</li>
        <li>${report.new_users} new users · ${report.paid_users} on paid plans</li>
        <li>${report.open_tickets} open support tickets · ${report.unfulfilled_addons} add-on orders waiting for fulfilment</li>
      </ul>
      <h3>Open claims by stage</h3>
      <table cellpadding="4" style="border-collapse:collapse"><tr><th align="left">Stage</th><th>Claims</th><th>Value</th></tr>${stageRows || '<tr><td colspan="3">None</td></tr>'}</table>
      ${dlRows ? `<h3>Next deadlines</h3><ul>${dlRows}</ul>` : ''}
      <p><a href="https://surplusclickit.com/admin">Open admin</a></p>`;

    const admins = users.filter((u: any) => u.role === 'admin' && u.email);
    let sent = 0;
    for (const a of admins) {
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: a.email, from_name: 'OneClick SurplusFunds', subject: `Weekly pipeline review — ${report.open_claims} open claims, ${usd(report.open_value)}`, body: html,
        });
        sent++;
      } catch (e) {
        console.error(`pipeline review email to admin ${a.id} failed:`, e);
      }
    }
    return Response.json(me ? { report, sent } : { ok: true, sent });
  } catch (error) {
    console.error('weeklyPipelineReview error:', error);
    return Response.json({ error: 'Pipeline review failed' }, { status: 500 });
  }
});
