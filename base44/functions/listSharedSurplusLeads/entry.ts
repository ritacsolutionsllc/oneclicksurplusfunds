import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Returns the SHARED SurplusLead pool to an authenticated user. It reads with the
// service role (so the shared pool isn't hidden by row-level rules), which means
// the plan gate the entity's read rules apply must be enforced HERE too — a
// signed-up free account must only ever see the demo counties.
const DEMO_COUNTY_SLUGS = ['inyo-ca', 'alpine-ca', 'loving-tx'];
const PAID_PLAN = /^(starter_|pro_|agency_|lifetime_)/;

function hasFullPoolAccess(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return PAID_PLAN.test(String(user.plan || ''));
}

const SHARED_FIELDS = [
  'id', 'created_date', 'updated_date', 'created_by_id',
  'funds_list_id', 'county_id', 'county_slug', 'county_name', 'state',
  'owner_name', 'parcel_id', 'parcel_number', 'address', 'property_addr',
  'amount', 'surplus_amount', 'sale_date', 'deadline_date', 'claim_deadline',
  'source_type', 'surplus_type', 'owner_type', 'status', 'score',
  'probability', 'tag', 'confidence_score', 'extraction_method',
  'dedupe_hash', 'source_url', 'scraped_at', 'enriched', 'notes', 'source',
  'is_fresh', 'added_week', 'description'
];

// Intake health for the lead feed: last run, source coverage, and how much is new.
async function buildIntakeStatus(base44) {
  const svc = base44.asServiceRole;
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const [runs, monitors, thisWeek, newest] = await Promise.all([
    svc.entities.IngestionRun.list('-started_at', 5).catch(() => []),
    svc.entities.CountySourceMonitor.filter({ active: true, authority: 'official' }, '-created_date', 2000).catch(() => []),
    svc.entities.SurplusLead.filter({ created_date: { $gte: weekAgo } }, '-created_date', 1000).catch(() => []),
    svc.entities.SurplusLead.list('-created_date', 1).catch(() => []),
  ]);
  const last = runs.find((r) => r.status !== 'skipped') || runs[0] || null;
  return {
    last_run: last ? {
      status: last.status,
      started_at: last.started_at,
      leads_created: last.leads_created ?? 0,
      monitors_processed: last.monitors_processed ?? 0,
      errors: last.errors ?? 0,
      duration_ms: last.duration_ms ?? 0,
    } : null,
    recent_runs: runs.map((r) => ({ status: r.status, started_at: r.started_at, leads_created: r.leads_created ?? 0 })),
    active_sources: monitors.length,
    monitored_counties: new Set(monitors.map((m) => m.county_slug)).size,
    new_last_7d: thisWeek.length,
    last_lead_at: newest[0]?.created_date || null,
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    // Any authenticated user may browse the pool, scoped to their plan below.
    let user = null;
    try { user = await base44.auth.me(); } catch (_) {}
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { filters = {}, sort = '-created_date', limit = 50, cursor } = body;

    // Plan gate — mirrors the SurplusLead read rules: free accounts get the demo
    // counties only, paid plans and admins get the full pool.
    const fullPool = hasFullPoolAccess(user);

    // Build the query — only allow safe shared-pool filters.
    const query = {};
    if (filters.county_slug) query.county_slug = filters.county_slug;
    if (filters.state) query.state = filters.state;
    if (typeof filters.is_fresh === 'boolean') query.is_fresh = filters.is_fresh;
    if (typeof filters.min_amount === 'number') query.surplus_amount = { $gte: filters.min_amount };
    if (filters.tag) query.tag = filters.tag;
    if (filters.status) query.status = filters.status;

    if (!fullPool) {
      const requested = typeof filters.county_slug === 'string' ? filters.county_slug : '';
      query.county_slug = DEMO_COUNTY_SLUGS.includes(requested)
        ? requested
        : { $in: DEMO_COUNTY_SLUGS };
    }

    const limitN = Math.min(Math.max(1, Number(limit) || 50), fullPool ? 500 : 200);
    // Positional signature — this SDK build does not accept an options object here.
    const page = await base44.asServiceRole.entities.SurplusLead.filter(query, sort, limitN);

    // Normalize both shapes: this build returns a plain array, newer ones a page.
    const rows = Array.isArray(page) ? page : (page?.items || []);
    const next_cursor = Array.isArray(page) ? null : (page?.next_cursor ?? null);
    const has_more = Array.isArray(page) ? rows.length >= limitN : !!page?.has_more;

    // Strip to shared fields only.
    const items = rows.map((lead) => {
      const out = {};
      for (const f of SHARED_FIELDS) {
        if (lead[f] !== undefined) out[f] = lead[f];
      }
      return out;
    });

    // Intake health is an operator view; free accounts don't get it.
    const intake = body.include_status && fullPool ? await buildIntakeStatus(base44) : null;

    return Response.json({
      items,
      next_cursor,
      has_more,
      restricted: !fullPool,
      ...(intake ? { intake } : {}),
    });
  } catch (error) {
    console.error('listSharedSurplusLeads error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}