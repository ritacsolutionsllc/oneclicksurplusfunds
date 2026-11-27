import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Claimant portal token lookup — returns read-only claim + claimant data for the portal page.
// Token must match claim.portal_token. No auth required.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { token } = await req.json();

    if (!token || typeof token !== 'string' || token.length < 10) {
      return Response.json({ error: 'Invalid or missing portal token.' }, { status: 400 });
    }

    // Find claim by portal_token field
    const claims = await base44.asServiceRole.entities.Claim.filter({ portal_token: token });
    const claim = claims[0];

    if (!claim) {
      return Response.json({ error: 'This link has expired or is not valid. Please contact your case manager.' }, { status: 404 });
    }

    // Return only safe, read-only fields — never return internal notes, OSINT data, agent assignments, etc.
    const safeClaim = {
      id: claim.id,
      owner_name: claim.owner_name,
      county_name: claim.county_name,
      state: claim.state,
      property_addr: claim.property_addr,
      parcel_id: claim.parcel_id,
      amount: claim.amount,
      claim_stage: claim.claim_stage,
      deadline_date: claim.deadline_date,
      filed_date: claim.filed_date,
      claim_ref: claim.claim_ref,
      claimant_id: claim.claimant_id,
    };

    // Load claimant basic info (name, phone, email only — no skip-trace or internal notes)
    let safeClaimant = null;
    if (claim.claimant_id) {
      const claimants = await base44.asServiceRole.entities.Claimant.filter({ id: claim.claimant_id });
      const c = claimants[0];
      if (c) {
        safeClaimant = {
          id: c.id,
          full_name: c.full_name,
          first_name: c.first_name,
          last_name: c.last_name,
          email: c.email,
          phone: c.phone,
          claimant_role: c.claimant_role,
          claimant_type: c.claimant_type,
        };
      }
    }

    // Load generated documents pending signature (source=generated, status=draft or sent, has generated_content)
    let safeDocs = [];
    try {
      // Signable generated documents only — source and status predicates run in the read.
      const allDocs = await base44.asServiceRole.entities.ClaimDocument.filter({
        claim_id: claim.id,
        source: 'generated',
        status: { $in: ['draft', 'final', 'sent'] },
      });
      safeDocs = allDocs
        .filter(d => d.generated_content)
        .map(d => ({
          id: d.id,
          name: d.name,
          doc_type: d.doc_type,
          status: d.status,
          generated_content: d.generated_content,
          created_date: d.created_date,
        }));
    } catch (_) { /* non-fatal */ }

    console.log(`getClaimantPortalData: served claim ${claim.id} via portal token, ${safeDocs.length} signable docs`);
    return Response.json({ claim: safeClaim, claimant: safeClaimant, docs: safeDocs });

  } catch (error) {
    console.error('getClaimantPortalData error:', error);
    return Response.json({ error: 'Unable to load claim data. Please try again.' }, { status: 500 });
  }
});