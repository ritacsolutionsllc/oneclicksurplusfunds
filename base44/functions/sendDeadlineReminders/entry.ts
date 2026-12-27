import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { schedulerGate } from '../../shared/throttle.ts';

// Three-tier claim deadline alerts. Safe to run hourly:
//   urgent — deadline today or ≤2 days out: high-priority filing task + email
//   final  — deadline exactly 3 days out: the dedicated "3 days left" alert
//   filing — deadline 4–14 days out: first heads-up
// Each (claim, tier, deadline) creates at most one task and one email, keyed by Task.auto_key,
// so repeated runs never duplicate and a claim escalates filing → final → urgent.
// Scheduler (no user token) or admins only.

const URGENT_DAYS = 2;   // today through 2 days out
const FINAL_DAYS = 3;    // the dedicated 3-day warning
const FILING_DAYS = 14;  // first heads-up
const CLOSED_STAGES = new Set(['approved', 'denied', 'payment_pending', 'paid', 'closed', 'expired']);
const CLOSED_STATUSES = new Set(['paid', 'closed', 'rejected']);
// Published origin is read from the server-set X-Base44-App-Url header on every run;
// this is only the last-resort fallback for a scheduler call with no header.
const FALLBACK_APP_URL = 'https://surplusclickit.com';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (Number(n) > 0 ? `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '—');

function daysUntil(dateStr, now) {
  const d = String(dateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((Date.parse(`${d}T00:00:00Z`) - today) / 86400000);
}

function tierFor(days) {
  if (days === null || days < 0) return null;
  if (days <= URGENT_DAYS) return 'urgent';
  if (days === FINAL_DAYS) return 'final';
  if (days <= FILING_DAYS) return 'filing';
  return null;
}

function emailHtml(items, appUrl) {
  const rows = items.map(({ claim, days, tier }) => `
    <tr>
      <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${esc(claim.owner_name) || '—'}</td>
      <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${esc(claim.county_name) || '—'}${claim.state ? `, ${esc(claim.state)}` : ''}</td>
      <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${money(claim.amount)}</td>
      <td style="padding:8px;border-bottom:1px solid #e5e7eb;${tier === 'urgent' ? 'color:#b91c1c;font-weight:600;' : tier === 'final' ? 'color:#b45309;font-weight:600;' : ''}">${esc(String(claim.deadline_date).slice(0, 10))} (${days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'}`})</td>
      <td style="padding:8px;border-bottom:1px solid #e5e7eb;"><a href="${appUrl}/workspace/${encodeURIComponent(claim.id)}" style="color:#2563eb;">Open claim</a></td>
    </tr>`).join('');
  return `
    <div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:680px;margin:0 auto;color:#111827;">
      <h2 style="margin:0 0 8px;">Claim filing deadlines coming up</h2>
      <p style="margin:0 0 16px;color:#374151;">A filing task was added to your workspace for each claim below.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead><tr style="background:#f9fafb;text-align:left;">
          <th style="padding:8px;">Owner</th><th style="padding:8px;">County</th><th style="padding:8px;">Amount</th><th style="padding:8px;">Deadline</th><th style="padding:8px;"></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="margin:20px 0 0;font-size:12px;color:#6b7280;">OneClickSurplusFunds · automated deadline alert · <a href="${appUrl}/workspace" style="color:#6b7280;">Manage claims</a></p>
    </div>`;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let caller = null;
    try { caller = await base44.auth.me(); } catch (_) { /* scheduler: no user token */ }
    if (caller && caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    // Anonymous callers are the hourly workflow scheduler: throttle to slightly under
    // the schedule so a public caller cannot drive the sweep off-schedule.
    if (!caller && !(await schedulerGate(base44, 'sendDeadlineReminders', 55 * 60 * 1000))) {
      return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });
    }

    const svc = base44.asServiceRole;
    const now = new Date();
    // Links in the email must point at the running app, not a guessed host.
    const appUrl = (req.headers.get('X-Base44-App-Url') || FALLBACK_APP_URL).replace(/\/+$/, '');
    const claims = await svc.entities.Claim.list('deadline_date', 2000);
    const due = [];
    for (const c of claims) {
      if (!c.deadline_date || CLOSED_STAGES.has(c.claim_stage) || CLOSED_STATUSES.has(c.status)) continue;
      const days = daysUntil(c.deadline_date, now);
      const tier = tierFor(days);
      if (tier) due.push({ claim: c, days, tier, key: `deadline:${c.id}:${tier}:${String(c.deadline_date).slice(0, 10)}` });
    }
    if (!due.length) return Response.json({ ok: true, due: 0, tasks_created: 0, emails_sent: 0 });

    const userCache = new Map();
    const loadUser = async (id) => {
      if (!id) return null;
      if (!userCache.has(id)) {
        let u = null;
        try { u = (await svc.entities.User.filter({ id }))[0] || null; } catch (e) { console.warn(`user ${id} lookup failed: ${e?.message || e}`); }
        userCache.set(id, u);
      }
      return userCache.get(id);
    };

    let created = 0, errors = 0;
    const newByUser = new Map();
    for (const item of due) {
      const { claim, days, tier, key } = item;
      try {
        const existing = await svc.entities.Task.filter({ auto_key: key }, '-created_date', 1);
        if (existing.length) continue;
        const owner = await loadUser(claim.created_by_id);
        await svc.entities.Task.create({
          team_id: owner?.team_id || owner?.email || claim.team_id || claim.created_by_id || 'system',
          claim_id: claim.id,
          type: 'filing',
          title: tier === 'urgent'
            ? `URGENT: file ${claim.owner_name || 'claim'} — deadline ${days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`}`
            : tier === 'final'
              ? `3 days left: file ${claim.owner_name || 'claim'} — due ${String(claim.deadline_date).slice(0, 10)}`
              : `File ${claim.owner_name || 'claim'} before ${String(claim.deadline_date).slice(0, 10)}`,
          due_date: String(claim.deadline_date).slice(0, 10),
          priority: tier === 'urgent' || tier === 'final' ? 'high' : 'medium',
          description: `${claim.county_name || ''}${claim.state ? `, ${claim.state}` : ''} — ${money(claim.amount)}. Auto-created from the claim deadline.`.slice(0, 1000),
          source: 'system',
          auto_key: key,
        });
        created++;
        if (owner?.email) {
          if (!newByUser.has(owner.email)) newByUser.set(owner.email, []);
          newByUser.get(owner.email).push(item);
        }
      } catch (e) {
        errors++;
        console.error(`deadline task for claim ${claim.id} failed: ${e?.message || e}`);
      }
    }

    let emailed = 0;
    for (const [to, items] of newByUser) {
      const urgent = items.filter((i) => i.tier === 'urgent').length;
      const final = items.filter((i) => i.tier === 'final').length;
      try {
        await svc.integrations.Core.SendEmail({
          to,
          subject: urgent
            ? `Action required: ${urgent} claim deadline${urgent === 1 ? '' : 's'} within 48 hours`
            : final
              ? `3 days left: ${final} claim deadline${final === 1 ? '' : 's'} on ${String(items.find((i) => i.tier === 'final').claim.deadline_date).slice(0, 10)}`
              : `${items.length} claim deadline${items.length === 1 ? '' : 's'} in the next 2 weeks`,
          body: emailHtml(items.sort((a, b) => a.days - b.days), appUrl),
        });
        emailed++;
      } catch (e) {
        errors++;
        console.error(`deadline email to user failed: ${e?.message || e}`);
      }
    }

    return Response.json({ ok: true, due: due.length, tasks_created: created, emails_sent: emailed, errors });
  } catch (error) {
    console.error('sendDeadlineReminders error:', error);
    return Response.json({ error: 'Deadline reminder run failed' }, { status: 500 });
  }
});