import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { schedulerGate } from '../../shared/throttle.ts';

function buildEmail(leads) {
  const rows = leads.map((l) => `
    <div style="margin-bottom:16px;padding:12px;border:1px solid #e5e7eb;border-radius:8px;">
      <div style="font-size:20px;font-weight:700;color:#111;">$${(l.surplus_amount || 0).toLocaleString()}</div>
      <div style="font-size:13px;color:#6b7280;margin-top:2px;">📍 ${l.county_name || l.county_slug} · Score: ${l.score || 0}</div>
      ${l.owner_name ? `<div style="font-size:13px;color:#374151;margin-top:4px;">${l.owner_name}</div>` : ''}
      <div style="margin-top:8px;">
        <a href="https://surplusclickit.com/leads" style="font-size:12px;color:#3b82f6;text-decoration:none;">View Lead →</a>
      </div>
    </div>
  `).join('');

  return `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="font-size:22px;font-weight:700;margin-bottom:4px;">🔥 Top Leads Today</h2>
      <p style="color:#6b7280;font-size:14px;margin-bottom:20px;">Your highest-scored fresh surplus leads — act fast.</p>
      ${rows}
      <p style="font-size:12px;color:#9ca3af;margin-top:24px;">
        You're receiving this because you have an active OneClickSurplusFunds account.<br/>
        <a href="https://surplusclickit.com/dashboard" style="color:#3b82f6;">Open Dashboard</a>
      </p>
    </div>
  `;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Admin only for manual runs. Anonymous callers are the workflow scheduler:
    // gated to the job's daily schedule so nobody can POST this endpoint in a loop
    // and mail-bomb every paying customer.
    const user = await base44.auth.me().catch(() => null);
    if (user && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    if (!user && !(await schedulerGate(base44, 'sendTopLeadsDigest', 20 * 3600 * 1000))) {
      return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });
    }

    const ENABLE_DIGEST = true;
    if (!ENABLE_DIGEST) {
      return Response.json({ disabled: true, message: 'Digest kill switch active' });
    }

    // Numeric quality gates run in the read. The amount fallback (surplus_amount || amount)
    // and the owner check can't be expressed as a query, so they stay here.
    const leads = await base44.asServiceRole.entities.SurplusLead.filter({
      is_fresh: true,
      score: { $gt: 70 },
      confidence_score: { $gt: 0.6 },
      probability: { $gt: 50 },
    });

    const best = leads
      .filter((l) =>
        (l.surplus_amount || l.amount || 0) > 5000 &&
        l.owner_name
      )
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, 10);

    if (best.length < 3) {
      console.warn(`Digest skipped — only ${best.length} quality leads (need 3+)`);
      return Response.json({ success: true, sent: 0, message: `Too few quality leads (${best.length})` });
    }

    const html = buildEmail(best);

    // Send to all paid users
    const users = await base44.asServiceRole.entities.User.list();
    const paidPlans = ['starter_monthly', 'starter_annual', 'pro_monthly', 'pro_annual', 'agency_monthly', 'agency_annual', 'agency_plus_monthly', 'agency_plus_annual', 'lifetime_pro', 'lifetime_agency'];

    let sent = 0;
    for (const u of users) {
      if (!u.email) continue;
      if (u.plan && !paidPlans.includes(u.plan) && u.role !== 'admin') continue;

      await base44.asServiceRole.integrations.Core.SendEmail({
        to: u.email,
        subject: '🔥 Top Leads Today — OneClickSurplusFunds',
        body: html,
      });
      sent++;
    }

    console.log(`Top leads digest sent to ${sent} users with ${best.length} leads`);
    return Response.json({ success: true, sent, leads_included: best.length });

  } catch (error) {
    console.error('sendTopLeadsDigest error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});