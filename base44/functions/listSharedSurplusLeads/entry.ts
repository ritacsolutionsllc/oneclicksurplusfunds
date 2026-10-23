import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Returns the SHARED SurplusLead pool to any authenticated user, using the
// service role so the user-scoped RLS on SurplusLead (which gates by plan)
// doesn't hide the shared pool. Only the shared lead fields are returned —
// no PII beyond what's already public-record on the lead itself.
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

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    // Any authenticated user may browse the shared pool.
    let user = null;
    try { user = await base44.auth.me(); } catch (_) {}
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { filters = {}, sort = '-created_date', limit = 50, cursor } = body;

    // Build the query — only allow safe shared-pool filters.
    const query = {};
    if (filters.county_slug) query.county_slug = filters.county_slug;
    if (filters.state) query.state = filters.state;
    if (typeof filters.is_fresh === 'boolean') query.is_fresh = filters.is_fresh;
    if (typeof filters.min_amount === 'number') query.surplus_amount = { $gte: filters.min_amount };
    if (filters.tag) query.tag = filters.tag;
    if (filters.status) query.status = filters.status;

    const page = await base44.asServiceRole.entities.SurplusLead.filter(query, { sort, limit: Math.min(limit, 200), ...(cursor ? { cursor } : {}) });

    // Strip to shared fields only.
    const items = (page.items || []).map((lead) => {
      const out = {};
      for (const f of SHARED_FIELDS) {
        if (lead[f] !== undefined) out[f] = lead[f];
      }
      return out;
    });

    return Response.json({ items, next_cursor: page.next_cursor, has_more: page.has_more });
  } catch (error) {
    console.error('listSharedSurplusLeads error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}