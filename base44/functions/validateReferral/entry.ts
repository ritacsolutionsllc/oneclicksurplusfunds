import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { code } = await req.json();
    const normalizedCode = String(code || '').trim().toUpperCase();

    if (!normalizedCode) {
      return Response.json({ valid: false, error: 'Referral code is missing.' }, { status: 400 });
    }

    const codes = await base44.asServiceRole.entities.ReferralCode.filter({ code: normalizedCode, status: 'active' });
    const codeRecord = codes[0];

    if (!codeRecord) {
      return Response.json({ valid: false, error: 'This referral code is invalid or expired.' }, { status: 404 });
    }

    return Response.json({
      valid: true,
      referral_code: normalizedCode,
      referrer_name: codeRecord.user_email,
      offer: '50% off Pro for your first 3 months when applied at checkout.',
      support_note: 'After signup, support will be notified to review and grant Pro access right away.'
    });
  } catch (error) {
    console.error('validateReferral error:', error);
    return Response.json({ valid: false, error: error.message }, { status: 500 });
  }
});