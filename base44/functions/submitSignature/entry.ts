import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// <fee-cap-rules> — SINGLE SOURCE. This block is copied verbatim into the backend
// functions getAgreementForSigning, submitSignature and generateClaimAgreementPdf
// (base44/functions/*/entry.ts) so the server enforces exactly what the UI shows.
// Edit here, then re-sync those files (see base44/seed/sync_fee_rules.py).
//
// Only statutory limits verified against the official/primary text are encoded.
// Anything else is a warning, never a guess. Verified 2026-11-01.
const FEE_RULES_VERSION = '2026-11-01';

const FEE_CITES = {
  TX: { label: 'Tex. Tax Code § 34.04', url: 'https://statutes.capitol.texas.gov/Docs/TX/htm/TX.34.htm' },
  MI: { label: 'MCL 211.78t(11)', url: 'https://www.legislature.mi.gov/documents/mcl/pdf/mcl-211-78t.pdf' },
  FL_FORECLOSURE: { label: 'Fla. Stat. § 45.033(3)(d)', url: 'https://m.flsenate.gov/statutes/45.033' },
  CA: { label: 'Cal. Rev. & Tax. Code § 4675', url: 'https://california.public.law/codes/revenue_and_taxation_code_section_4675' },
};

const FORECLOSURE_TYPES = new Set(['mortgage_foreclosure', 'mortgage_foreclosure_surplus', 'foreclosure_excess', 'court_supervised']);

function feeNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Evaluate a fee agreement / assignment against verified caps.
 * @returns {{ level: 'ok'|'warn'|'block', messages: string[], citations: {label:string,url:string}[],
 *            cap_percent: number|null, cap_amount: number|null, effective_fee: number|null,
 *            needs: { attorney_attestation: boolean, ca_disclosure: boolean }, rules_version: string }}
 */
function evaluateFeeCap(input) {
  const state = String(input?.state || '').trim().toUpperCase();
  const type = String(input?.agreementType || 'fee_agreement');
  const processType = String(input?.processType || '').toLowerCase();
  const pct = feeNumber(input?.feePercent);
  const flat = feeNumber(input?.feeAmount);
  const surplus = feeNumber(input?.surplusAmount);
  const countyCap = feeNumber(input?.countyFeeCap);

  const out = {
    level: 'ok', messages: [], citations: [], cap_percent: null, cap_amount: null, effective_fee: null,
    needs: { attorney_attestation: false, ca_disclosure: false }, rules_version: FEE_RULES_VERSION,
  };
  const block = (m, cite) => { out.level = 'block'; out.messages.push(m); if (cite) out.citations.push(cite); };
  const warn = (m, cite) => { if (out.level === 'ok') out.level = 'warn'; out.messages.push(m); if (cite) out.citations.push(cite); };

  const feeBearing = type === 'fee_agreement' || type === 'assignment';
  if (!feeBearing) return out;

  if (Number.isNaN(pct) || Number.isNaN(flat)) { block('Fee must be a number.'); return out; }
  if ((pct !== null && (pct < 0 || pct > 100)) || (flat !== null && flat < 0)) { block('Fee must be between 0% and 100% and not negative.'); return out; }

  // Effective fee in dollars: an explicit flat fee wins; otherwise percent × surplus.
  if (flat !== null) out.effective_fee = flat;
  else if (pct !== null && surplus !== null && !Number.isNaN(surplus) && surplus > 0) out.effective_fee = Math.round(surplus * pct) / 100;
  const effPct = pct !== null ? pct
    : (flat !== null && surplus && surplus > 0 ? (flat / surplus) * 100 : null);
  const charges = (out.effective_fee ?? 0) > 0 || (effPct ?? 0) > 0;

  // County cap set by an admin on the County record (percent).
  if (countyCap !== null && !Number.isNaN(countyCap) && countyCap >= 0) {
    out.cap_percent = countyCap;
    if (effPct !== null && effPct > countyCap + 1e-9) block(`Fee ${effPct.toFixed(2)}% exceeds this county's ${countyCap}% fee cap.`);
  }

  if (state === 'TX') {
    out.needs.attorney_attestation = true;
    out.citations.push(FEE_CITES.TX);
    if (!input?.agentIsAttorney) {
      if (charges) block('Texas: a person who is not a licensed attorney may not charge a fee to recover excess proceeds.');
    } else {
      const capAmt = surplus && surplus > 0 ? Math.min(surplus * 0.25, 1000) : 1000;
      out.cap_amount = Math.round(capAmt * 100) / 100;
      out.cap_percent = out.cap_percent === null ? 25 : Math.min(out.cap_percent, 25);
      if (out.effective_fee === null && pct !== null) warn('Texas: enter the surplus amount so the $1,000 / 25% attorney cap can be checked.');
      else if ((out.effective_fee ?? 0) > out.cap_amount + 0.005) block(`Texas: attorney fees are capped at the lesser of 25% or $1,000 (here ${out.cap_amount.toFixed(2)}).`);
    }
    if (type === 'assignment') warn('Texas assignments must be sworn, signed at least 36 days after the funds were deposited, pay the owner at least 80%, and not be solicited in person or by phone.');
  } else if (state === 'MI') {
    out.citations.push(FEE_CITES.MI);
    if (type === 'assignment') block('Michigan: the right to claim remaining proceeds is not transferable except by inheritance.');
    else warn('Michigan: MCL 211.78t is the exclusive way to claim remaining proceeds, and an order must not unjustly enrich a claimant. Confirm the fee arrangement with counsel.');
  } else if (state === 'FL' && FORECLOSURE_TYPES.has(processType)) {
    out.citations.push(FEE_CITES.FL_FORECLOSURE);
    out.cap_percent = out.cap_percent === null ? 12 : Math.min(out.cap_percent, 12);
    if (effPct !== null && effPct > 12 + 1e-9) {
      if (type === 'assignment') block('Florida foreclosure surplus: an assignee\'s total compensation may not exceed 12% of the surplus.');
      else warn('Florida foreclosure surplus: transfers/assignments are capped at 12% of the surplus. Confirm this fee agreement is not a transfer.');
    }
  } else if (state === 'CA') {
    out.citations.push(FEE_CITES.CA);
    out.needs.ca_disclosure = true;
    if (!input?.caDisclosureAck) block('California: before signing, the party must be told the amount and source of the excess proceeds and that they can file with the county at no cost. Confirm this disclosure was made.');
    if (type === 'assignment') warn('California assignments must be a dated, written instrument that explicitly assigns the right to claim the excess proceeds.');
  } else if (state) {
    warn(`No verified statutory fee cap is on file for ${state}. Confirm local rules before sending.`);
  } else {
    warn('Claim has no state set, so fee caps could not be checked.');
  }
  return out;
}
// </fee-cap-rules>

// Loads the county (for an admin fee cap and process type) and evaluates the agreement's fee.
async function checkAgreementFee(entities, agreement, claim) {
  let county = null;
  if (claim?.county_slug) {
    try { county = (await entities.County.filter({ slug: claim.county_slug }))[0] || null; } catch (_) { county = null; }
  }
  return evaluateFeeCap({
    state: claim?.state,
    agreementType: agreement?.type || 'fee_agreement',
    processType: county?.process_type || claim?.claim_type,
    feePercent: agreement?.fee_percent,
    feeAmount: agreement?.fee_amount,
    surplusAmount: claim?.amount,
    agentIsAttorney: !!agreement?.agent_is_attorney,
    caDisclosureAck: !!agreement?.fee_disclosure_ack,
    countyFeeCap: county?.fee_cap,
  });
}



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