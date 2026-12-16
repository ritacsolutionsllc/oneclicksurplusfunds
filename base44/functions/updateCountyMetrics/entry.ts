import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

function scoreCounty(c) {
  return (
    (c.new_leads_7d || 0) * 5 +
    (c.avg_amount || 0) * 0.002 +
    (c.success_rate || 0) * 20 +
    (c.parse_rate || 0) * 10
  );
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });


    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();

    // Fetch all fresh leads from last 7 days
    const allLeads = await base44.asServiceRole.entities.SurplusLead.filter({ is_fresh: true });
    const recentLeads = allLeads.filter((l) => l.scraped_at && l.scraped_at >= sevenDaysAgo);

    // Group by county
    const grouped = {};
    for (const l of recentLeads) {
      const slug = l.county_slug || 'unknown';
      if (!grouped[slug]) {
        grouped[slug] = { count: 0, total: 0, county_name: l.county_name || slug, state: l.state || '' };
      }
      grouped[slug].count++;
      grouped[slug].total += l.surplus_amount || 0;
    }

    // Fetch existing monitor health for success_rate
    const monitors = await base44.asServiceRole.entities.CountySourceMonitor.filter({ active: true });
    const monitorBySlug = {};
    for (const m of monitors) {
      if (!m.county_slug) continue;
      const total = (m.success_count || 0) + (m.fail_count || 0);
      monitorBySlug[m.county_slug] = total > 0 ? (m.success_count || 0) / total : 0;
    }

    const now = new Date().toISOString();
    let updated = 0;

    for (const slug in grouped) {
      const g = grouped[slug];
      const avg_amount = g.count > 0 ? g.total / g.count : 0;
      const success_rate = monitorBySlug[slug] || 0;

      const metrics = {
        county_slug: slug,
        county_name: g.county_name,
        state: g.state,
        new_leads_7d: g.count,
        total_volume_7d: g.total,
        avg_amount,
        success_rate,
        parse_rate: success_rate, // approximate
        last_updated: now,
      };
      metrics.rank_score = scoreCounty(metrics);

      // Check if exists
      const existing = await base44.asServiceRole.entities.CountyMetrics.filter({ county_slug: slug });
      if (existing.length > 0) {
        await base44.asServiceRole.entities.CountyMetrics.update(existing[0].id, metrics);
      } else {
        await base44.asServiceRole.entities.CountyMetrics.create(metrics);
      }
      updated++;
    }

    console.log(`CountyMetrics updated for ${updated} counties`);
    return Response.json({ success: true, counties_updated: updated });

  } catch (error) {
    console.error('updateCountyMetrics error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});