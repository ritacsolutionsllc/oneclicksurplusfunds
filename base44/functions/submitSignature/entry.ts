import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { cleanSignToken } from '../../shared/signToken.ts';
import { checkAgreementFee } from '../../shared/feeCapRules.ts';

const MAX_SIGNATURE_CHARS = 1_500_000;

// Public endpoint: claimant submits their signature using the sign token.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    if (req.method !== 'POST') {
      return Response.json({ error: 'POST required' }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const token = cleanSignToken(body?.token);
    const signer_name = typeof body?.signer_name === 'string' ? body.signer_name.trim() : '';
    const signer_email = typeof body?.signer_email === 'string' ? body.signer_email.trim() : '';
    const signature_data_url = typeof body?.signature_data_url === 'string' ? body.signature_data_url : '';

    if (!token) {
      return Response.json({ error: 'Invalid or expired sign link' }, { status: 404 });
    }
    if (!signer_name || signer_name.length > 200) {
      return Response.json({ error: 'Enter your full legal name' }, { status: 400 });
    }
    if (signer_email && (signer_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signer_email))) {
      return Response.json({ error: 'Enter a valid email address' }, { status: 400 });
    }
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(signature_data_url) || signature_data_url.length > MAX_SIGNATURE_CHARS) {
      return Response.json({ error: 'Invalid signature image' }, { status: 400 });
    }

    const matches = await base44.asServiceRole.entities.Agreement.filter({ sign_token: token });
    const agreement = matches[0];
    if (!agreement) {
      return Response.json({ error: 'Invalid or expired sign link' }, { status: 404 });
    }
    if (agreement.status === 'signed') {
      return Response.json({ error: 'This agreement has already been signed.' }, { status: 409 });
    }
    if (agreement.status === 'void') {
      return Response.json({ error: 'This agreement is no longer valid.' }, { status: 410 });
    }

    // Server-side fee-cap enforcement: never record a signature on an over-cap agreement.
    let claim = null;
    if (agreement.claim_id) {
      claim = (await base44.asServiceRole.entities.Claim.filter({ id: agreement.claim_id }))[0] || null;
    }
    const feeCheck = await checkAgreementFee(base44.asServiceRole.entities, agreement, claim);
    if (feeCheck.level === 'block') {
      return Response.json({
        error: 'This agreement cannot be signed because its fee terms do not meet the rules for this state or county. Please contact the sender.',
        code: 'FEE_CAP',
      }, { status: 409 });
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null;

    await base44.asServiceRole.entities.Agreement.update(agreement.id, {
      status: 'signed',
      signer_name,
      signer_email: signer_email || null,
      signature_data_url,
      signer_ip: ip,
      signed_at: new Date().toISOString(),
      fee_cap_check: { ...feeCheck, checked_at: new Date().toISOString() },
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error('submitSignature error:', error);
    return Response.json({ error: 'Could not record the signature' }, { status: 500 });
  }
});