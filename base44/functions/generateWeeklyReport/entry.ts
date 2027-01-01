import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { jsPDF } from 'npm:jspdf@4.0.0';

const PAID_STAGES = new Set(['paid']);
const ACTIVE_STATUSES = new Set(['open', 'in_progress', 'submitted']);
const ACTIVE_STAGES = new Set([
  'new_intake','claimant_qualified','county_selected','requirements_generated',
  'docs_in_progress','docs_ready','packet_generated','sent_for_signature',
  'ready_to_submit','submitted_to_county','county_review','county_info_requested',
  'approved','payment_pending'
]);

function isPaid(c) { return PAID_STAGES.has(c.claim_stage) || c.status === 'paid'; }
function isActive(c) { return ACTIVE_STAGES.has(c.claim_stage) || ACTIVE_STATUSES.has(c.status); }
function fmt(n) { return n != null ? `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'; }

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });

    const claims = await base44.entities.Claim.list('-created_date', 500);

    const active = claims.filter(isActive);
    const paid = claims.filter(isPaid);
    const denied = claims.filter(c => c.claim_stage === 'denied' || c.status === 'rejected');

    const totalPipeline = active.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const totalRecovered = paid.reduce((s, c) => s + (Number(c.amount_received || c.amount) || 0), 0);
    const decided = paid.length + denied.length;
    const successRate = decided > 0 ? Math.round((paid.length / decided) * 100) : null;

    // Weekly conversion rate: claims that moved to submitted/approved/paid in last 7 days
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const CONVERSION_STAGES = new Set(['submitted_to_county', 'county_review', 'approved', 'payment_pending', 'paid']);
    const recentlyAdvanced = claims.filter(c =>
      c.updated_date && new Date(c.updated_date) >= oneWeekAgo &&
      CONVERSION_STAGES.has(c.claim_stage || c.status)
    );
    const newThisWeek = claims.filter(c => c.created_date && new Date(c.created_date) >= oneWeekAgo);
    const weeklyConversionRate = active.length > 0 ? Math.round((recentlyAdvanced.length / Math.max(active.length, 1)) * 100) : 0;

    // Conversion rate section in PDF (inserted after overview, before stage breakdown)
    const conversionMetrics = [
      ['New Claims This Week', String(newThisWeek.length)],
      ['Advanced to Submission+', String(recentlyAdvanced.length)],
      ['Weekly Conversion Rate', `${weeklyConversionRate}%`],
      ['Overall Success Rate', successRate != null ? `${successRate}%` : 'N/A'],
    ];

    // Stage breakdown counts
    const stageCounts = {};
    active.forEach(c => {
      const s = c.claim_stage || c.status || 'unknown';
      stageCounts[s] = (stageCounts[s] || 0) + 1;
    });

    // --- Build PDF ---
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const W = doc.internal.pageSize.getWidth();
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // Header bar
    doc.setFillColor(34, 80, 163);
    doc.rect(0, 0, W, 60, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Weekly Claims Summary Report', 40, 38);

    // Sub-header
    doc.setFillColor(245, 247, 252);
    doc.rect(0, 60, W, 32, 'F');
    doc.setTextColor(100, 110, 130);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${dateStr}  ·  User: ${user.email}`, 40, 81);

    let y = 115;

    // Section: Summary metrics
    doc.setTextColor(30, 40, 60);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Pipeline Overview', 40, y);
    y += 16;

    const metrics = [
      ['Active Claims', String(active.length)],
      ['Pipeline Value', fmt(totalPipeline)],
      ['Total Recovered', fmt(totalRecovered)],
      ['Claims Paid', String(paid.length)],
      ['Success Rate', successRate != null ? `${successRate}%` : 'N/A'],
    ];

    doc.setFontSize(10);
    metrics.forEach(([label, value], i) => {
      const col = i < 3 ? 0 : 1;
      const row = i < 3 ? i : i - 3;
      const x = 40 + col * 250;
      const yy = y + row * 22;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 110, 130);
      doc.text(label, x, yy);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 40, 60);
      doc.text(value, x + 120, yy);
    });

    y += 80;

    // Section: Weekly Conversion Rates
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 40, 60);
    doc.text('Weekly Conversion Rates', 40, y);
    y += 16;

    // Conversion rate bar visual
    doc.setFillColor(245, 247, 252);
    doc.rect(40, y, W - 80, 52, 'F');
    doc.setFontSize(9);
    conversionMetrics.forEach(([label, value], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 50 + col * 240;
      const yy = y + 14 + row * 22;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 110, 130);
      doc.text(label, x, yy);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(34, 80, 163);
      doc.text(value, x + 160, yy);
    });
    y += 68;

    // Conversion rate progress bar
    const barW = W - 80;
    doc.setFillColor(226, 232, 246);
    doc.roundedRect(40, y, barW, 10, 3, 3, 'F');
    const fillW = Math.max(4, Math.round((weeklyConversionRate / 100) * barW));
    doc.setFillColor(34, 80, 163);
    doc.roundedRect(40, y, fillW, 10, 3, 3, 'F');
    doc.setFontSize(8);
    doc.setTextColor(100, 110, 130);
    doc.setFont('helvetica', 'normal');
    doc.text(`${weeklyConversionRate}% of active claims advanced this week`, 40, y + 22);
    y += 38;

    // Section: Stage breakdown
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 40, 60);
    doc.text('Active Claims by Stage', 40, y);
    y += 18;

    const stageLabels = {
      new_intake: 'New Intake', claimant_qualified: 'Claimant Qualified',
      county_selected: 'County Selected', requirements_generated: 'Requirements Generated',
      docs_in_progress: 'Docs In Progress', docs_ready: 'Docs Ready',
      packet_generated: 'Packet Generated', sent_for_signature: 'Sent for Signature',
      ready_to_submit: 'Ready to Submit', submitted_to_county: 'Submitted to County',
      county_review: 'County Review', county_info_requested: 'Info Requested',
      approved: 'Approved', payment_pending: 'Payment Pending',
    };

    Object.entries(stageCounts).forEach(([stage, count]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 110, 130);
      doc.text(stageLabels[stage] || stage, 40, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(34, 80, 163);
      doc.text(String(count), 240, y);
      y += 18;
      if (y > 700) { doc.addPage(); y = 60; }
    });

    y += 10;

    // Section: Top 20 active claims table
    if (active.length > 0) {
      if (y > 580) { doc.addPage(); y = 60; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(30, 40, 60);
      doc.text('Active Claims', 40, y);
      y += 16;

      // Table header
      doc.setFillColor(34, 80, 163);
      doc.rect(40, y, W - 80, 18, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Owner', 46, y + 12);
      doc.text('County', 180, y + 12);
      doc.text('Amount', 330, y + 12);
      doc.text('Stage', 410, y + 12);
      doc.text('Deadline', 510, y + 12);
      y += 18;

      const top = active.slice(0, 30);
      top.forEach((c, idx) => {
        if (y > 720) { doc.addPage(); y = 60; }
        if (idx % 2 === 0) {
          doc.setFillColor(248, 250, 254);
          doc.rect(40, y, W - 80, 16, 'F');
        }
        doc.setTextColor(30, 40, 60);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        const owner = (c.owner_name || '—').substring(0, 22);
        const county = `${(c.county_name || '—').substring(0, 16)}, ${c.state || ''}`;
        const amount = fmt(c.amount);
        const stage = (stageLabels[c.claim_stage] || c.claim_stage || c.status || '—').substring(0, 18);
        const deadline = c.deadline_date ? new Date(c.deadline_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : '—';
        doc.text(owner, 46, y + 11);
        doc.text(county, 180, y + 11);
        doc.text(amount, 330, y + 11);
        doc.text(stage, 410, y + 11);
        doc.text(deadline, 510, y + 11);
        y += 16;
      });
    }

    // Footer
    const pages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFontSize(8);
      doc.setTextColor(160, 170, 185);
      doc.setFont('helvetica', 'normal');
      doc.text('OneClick Surplus Funds — Confidential', 40, 760);
      doc.text(`Page ${p} of ${pages}`, W - 80, 760);
    }

    const pdfBytes = doc.output('arraybuffer');
    const filename = `claims-summary-${now.toISOString().slice(0, 10)}.pdf`;

    return new Response(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('generateWeeklyReport error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});