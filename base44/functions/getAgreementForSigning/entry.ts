import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { cleanSignToken } from '../../shared/signToken.ts';
import { checkAgreementFee } from '../../shared/feeCapRules.ts';

// Public endpoint: returns the agreement + minimal claim context for a sign token.
// No auth required — the token IS the auth.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const url = new URL(req.url);
    const token = cleanSignToken(
      url.searchParams.get('token') ||
      (req.method !== 'GET' ? (await req.json().catch(() => ({})))?.token : null),
    );

    if (!token) {
      return Response.json({ error: 'Invalid or expired sign link' }, { status: 404 });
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

    // Server-side fee-cap enforcement: an over-cap agreement can't be shown for signing.
    if (agreement.status !== 'signed' && agreement.status !== 'void') {
      const check = await checkAgreementFee(base44.asServiceRole.entities, agreement, claim);
      if (check.level === 'block') {
        return Response.json({
          error: 'This agreement cannot be signed because its fee terms do not meet the rules for this state or county. Please contact the sender for a corrected agreement.',
          code: 'FEE_CAP',
        }, { status: 409 });
      }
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
    console.error('getAgreementForSigning error:', error);
    return Response.json({ error: 'Could not load this agreement' }, { status: 500 });
  }
});