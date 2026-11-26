import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Public, signed-out preview of the surplus lead pool for the SEO pages
// (/surplus-funds/:state, /surplus-funds/:county, /top-surplus-leads-today).
//
// The SurplusLead entity's row-level rules hide the shared pool from anonymous
// readers, so these pages used to render 0 leads. This endpoint reads with the
// service role and returns ONLY a count plus masked rows: owner names are
// reduced to initials and amounts to a range. Full, unmasked records stay
// behind sign-in (and the paid plans) in the app itself.

const MASKED_ROW_LIMIT = { county: 12, state: 10, fresh: 20 };
const AVERAGE_SAMPLE_CAP = 500;

function maskOwner(name) {
  const clean = String(name || '').trim();
  if (!clean) return null;
  return clean
    .split(/\s+/)
    .slice(0, 4)
    .map((part) => (part.length > 0 ? `${part[0]}•••` : ''))
    .join(' ');
}

function maskAmount(amount) {
  const a = Number(amount);
  if (!Number.isFinite(a) || a <= 0) return null;
  if (a < 1000) return '< $1k';
  if (a < 5000) return '$1k–5k';
  if (a < 10000) return '$5k–10k';
  if (a < 15000) return '$10k–15k';
  if (a < 25000) return '$15k–25k';
  if (a < 50000) return '$25k–50k';
  if (a < 100000) return '$50k–100k';
  return '$100k+';
}

function cleanSlug(value) {
  const s = String(value || '').trim().toLowerCase();
  return /^[a-z0-9-]{2,80}$/.test(s) ? s : '';
}

function cleanState(value) {
  const s = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(s) ? s : '';
}

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const countySlug = cleanSlug(body.county_slug);
    const state = cleanState(body.state);
    const fresh = body.fresh === true;

    if (!countySlug && !state && !fresh) {
      return Response.json({ error: 'county_slug, state or fresh is required' }, { status: 400 });
    }

    const scope = countySlug ? 'county' : state ? 'state' : 'fresh';
    const query = countySlug ? { county_slug: countySlug } : state ? { state } : { is_fresh: true };
    const sort = fresh ? '-score' : '-created_date';
    const rowLimit = MASKED_ROW_LIMIT[scope];
    const svc = base44.asServiceRole.entities;

    const total = await svc.SurplusLead.count(query).catch(() => 0);

    if (!total) {
      return Response.json({ scope, total: 0, average_amount: null, last_updated: null, rows: [] });
    }

    // One bounded read serves both the preview rows and the average.
    const sampleLimit = Math.max(1, Math.min(total, AVERAGE_SAMPLE_CAP));
    const sample = await svc.SurplusLead.filter(query, sort, sampleLimit);
    const rows = Array.isArray(sample) ? sample : (sample?.items || []);

    const amounts = rows
      .map((l) => Number(l.surplus_amount ?? l.amount))
      .filter((n) => Number.isFinite(n) && n > 0);
    const average = amounts.length
      ? Math.round(amounts.reduce((sum, n) => sum + n, 0) / amounts.length)
      : null;

    const preview = rows.slice(0, rowLimit).map((l) => ({
      id: l.id,
      county_slug: l.county_slug || null,
      county_name: l.county_name || null,
      state: l.state || null,
      owner: maskOwner(l.owner_name),
      amount_range: maskAmount(l.surplus_amount ?? l.amount),
      sale_date: l.sale_date || null,
      status: l.status || null,
      score: Number.isFinite(Number(l.score)) ? Number(l.score) : null,
      probability: Number.isFinite(Number(l.probability)) ? Number(l.probability) : null,
    }));

    return Response.json({
      scope,
      total,
      average_amount: average,
      last_updated: rows[0]?.created_date || null,
      rows: preview,
    });
  } catch (error) {
    console.error('publicLeadPreview error:', error);
    return Response.json({ error: 'Could not load lead preview' }, { status: 500 });
  }
}