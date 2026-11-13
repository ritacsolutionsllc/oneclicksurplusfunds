import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Public: records a page view or signup click for an SEO landing page.
// SeoMetrics is admin-only, so anonymous visitors can't write it directly; this function
// increments the counter with the service role after validating the input.
const SLUG_RE = /^\/[a-z0-9][a-z0-9\-/]{0,119}$/;
const FIELDS = { view: 'views', conversion: 'conversions', click: 'clicks' };

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'POST required' }, { status: 405 });
    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug || '').toLowerCase();
    const field = FIELDS[String(body.event || 'view')];
    if (!SLUG_RE.test(slug) || !field) return Response.json({ error: 'Invalid input' }, { status: 400 });

    const svc = createClientFromRequest(req).asServiceRole.entities.SeoMetrics;
    const existing = (await svc.filter({ slug }, '-updated_date', 1))[0];
    const now = new Date().toISOString();
    if (existing) {
      await svc.update(existing.id, { [field]: (existing[field] || 0) + 1, ...(field === 'views' ? { last_viewed_at: now } : {}) });
    } else if (field === 'views') {
      await svc.create({ slug, views: 1, last_viewed_at: now });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error('trackSeoEvent error:', error);
    return Response.json({ error: 'Could not record event' }, { status: 500 });
  }
});
