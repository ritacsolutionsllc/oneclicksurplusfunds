import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Public endpoint: returns the agreement + minimal claim context for a sign token.
// No auth required — the token IS the auth.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const url = new URL(req.url);
    const token =
      url.searchParams.get('token') ||
      (req.method !== 'GET' ? (await req.json().catch(() => ({}))).token : null);

    if (!token) {
      return Response.json({ error: 'token is required' }, { status: 400 });
    }

    const matches = await base44.asServiceRole.entities.Agreement.filter({ sign_token: token });
    const agreement = matches[0];
    if (!agreement) {
      return Response.json({ error: 'Invalid or expired sign link' }, { status: 404 });
    }

    let claim = null;
    if (agreement.claim_id) {
      const claims = await base44.asServiceRole.entities.Claim.filter({ id: agreement.claim_id });
      claim = claims[0] || null;
    }

    // Only expose non-sensitive fields needed to render the document.
    return Response.json({
      agreement: {
        id: agreement.id,
        type: agreement.type,
        status: agreement.status,
        fee_percent: agreement.fee_percent,
        fee_amount: agreement.fee_amount,
        signed_at: agreement.signed_at,
        signer_name: agreement.signer_name,
      },
      claim: claim ? {
        owner_name: claim.owner_name,
        property_addr: claim.property_addr,
        parcel_id: claim.parcel_id,
        county_name: claim.county_name,
        state: claim.state,
        amount: claim.amount,
        deadline_date: claim.deadline_date,
      } : null,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});