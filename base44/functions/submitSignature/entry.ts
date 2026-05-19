import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Public endpoint: claimant submits their signature using the sign token.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    if (req.method !== 'POST') {
      return Response.json({ error: 'POST required' }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const { token, signer_name, signer_email, signature_data_url } = body;

    if (!token || !signer_name || !signature_data_url) {
      return Response.json({ error: 'token, signer_name, and signature_data_url are required' }, { status: 400 });
    }

    if (!signature_data_url.startsWith('data:image/')) {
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

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null;

    await base44.asServiceRole.entities.Agreement.update(agreement.id, {
      status: 'signed',
      signer_name,
      signer_email: signer_email || null,
      signature_data_url,
      signer_ip: ip,
      signed_at: new Date().toISOString(),
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});