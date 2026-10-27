import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Paid-member gate for county walkthroughs. CountyWalkthrough is admin-only at the data
// layer, so this function is the only way members can read it. The plan is checked here,
// server-side, from the User record (plan/billing fields are admin/service-role-only).
const PAID_PREFIXES = ['starter_', 'pro_', 'agency_', 'lifetime_'];
const INACTIVE_STATUSES = new Set(['canceled', 'cancelled', 'deleted', 'unpaid', 'incomplete_expired']);

export function hasPaidAccess(user, now = Date.now()) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.manual_pro_access_until && Date.parse(user.manual_pro_access_until) > now) return true;
  const plan = String(user.plan || '');
  if (!PAID_PREFIXES.some((p) => plan.startsWith(p))) return false;
  return !INACTIVE_STATUSES.has(String(user.stripe_subscription_status || '').toLowerCase());
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const { slug } = await req.json().catch(() => ({}));
    if (typeof slug !== 'string' || !/^[a-z0-9-]{3,60}$/.test(slug)) {
      return Response.json({ error: 'Invalid county' }, { status: 400 });
    }

    let user = null;
    try { user = await base44.auth.me(); } catch (_) { /* signed out */ }
    if (!user) return Response.json({ error: 'Sign in to view walkthroughs', code: 'AUTH_REQUIRED' }, { status: 401 });
    if (!hasPaidAccess(user)) {
      return Response.json({ error: 'Walkthroughs are included with paid membership', code: 'PAYMENT_REQUIRED' }, { status: 402 });
    }

    const svc = base44.asServiceRole;
    const guide = (await svc.entities.CountyGuide.filter({ slug, is_published: true }, '-updated_date', 1))[0];
    if (!guide) return Response.json({ error: 'County guide not found' }, { status: 404 });
    const wt = (await svc.entities.CountyWalkthrough.filter({ county_slug: slug }, '-version', 1))[0];
    if (!wt) return Response.json({ error: 'Walkthrough not available yet' }, { status: 404 });

    return Response.json({
      county_slug: slug,
      title: wt.title || `${guide.county_name} County, ${guide.state} — claim walkthrough`,
      steps: (wt.steps || []).map((s) => ({ title: s.title, body: s.body, source_url: s.source_url || null })),
      pitfalls: wt.pitfalls || [],
      verified_at: wt.verified_at || guide.verified_at || null,
    });
  } catch (error) {
    console.error('getCountyWalkthrough error', error?.message);
    return Response.json({ error: 'Could not load walkthrough' }, { status: 500 });
  }
});
