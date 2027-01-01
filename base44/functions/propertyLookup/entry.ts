import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { consumeRateLimit } from '../../shared/throttle.ts';
import { isProPlan } from '../../shared/plans.ts';

// Dedicated OSINT tool: pulls public property & ownership data for a given
// address or parcel ID, to help recovery professionals verify a claimant's
// ownership before filing. Uses web-grounded LLM (no paid property API needed).
Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Pro+ only — OSINT research is a paid tier feature.
    const plan = user.plan || 'free';
    const isPro = isProPlan(plan);
    if (!isPro) {
      return Response.json({ error: 'This feature requires a Pro plan', code: 'plan_required' }, { status: 403 });
    }

    const body = await req.json();
    const { address, parcel_id, county, state, linked_lead_id, linked_claim_id } = body;

    if (!address && !parcel_id) {
      return Response.json({ error: 'Provide a street address or parcel ID' }, { status: 400 });
    }

    if (!(await consumeRateLimit(base44, `propertylookup:${user.id}`, 30, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many lookups in the last hour. Please try again later.' }, { status: 429 });
    }

    const subject = [
      address,
      parcel_id ? `parcel / APN ${parcel_id}` : null,
      county ? `${county} County` : null,
      state,
    ].filter(Boolean).join(', ');

    const prompt = `You are a public-property-records research assistant for a surplus funds recovery professional.
Using public web sources (county assessor, tax collector, recorder, and reputable real-estate data sites),
find the property and current ownership record for the following subject. Return ONLY verified public-record
facts. For any field you cannot confirm from a real source, return an empty string — never invent data.
Include the source URLs you actually consulted.

Subject: ${subject}

Return a JSON object with these fields:
- owner_name: current legal owner of record (empty string if unknown)
- co_owner: additional owner on title, if any (empty string if unknown)
- owner_type: one of "individual", "llc", "trust", "corporation", "estate", "unknown"
- mailing_address: where tax bills / notices are mailed (empty string if unknown)
- parcel_id: assessor parcel number / APN (empty string if unknown)
- legal_description: property legal description (empty string if unknown)
- site_address: the property street address (empty string if unknown)
- county: county name (empty string if unknown)
- state: 2-letter state code (empty string if unknown)
- assessed_value: most recent assessed or taxable value, with currency (empty string if unknown)
- last_sale_date: last arms-length sale date, ISO format if possible (empty string if unknown)
- last_sale_amount: last sale amount, with currency (empty string if unknown)
- land_use: e.g. "Single Family Residential" (empty string if unknown)
- acreage: lot size (empty string if unknown)
- year_built: year built (empty string if unknown)
- is_current_owner: true if the owner of record appears to match the expected claimant for surplus recovery,
  false if ownership appears to have transferred, or null if you cannot tell
- notes: any relevant caveats (liens, probate status, LLC manager, recent transfer, etc.) or empty string
- sources: array of source URLs consulted
- confidence: "high", "medium", or "low" based on how many fields were confirmed from authoritative sources`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          owner_name: { type: 'string' },
          co_owner: { type: 'string' },
          owner_type: { type: 'string' },
          mailing_address: { type: 'string' },
          parcel_id: { type: 'string' },
          legal_description: { type: 'string' },
          site_address: { type: 'string' },
          county: { type: 'string' },
          state: { type: 'string' },
          assessed_value: { type: 'string' },
          last_sale_date: { type: 'string' },
          last_sale_amount: { type: 'string' },
          land_use: { type: 'string' },
          acreage: { type: 'string' },
          year_built: { type: 'string' },
          is_current_owner: { type: ['boolean', 'null'] },
          notes: { type: 'string' },
          sources: { type: 'array', items: { type: 'string' } },
          confidence: { type: 'string' },
        },
      },
    });

    return Response.json({
      property: result || null,
      disclaimer: 'Preliminary data compiled from public web sources. Always verify ownership with the official county assessor or recorder before filing a claim.',
      linked_lead_id: linked_lead_id || null,
      linked_claim_id: linked_claim_id || null,
    });
  } catch (error) {
    console.error('propertyLookup failed', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});