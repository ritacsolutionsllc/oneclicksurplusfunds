import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Verifies every link in published County Claim Guides (list, office, form, statute,
// sources, walkthrough step sources) and records the result on each guide.
// Admins may run it any time; the workflow scheduler (no user token) at most every 20h.
// 401/403/429 are treated as "blocked to bots" (not broken) — many legal-code sites do this.

const UA = 'Mozilla/5.0 (compatible; SurplusFundsLinkCheck/1.0; +https://surplusfunds.app)';
const TIMEOUT_MS = 20000;
const CONCURRENCY = 5;
const MIN_SCHEDULED_INTERVAL_MS = 20 * 3600 * 1000;
const BROKEN = (s) => s === 'ERR' || s === 404 || s === 410 || s >= 500;

async function check(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
    await res.body?.cancel().catch(() => {});
    return res.status;
  } catch (_) {
    return 'ERR';
  }
}

async function mapLimit(items, n, fn) {
  const out = new Map();
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const it = items[i++]; out.set(it, await fn(it)); }
  }));
  return out;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    let user = null;
    try { user = await base44.auth.me(); } catch (_) { /* scheduler */ }
    if (user && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const svc = base44.asServiceRole;
    const guides = await svc.entities.CountyGuide.filter({ is_published: true }, 'slug', 500);
    if (!user && guides.length) {
      const latest = Math.max(...guides.map((g) => Date.parse(g.last_link_check_at || 0) || 0));
      if (Date.now() - latest < MIN_SCHEDULED_INTERVAL_MS) return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });
    }

    const walkthroughs = await svc.entities.CountyWalkthrough.list('-version', 1000);
    const stepUrls = new Map();
    for (const w of walkthroughs) {
      if (stepUrls.has(w.county_slug)) continue; // newest version only
      stepUrls.set(w.county_slug, (w.steps || []).map((s) => s.source_url).filter(Boolean));
    }

    const perGuide = new Map();
    const all = new Set();
    for (const g of guides) {
      const urls = new Set([g.list_url, g.office_url, g.claim_form_url, g.statute_url, ...(g.sources || []).map((s) => s.url), ...(stepUrls.get(g.slug) || [])]
        .filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)));
      perGuide.set(g.id, [...urls]);
      urls.forEach((u) => all.add(u));
    }

    const status = await mapLimit([...all], CONCURRENCY, check);
    const now = new Date().toISOString();
    let brokenGuides = 0;
    let updateErrors = 0;
    for (const g of guides) {
      const broken = perGuide.get(g.id).filter((u) => BROKEN(status.get(u)));
      if (broken.length) brokenGuides++;
      try {
        await svc.entities.CountyGuide.update(g.id, {
          last_link_check_at: now,
          link_check_status: broken.length ? 'broken_links' : 'ok',
          broken_links: broken.map((u) => `${status.get(u)} ${u}`),
        });
      } catch (e) {
        updateErrors++;
        console.error(`checkCountyGuideLinks: update failed for ${g.slug}:`, e?.message || e);
      }
    }

    const blocked = [...all].filter((u) => [401, 403, 429].includes(status.get(u)));
    return Response.json({ ok: true, guides: guides.length, urls: all.size, broken_guides: brokenGuides, update_errors: updateErrors, blocked_to_bots: blocked.length });
  } catch (error) {
    console.error('checkCountyGuideLinks error:', error);
    return Response.json({ error: 'Link check failed' }, { status: 500 });
  }
});
