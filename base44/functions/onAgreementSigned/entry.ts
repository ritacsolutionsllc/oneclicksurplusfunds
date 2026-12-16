import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Entity automation handler: when an Agreement is updated to status="signed",
// move its parent Claim into the "Signed" column (status="submitted").
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const payload = await req.json().catch(() => ({}));
    const { event, data, old_data, payload_too_large } = payload;

    if (event?.type !== 'update') {
      return Response.json({ skipped: 'not an update event' });
    }

    let agreement = data;
    if (payload_too_large && event?.entity_id) {
      agreement = await base44.asServiceRole.entities.Agreement.get(event.entity_id);
    }

    if (!agreement || agreement.status !== 'signed') {
      return Response.json({ skipped: 'agreement not signed' });
    }
    if (old_data?.status === 'signed') {
      return Response.json({ skipped: 'already signed previously' });
    }
    if (!agreement.claim_id) {
      return Response.json({ skipped: 'no claim_id on agreement' });
    }

    const claim = await base44.asServiceRole.entities.Claim.get(agreement.claim_id).catch(() => null);
    if (!claim) {
      return Response.json({ skipped: 'claim not found' });
    }

    // Don't downgrade a claim that's already further along (paid/closed).
    if (['paid', 'closed'].includes(claim.status)) {
      return Response.json({ skipped: `claim already ${claim.status}` });
    }
    if (claim.status === 'submitted') {
      return Response.json({ skipped: 'claim already submitted' });
    }

    await base44.asServiceRole.entities.Claim.update(claim.id, { status: 'submitted' });

    return Response.json({ ok: true, claim_id: claim.id, new_status: 'submitted' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});