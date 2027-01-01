import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { consumeRateLimit } from '../../shared/throttle.ts';

// Narrow, app-specific AI helper for the lead workspace.
//
// The lead workspace used to call Core.InvokeLLM straight from the browser, which
// let any client shape an arbitrary prompt on the app's credits. This endpoint only
// supports two fixed operations, reads the lead itself (user-scoped, so the
// SurplusLead read rules — plan gating and tenant scope — apply), and builds the
// prompt on the server from that record. Caller-supplied text never reaches the
// model as instructions.

const OPS = new Set(['next_best_action', 'draft_messages']);

const MESSAGE_SCHEMA = {
  type: 'object',
  properties: {
    sms: { type: 'string' },
    email_subject: { type: 'string' },
    email_body: { type: 'string' },
    voicemail_script: { type: 'string' },
  },
};

function leadFacts(lead: any) {
  const amount = Number(lead.surplus_amount ?? lead.amount ?? 0) || 0;
  return {
    owner: String(lead.owner_name || 'the owner').slice(0, 120),
    county: String(lead.county_name || lead.county_slug || 'Unknown').slice(0, 120),
    state: String(lead.state || '').slice(0, 40),
    amount,
    saleDate: String(lead.sale_date || 'recent').slice(0, 40),
    status: String(lead.status || 'new').slice(0, 40),
    ownerType: String(lead.owner_type || 'individual').slice(0, 40),
    score: lead.score ?? 'not scored',
    tag: String(lead.tag || 'standard').slice(0, 40),
  };
}

export default async function (req: Request): Promise<Response> {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const op = String(body?.op || '');
    const leadId = String(body?.lead_id || '').slice(0, 64);
    if (!OPS.has(op)) return Response.json({ error: 'Invalid op' }, { status: 400 });
    if (!leadId) return Response.json({ error: 'lead_id is required' }, { status: 400 });

    // Per-user ceiling so a script cannot loop this into an unbounded spend.
    const allowed = await consumeRateLimit(base44, `leadassist:${user.email}`, 40, 60 * 60 * 1000);
    if (!allowed) {
      return Response.json({ error: 'rate_limited', message: 'Too many AI requests. Try again in a bit.' }, { status: 429 });
    }

    // User scope on purpose: the entity's read rules decide whether this user may
    // see the lead at all (free accounts are limited to demo counties).
    const lead = await base44.entities.SurplusLead.get(leadId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!lead) return Response.json({ error: 'Lead not found' }, { status: 404 });

    const f = leadFacts(lead);

    if (op === 'next_best_action') {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a surplus funds deal assistant. Give a 2-3 sentence recommendation on the single most important next action.

Lead details:
- Owner: ${f.owner}
- County: ${f.county}, ${f.state}
- Surplus amount: $${f.amount.toLocaleString()}
- Sale date: ${f.saleDate}
- Current status: ${f.status}
- Owner type: ${f.ownerType}
- Lead score: ${f.score}
- Tag: ${f.tag}

Be direct, specific, and actionable. Do not repeat the status - tell them what to do next and why it matters right now.`,
      });
      const advice = typeof result === 'string'
        ? result
        : (result?.text || result?.content || '');
      return Response.json({ advice: String(advice).slice(0, 2000) });
    }

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate 3 personalized outreach messages for a surplus funds recovery agent contacting a property owner.

Lead:
- Owner name: ${f.owner}
- County: ${f.county}, ${f.state}
- Surplus amount: $${f.amount.toLocaleString()}
- Sale date: ${f.saleDate}
- Owner type: ${f.ownerType}

Rules:
- Never mention exact legal details you can't verify
- Sound human, not robotic or spammy
- SMS must be under 160 characters
- Email must have a subject line and 3-4 sentence body
- Voicemail script should be 20-30 seconds when spoken

Return JSON with exactly these keys: sms, email_subject, email_body, voicemail_script`,
      response_json_schema: MESSAGE_SCHEMA,
    });

    const m = (typeof result === 'string' ? {} : (result || {})) as any;
    return Response.json({
      messages: {
        sms: String(m.sms || '').slice(0, 500),
        email_subject: String(m.email_subject || '').slice(0, 300),
        email_body: String(m.email_body || '').slice(0, 4000),
        voicemail_script: String(m.voicemail_script || '').slice(0, 2000),
      },
    });
  } catch (error) {
    console.error('leadAssist failed', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}