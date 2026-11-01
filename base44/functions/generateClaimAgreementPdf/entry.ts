import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { jsPDF } from 'npm:jspdf@2.5.1';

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



const fmtMoney = (n) => {
  if (n == null || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
};

const fmtDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch { return d; }
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const claimId =
      url.searchParams.get('claim_id') ||
      (req.method !== 'GET' ? (await req.json().catch(() => ({}))).claim_id : null);

    if (!claimId) {
      return Response.json({ error: 'claim_id is required' }, { status: 400 });
    }

    const claims = await base44.entities.Claim.filter({ id: claimId });
    const claim = claims[0];
    if (!claim) {
      return Response.json({ error: 'Claim not found' }, { status: 404 });
    }

    // Optional linked lead for richer context
    let lead = null;
    if (claim.lead_id) {
      const leads = await base44.entities.SurplusLead.filter({ id: claim.lead_id });
      lead = leads[0] || null;
    }

    // Fee comes from the claim's latest non-void fee agreement (30% only if none exists),
    // and is checked against verified state/county caps before any PDF is produced.
    const agreements = await base44.entities.Agreement.filter({ claim_id: claimId }, '-created_date', 20);
    const feeAgreement = agreements.find((a) => a.type === 'fee_agreement' && a.status !== 'void') || null;
    const feePercent = feeAgreement?.fee_percent ?? 30;
    const surplus = claim.amount ?? lead?.surplus_amount ?? 0;
    const feeCheck = await checkAgreementFee(
      base44.entities,
      { ...(feeAgreement || {}), type: 'fee_agreement', fee_percent: feePercent, fee_amount: feeAgreement?.fee_amount ?? null },
      { ...claim, amount: surplus || claim.amount },
    );
    if (feeCheck.level === 'block') {
      return Response.json({ error: feeCheck.messages.join(' '), code: 'FEE_CAP', citations: feeCheck.citations }, { status: 422 });
    }
    const feeAmount = surplus ? (surplus * feePercent) / 100 : 0;
    const netToOwner = surplus ? surplus - feeAmount : 0;

    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 56;
    let y = margin;

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('SURPLUS FUNDS RECOVERY', pageW / 2, y, { align: 'center' });
    y += 22;
    doc.setFontSize(14);
    doc.text('Fee Agreement & Authorization', pageW / 2, y, { align: 'center' });
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Prepared ${fmtDate(new Date())} · Ref: ${claim.id}`, pageW / 2, y, { align: 'center' });
    doc.setTextColor(0);
    y += 24;

    // Divider
    doc.setDrawColor(200);
    doc.line(margin, y, pageW - margin, y);
    y += 22;

    // Claimant & property block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('CLAIMANT & PROPERTY', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    const rows = [
      ['Claimant', claim.owner_name || '—'],
      ['Property address', claim.property_addr || lead?.property_addr || '—'],
      ['Parcel ID / APN', claim.parcel_id || lead?.parcel_id || '—'],
      ['County', `${claim.county_name || '—'}${claim.state ? ', ' + claim.state : ''}`],
      ['Sale date', fmtDate(lead?.sale_date)],
      ['Claim deadline', fmtDate(claim.deadline_date || lead?.deadline_date)],
      ['Surplus amount', fmtMoney(surplus)],
    ];
    rows.forEach(([label, val]) => {
      doc.setTextColor(110);
      doc.text(`${label}:`, margin, y);
      doc.setTextColor(0);
      doc.text(String(val), margin + 130, y);
      y += 15;
    });

    y += 8;
    doc.setDrawColor(220);
    doc.line(margin, y, pageW - margin, y);
    y += 20;

    // Fee structure
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('FEE STRUCTURE', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    const feeRows = [
      ['Recovery fee', `${feePercent}% of recovered surplus`],
      ['Estimated fee', fmtMoney(feeAmount)],
      ['Estimated net to claimant', fmtMoney(netToOwner)],
    ];
    feeRows.forEach(([label, val]) => {
      doc.setTextColor(110);
      doc.text(`${label}:`, margin, y);
      doc.setTextColor(0);
      doc.text(String(val), margin + 200, y);
      y += 15;
    });

    y += 14;
    doc.setDrawColor(220);
    doc.line(margin, y, pageW - margin, y);
    y += 20;

    // Terms
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TERMS', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    const terms = [
      `1. The Claimant authorizes the undersigned representative to investigate, prepare, and file a claim for the surplus funds identified above with ${claim.county_name || 'the applicable county'}.`,
      `2. The Representative shall be entitled to a contingency fee equal to ${feePercent}% of any funds actually recovered. No fee is owed if no funds are recovered.`,
      `3. The Representative shall advance all reasonable filing, notarization, and mailing costs. These are not separately billed to the Claimant.`,
      `4. The Claimant agrees to cooperate by providing identification, proof of ownership or heirship, and signatures as required by the filing office.`,
      `5. This agreement is governed by the laws of the state in which the surplus funds are held. Either party may terminate prior to filing with written notice.`,
    ];
    terms.forEach((t) => {
      const split = doc.splitTextToSize(t, pageW - margin * 2);
      doc.text(split, margin, y);
      y += split.length * 13 + 6;
    });

    // Signatures
    y = Math.max(y, doc.internal.pageSize.getHeight() - 160);
    doc.setDrawColor(150);
    doc.line(margin, y, margin + 220, y);
    doc.line(pageW - margin - 220, y, pageW - margin, y);
    y += 12;
    doc.setFontSize(9);
    doc.setTextColor(110);
    doc.text('Claimant signature & date', margin, y);
    doc.text('Representative signature & date', pageW - margin - 220, y);
    doc.setTextColor(0);

    y += 24;
    doc.setFontSize(8);
    doc.setTextColor(140);
    const disclaimer = 'This document is generated by OneClickIT SurplusFunds Training for educational and operational use. It is not legal advice. Consult an attorney for complex claims, heirship matters, or state-specific compliance.';
    const dsplit = doc.splitTextToSize(disclaimer, pageW - margin * 2);
    doc.text(dsplit, margin, y);

    const pdfBytes = doc.output('arraybuffer');
    const safeName = (claim.owner_name || 'claim').replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    return new Response(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="fee_agreement_${safeName}.pdf"`,
      },
    });
  } catch (error) {
    console.error('generateClaimAgreementPdf error:', error);
    return Response.json({ error: 'Could not generate the agreement PDF' }, { status: 500 });
  }
});