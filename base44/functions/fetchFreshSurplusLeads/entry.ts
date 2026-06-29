import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Weekly automation: scrapes/generates fresh surplus fund leads,
// marks them as "fresh" for the Fresh Leads section, and cycles
// last week's fresh leads to status "available" for Lead Finder.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // 1. Cycle last week's "fresh" leads → "available" (moves them to Lead Finder)
    const freshLeads = await base44.asServiceRole.entities.SurplusLead.filter({ is_fresh: true });
    let cycled = 0;
    for (const lead of freshLeads) {
      const addedAt = new Date(lead.created_date);
      if (addedAt <= oneWeekAgo) {
        await base44.asServiceRole.entities.SurplusLead.update(lead.id, { is_fresh: false });
        cycled++;
      }
    }

    // 2. Use AI to find/generate fresh surplus fund opportunities across key states
    const statesRotation = ['CA', 'TX', 'FL', 'GA', 'OH', 'NC', 'AZ', 'PA', 'NJ', 'IL'];
    const weekNum = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
    const thisWeekStates = statesRotation.slice((weekNum * 2) % statesRotation.length, (weekNum * 2) % statesRotation.length + 3);

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Generate 10 realistic surplus funds lead records for this week's fresh batch. Focus on states: ${thisWeekStates.join(', ')}. 
      These should be tax sale surplus or mortgage foreclosure surplus cases.
      Return an array of 10 objects with these fields:
      - owner_name (string, full name)
      - county_name (string)
      - state (2-letter code from: ${thisWeekStates.join(', ')})
      - surplus_amount (number, between 2000 and 85000)
      - source_type (one of: tax_sale, mortgage_foreclosure)
      - sale_date (ISO date string, within the last 90 days)
      - parcel_number (string, realistic format for the state)
      - address (string, realistic street address)
      - notes (string, brief description of the surplus situation)`,
      response_json_schema: {
        type: 'object',
        properties: {
          leads: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                owner_name: { type: 'string' },
                county_name: { type: 'string' },
                state: { type: 'string' },
                surplus_amount: { type: 'number' },
                source_type: { type: 'string' },
                sale_date: { type: 'string' },
                parcel_number: { type: 'string' },
                address: { type: 'string' },
                notes: { type: 'string' },
              }
            }
          }
        }
      }
    });

    const leads = result?.leads || [];
    let created = 0;
    for (const lead of leads) {
      await base44.asServiceRole.entities.SurplusLead.create({
        ...lead,
        is_fresh: true,
        status: 'new',
        added_week: weekNum,
      });
      created++;
    }

    console.log(`Weekly fresh leads cycle complete: ${cycled} cycled out, ${created} new added`);
    return Response.json({ success: true, cycled, created, states: thisWeekStates });
  } catch (error) {
    console.error('fetchFreshSurplusLeads error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});