import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Called by entity automation when SurplusLead status → 'paid' or 'dead'
// Records outcome data for the ML retraining feedback loop.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json();

    const { data, old_data, event } = body;

    // Only process status transitions to paid or dead
    if (!data || !['paid', 'dead'].includes(data.status)) {
      return Response.json({ skipped: true });
    }
    if (old_data?.status === data.status) {
      return Response.json({ skipped: true, reason: 'no status change' });
    }

    const lead = data;
    const saleDays = lead.sale_date
      ? (Date.now() - new Date(lead.sale_date).getTime()) / 86400000
      : 120;
    const name = (lead.owner_name || '').toUpperCase();
    const is_llc = name.includes('LLC') || name.includes('INC') || name.includes('CORP') || name.includes('TRUST');

    // Check if outcome already recorded for this lead
    const existing = await base44.asServiceRole.entities.LeadOutcome.filter({ lead_id: lead.id });
    if (existing.length > 0) {
      // Update outcome if already exists
      await base44.asServiceRole.entities.LeadOutcome.update(existing[0].id, {
        outcome: data.status === 'paid' ? 1 : 0,
        recorded_at: new Date().toISOString(),
      });
      return Response.json({ updated: true });
    }

    await base44.asServiceRole.entities.LeadOutcome.create({
      lead_id: lead.id,
      amount: lead.surplus_amount || 0,
      age_days: Math.round(saleDays),
      confidence_score: lead.confidence_score || 0.7,
      extraction_method: lead.extraction_method || 'unknown',
      is_llc,
      ai_flag: lead.extraction_method === 'ai',
      owner_type: lead.owner_type || 'unknown',
      county_slug: lead.county_slug || '',
      state: lead.state || '',
      contacted: ['contacted', 'claimed', 'paid'].includes(old_data?.status || ''),
      outcome: data.status === 'paid' ? 1 : 0,
      recorded_at: new Date().toISOString(),
    });

    console.log(`LeadOutcome recorded for ${lead.id}: outcome=${data.status === 'paid' ? 1 : 0}`);
    return Response.json({ success: true });
  } catch (error) {
    console.error('recordLeadOutcome error:', error.message);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});