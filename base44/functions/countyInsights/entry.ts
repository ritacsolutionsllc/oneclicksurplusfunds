import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { consumeRateLimit, clientIp } from '../../shared/throttle.ts';

// Public county SEO page helper: the "Generate Claim Guide" and "AI: Generate
// specific FAQs" buttons. These used to call InvokeLLM straight from the browser
// on a signed-out page, which let anyone drive paid model calls with no limit.
// Now they are two fixed, server-built operations (never a free-form prompt
// proxy) behind a per-IP and a global throttle.

const SLUG_RE = /^[a-z0-9-]{2,80}$/;
const STATE_RE = /^[A-Z]{2}$/;
const PER_IP_PER_HOUR = 8;
const GLOBAL_PER_HOUR = 120;

function countyLabelFromSlug(slug) {
  return slug
    .replace(/-[a-z]{2}$/, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\s+County$/i, '')
    .slice(0, 80);
}

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const kind = body.kind === 'faqs' ? 'faqs' : body.kind === 'playbook' ? 'playbook' : '';
    if (!kind) return Response.json({ error: 'kind must be "faqs" or "playbook"' }, { status: 400 });

    const slug = String(body.slug || '').trim().toLowerCase();
    if (!SLUG_RE.test(slug)) return Response.json({ error: 'Invalid county' }, { status: 400 });

    const state = String(body.state || '').trim().toUpperCase();
    if (!STATE_RE.test(state)) return Response.json({ error: 'Invalid state' }, { status: 400 });

    const ip = clientIp(req);
    if (ip && !(await consumeRateLimit(base44, `countyinsights:ip:${ip}`, PER_IP_PER_HOUR, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }
    if (!(await consumeRateLimit(base44, 'countyinsights:all', GLOBAL_PER_HOUR, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    // Prefer the official county record's name; fall back to the slug itself.
    let countyName = countyLabelFromSlug(slug);
    try {
      const rows = await base44.asServiceRole.entities.County.filter({ slug });
      const county = (Array.isArray(rows) ? rows[0] : (rows?.items || [])[0]) || null;
      if (county?.name) countyName = String(county.name).replace(/\s+County$/i, '').slice(0, 80);
    } catch (_) { /* name is cosmetic — the slug fallback is fine */ }

    if (kind === 'faqs') {
      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `Generate 6 specific, helpful FAQ questions and answers about claiming surplus funds or excess proceeds in ${countyName} County, ${state}. Cover: what qualifies, who can claim, deadlines, required documents, difficulty, and tips. Return as JSON array: [{q: "...", a: "..."}]`,
        response_json_schema: {
          type: 'object',
          properties: {
            faqs: {
              type: 'array',
              items: { type: 'object', properties: { q: { type: 'string' }, a: { type: 'string' } } },
            },
          },
        },
      });
      return Response.json({ county: countyName, state, faqs: result?.faqs || [] });
    }

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Explain exactly how to claim surplus funds or excess proceeds in ${countyName} County, ${state}. Return structured steps a professional claim filer would follow, required documents, estimated timeline, and difficulty level. Be specific and practical.`,
    });
    return Response.json({
      county: countyName,
      state,
      playbook: typeof result === 'string' ? result : result?.text || '',
    });
  } catch (error) {
    console.error('countyInsights error:', error);
    return Response.json({ error: 'Could not generate content right now' }, { status: 500 });
  }
}