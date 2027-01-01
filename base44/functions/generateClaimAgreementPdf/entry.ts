import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { jsPDF } from 'npm:jspdf@2.5.1';
import { checkAgreementFee } from '../../shared/feeCapRules.ts';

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
    const user = await base44.auth.me().catch(() => null);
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
    // A flat fee on the agreement replaces the percentage.
    const flatFee = feeAgreement?.fee_amount > 0 ? Number(feeAgreement.fee_amount) : null;
    const feePercent = feeAgreement?.fee_percent ?? (flatFee === null ? 30 : null);
    const surplus = claim.amount ?? lead?.surplus_amount ?? 0;
    const feeCheck = await checkAgreementFee(
      base44.entities,
      { ...(feeAgreement || {}), type: 'fee_agreement', fee_percent: feePercent, fee_amount: flatFee },
      { ...claim, amount: surplus || claim.amount },
    );
    if (feeCheck.level === 'block') {
      return Response.json({ error: feeCheck.messages.join(' '), code: 'FEE_CAP', citations: feeCheck.citations }, { status: 422 });
    }
    const feeAmount = flatFee ?? (surplus ? (surplus * feePercent) / 100 : 0);
    const feeText = flatFee !== null ? `a flat fee of ${fmtMoney(flatFee)}` : `a contingency fee equal to ${feePercent}% of any funds actually recovered`;
    const netToOwner = surplus ? Math.max(0, surplus - feeAmount) : 0;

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
      ['Recovery fee', flatFee !== null ? `${fmtMoney(flatFee)} flat fee` : `${feePercent}% of recovered surplus`],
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
      `2. The Representative shall be entitled to ${feeText}. No fee is owed if no funds are recovered.`,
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