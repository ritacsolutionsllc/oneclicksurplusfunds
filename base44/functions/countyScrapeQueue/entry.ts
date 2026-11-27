import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { listAllRecords } from '../../shared/entityPaging.ts';

/**
 * Admin-only: builds the county scraping work queue.
 *
 * A county "needs scraping" when it has no usable, current, official source:
 *   no_source        — no source monitor at all
 *   unverified_only  — monitors exist but none is confirmed on a government site
 *   never_succeeded  — official monitor exists but has never produced leads
 *   stale            — last successful scrape is older than 7 days
 *
 * Every row carries a priority score so the biggest, easiest wins surface first.
 */

const REASON_WEIGHT: Record<string, number> = {
  never_succeeded: 60,
  no_source: 50,
  unverified_only: 45,
  stale: 35,
};

const REASON_LABEL: Record<string, string> = {
  no_source: 'No source configured',
  unverified_only: 'Source unverified',
  never_succeeded: 'Never scraped successfully',
  stale: 'Scrape is stale',
};

const NEXT_STEP: Record<string, string> = {
  no_source: 'Locate the official surplus list page',
  unverified_only: 'Confirm the list URL on a county/clerk site',
  never_succeeded: 'Fix parser or extraction profile',
  stale: 'Re-run the monitor',
};

function popWeight(pop: number) {
  if (pop >= 500000) return 25;
  if (pop >= 200000) return 15;
  if (pop >= 75000) return 8;
  return 0;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    // Service role: the source monitors are admin-read only, and we need the
    // complete picture rather than the caller's slice of it — so walk the cursor
    // rather than letting a single read stop at the 5,000-record cap.
    const svc = base44.asServiceRole.entities;
    const [counties, monitors] = await Promise.all([
      listAllRecords(svc.County, { sort: 'name' }),
      listAllRecords(svc.CountySourceMonitor, { sort: '-created_date' }),
    ]);

    const monitorsBySlug = new Map<string, any[]>();
    for (const m of monitors) {
      const key = m.county_slug || '';
      if (!monitorsBySlug.has(key)) monitorsBySlug.set(key, []);
      monitorsBySlug.get(key)!.push(m);
    }

    const now = Date.now();
    const rows: any[] = [];

    for (const c of counties) {
      const mine = monitorsBySlug.get(c.slug) || [];
      const official = mine.filter((m) => m.authority === 'official');

      let lastSuccess: number | null = null;
      let sourceUrl = c.list_url || null;
      for (const m of official) {
        if (m.last_success_at) {
          const t = new Date(m.last_success_at).getTime();
          if (!Number.isNaN(t) && (lastSuccess === null || t > lastSuccess)) lastSuccess = t;
        }
        if (!sourceUrl && m.monitor_url) sourceUrl = m.monitor_url;
      }
      if (!sourceUrl) {
        const anyUrl = mine.find((m) => m.monitor_url);
        if (anyUrl) sourceUrl = anyUrl.monitor_url;
      }

      const ageDays = lastSuccess ? Math.round((now - lastSuccess) / 86400000) : null;

      let reason: string | null = null;
      if (mine.length === 0) reason = 'no_source';
      else if (official.length === 0) reason = 'unverified_only';
      else if (lastSuccess === null) reason = 'never_succeeded';
      else if (ageDays !== null && ageDays > 7) reason = 'stale';
      if (!reason) continue;

      const population = c.population || 0;
      let score = REASON_WEIGHT[reason] + popWeight(population);
      if (sourceUrl) score += 20;
      if (c.priority_tier === 'starter county') score += 15;
      else if (c.priority_tier === 'core opportunity') score += 10;

      rows.push({
        slug: c.slug,
        name: c.name,
        state: c.state,
        population,
        reason,
        next_step: NEXT_STEP[reason],
        score,
        priority: score >= 85 ? 'P1' : score >= 65 ? 'P2' : 'P3',
        source_url: sourceUrl,
        website: c.county_website || null,
        has_form: !!c.claim_form_url,
        form_url: c.claim_form_url || null,
        has_address: !!c.mailing_address,
        last_success_at: lastSuccess ? new Date(lastSuccess).toISOString().slice(0, 10) : null,
        age_days: ageDays,
      });
    }

    rows.sort((a, b) => b.score - a.score || b.population - a.population || a.name.localeCompare(b.name));

    const byReason: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    const byState: Record<string, any> = {};
    for (const r of rows) {
      byReason[r.reason] = (byReason[r.reason] || 0) + 1;
      byPriority[r.priority] = (byPriority[r.priority] || 0) + 1;
      if (!byState[r.state]) byState[r.state] = { state: r.state, total: 0, p1: 0, no_source: 0 };
      byState[r.state].total += 1;
      if (r.priority === 'P1') byState[r.state].p1 += 1;
      if (r.reason === 'no_source') byState[r.state].no_source += 1;
    }

    const withUrl = rows.filter((r) => r.source_url).length;
    const withWebsite = rows.filter((r) => r.website).length;
    const withForm = rows.filter((r) => r.has_form).length;

    return Response.json({
      summary: {
        counties_total: counties.length,
        monitors_total: monitors.length,
        needs_scraping: rows.length,
        healthy: counties.length - rows.length,
        quick_wins: withUrl,
        crawlable_websites: withWebsite,
        forms_found: withForm,
        by_reason: byReason,
        by_priority: byPriority,
        by_state: Object.values(byState).sort((a: any, b: any) => b.total - a.total),
        generated_at: new Date().toISOString(),
      },
      rows,
    });
  } catch (error) {
    console.error('countyScrapeQueue failed', error);
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}