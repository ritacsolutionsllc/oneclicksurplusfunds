import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Scheduled daily task: marks stale "fresh" leads as rotated out and
// resets the is_fresh flag so Top Leads Today always shows current data.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Expire leads older than 7 days that are still flagged as fresh
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const toExpire = await base44.asServiceRole.entities.SurplusLead.filter({
      is_fresh: true,
      created_date: { $lt: cutoff },
    });

    let expired = 0;
    for (const lead of toExpire) {
      await base44.asServiceRole.entities.SurplusLead.update(lead.id, { is_fresh: false });
      expired++;
    }

    // Log SeoMetrics reset for the top leads page
    const PAGE_SLUG = '/top-surplus-leads-today';
    const existing = await base44.asServiceRole.entities.SeoMetrics.filter({ slug: PAGE_SLUG });
    if (existing[0]) {
      await base44.asServiceRole.entities.SeoMetrics.update(existing[0].id, {
        last_viewed_at: new Date().toISOString(),
      });
    }

    console.log(`[refreshTopLeadsPage] Expired ${expired} stale fresh leads.`);
    return Response.json({ ok: true, expired });
  } catch (error) {
    console.error('[refreshTopLeadsPage] Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});