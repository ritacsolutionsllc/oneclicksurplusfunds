// Derives the 6-stage claim journey position for a claim.
// Stages reflect the actual workflow: Research → Outreach → Agreement → Filed → Awaiting Payout → Recovered.
// A claim's stage is computed from its status, linked agreements, and dates — NOT just the raw status field.

import { differenceInCalendarDays } from 'date-fns';
import { getClaimProgress } from '@/lib/claimProgress';
import { normalizeStage, stageUpdate } from '@/lib/claimStageLabels';

export const CLAIM_STAGES = [
  {
    id: 'research',
    title: 'Research',
    short: 'Researching',
    description: 'Verifying property, owner, and county rules',
    tone: 'info',
    targetStatus: 'open',
    targetStage: 'county_selected',
    // New-pipeline stages that map to this Kanban column
    mappedStages: ['new_intake', 'claimant_qualified', 'county_selected', 'requirements_generated'],
  },
  {
    id: 'outreach',
    title: 'Outreach',
    short: 'Contacting',
    description: 'Reaching out to the claimant',
    tone: 'new',
    targetStatus: 'in_progress',
    targetStage: 'docs_in_progress',
    mappedStages: ['docs_in_progress', 'docs_ready', 'sent_for_signature'],
  },
  {
    id: 'agreement',
    title: 'Agreement',
    short: 'Signing',
    description: 'Fee agreement sent or signed',
    tone: 'teal',
    targetStatus: 'in_progress',
    targetStage: 'packet_generated',
    mappedStages: ['packet_generated', 'ready_to_submit'],
  },
  {
    id: 'filed',
    title: 'Filed',
    short: 'Filed',
    description: 'Claim packet submitted to county',
    tone: 'warning',
    targetStatus: 'submitted',
    targetStage: 'submitted_to_county',
    mappedStages: ['submitted_to_county', 'county_review', 'county_info_requested'],
  },
  {
    id: 'awaiting',
    title: 'Awaiting payout',
    short: 'Awaiting',
    description: 'Submitted and waiting on disbursement',
    tone: 'warning',
    targetStatus: 'submitted',
    targetStage: 'payment_pending',
    mappedStages: ['approved', 'payment_pending'],
  },
  {
    id: 'recovered',
    title: 'Recovered',
    short: 'Paid',
    description: 'Funds disbursed — claim closed',
    tone: 'success',
    targetStatus: 'paid',
    targetStage: 'paid',
    mappedStages: ['paid', 'closed', 'expired', 'denied'],
  },
];

export const STAGE_TONES = {
  info:     { bar: 'bg-gradient-to-r from-[hsl(var(--status-info))] to-[hsl(var(--status-new))]',     pill: 'text-info bg-info-soft',                             dot: 'bg-[hsl(var(--status-info))]',     border: 'border-info-soft' },
  new:      { bar: 'bg-gradient-to-r from-[hsl(var(--status-new))] to-[hsl(var(--status-info))]',    pill: 'text-status-new bg-new-soft',                        dot: 'bg-[hsl(var(--status-new))]',      border: 'border-new-soft' },
  teal:     { bar: 'bg-gradient-to-r from-[hsl(var(--status-teal))] to-[hsl(var(--status-success))]',pill: 'text-[hsl(var(--status-teal))] bg-[hsl(var(--status-teal)/0.12)]', dot: 'bg-[hsl(var(--status-teal))]', border: 'border-[hsl(var(--status-teal)/0.3)]' },
  warning:  { bar: 'bg-gradient-to-r from-[hsl(var(--status-warning))] to-[hsl(var(--status-critical))]', pill: 'text-warning bg-warning-soft',                  dot: 'bg-[hsl(var(--status-warning))]',  border: 'border-warning-soft' },
  success:  { bar: 'bg-gradient-to-r from-[hsl(var(--status-success))] to-[hsl(var(--status-teal))]',pill: 'text-success bg-success-soft',                       dot: 'bg-[hsl(var(--status-success))]',  border: 'border-success-soft' },
};

// Given a claim and its agreements, decide which Kanban stage bucket it belongs in.
export function getClaimStageId(claim, agreements = []) {
  // Use new claim_stage if set, map to Kanban column via mappedStages
  if (claim.status === 'paid') return 'recovered';
  const stage = normalizeStage(claim.claim_stage);
  if (stage && stage !== 'new_intake') {
    for (const s of CLAIM_STAGES) {
      if (s.mappedStages?.includes(stage)) return s.id;
    }
  }

  // Fallback: derive from legacy status + agreements
  const claimAgreements = agreements.filter((a) => a.claim_id === claim.id);
  const hasAgreement = claimAgreements.length > 0;
  const hasSentOrSigned = claimAgreements.some((a) => ['sent', 'signed'].includes(a.status));
  const hasSigned = claimAgreements.some((a) => a.status === 'signed');
  const isFiled = !!claim.filed_date || ['submitted', 'paid', 'closed'].includes(claim.status);
  const isPaid = claim.status === 'paid' || !!claim.paid_date;

  if (isPaid) return 'recovered';
  if (claim.status === 'submitted' || (isFiled && hasSigned)) return 'awaiting';
  if (isFiled) return 'filed';
  if (hasSentOrSigned || hasSigned) return 'agreement';
  if (hasAgreement || claim.status === 'in_progress') return 'outreach';
  return 'research';
}

/**
 * Fields to save when a claim is moved to a board column (stage or phase).
 * Stage and status change together: the board reads the stage first, so saving
 * only the status would send the card back to its old column.
 */
export function columnMove(claim, column) {
  const today = new Date().toISOString().slice(0, 10);
  const update = stageUpdate(column.targetStage);
  if (['filed', 'submission'].includes(column.id) && !claim?.filed_date) update.filed_date = today;
  if (column.id === 'recovered') update.paid_date = today;
  return update;
}

// Groups claims into stage buckets and pre-computes per-claim deadline urgency.
export function groupClaimsByStage(claims = [], agreements = []) {
  const today = new Date();
  const groups = Object.fromEntries(CLAIM_STAGES.map((s) => [s.id, []]));

  for (const c of claims) {
    // Don't show rejected/closed (non-paid) on the status board — they're not in-flight.
    if (c.status === 'rejected') continue;
    if (c.status === 'closed' && !c.paid_date) continue;

    const stageId = getClaimStageId(c, agreements);
    const daysLeft = c.deadline_date
      ? differenceInCalendarDays(new Date(c.deadline_date), today)
      : null;

    let urgency = 'none';
    if (daysLeft !== null && stageId !== 'recovered') {
      if (daysLeft < 0) urgency = 'overdue';
      else if (daysLeft <= 7) urgency = 'critical';
      else if (daysLeft <= 30) urgency = 'warning';
    }

    const progress = getClaimProgress(c, agreements.filter((a) => a.claim_id === c.id));

    const stageTitle = CLAIM_STAGES.find((s) => s.id === stageId)?.title || '';
    groups[stageId].push({ claim: c, daysLeft, urgency, progress, stageId, stageTitle });
  }

  for (const id of Object.keys(groups)) groups[id].sort(sortByUrgency);
  return groups;
}

// Most urgent first, then highest amount.
const URGENCY_RANK = { overdue: 0, critical: 1, warning: 2, none: 3 };
function sortByUrgency(a, b) {
  const u = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
  if (u !== 0) return u;
  return (b.claim.amount || 0) - (a.claim.amount || 0);
}

// ── Phase lens ───────────────────────────────────────────────────────────────
// The 6 stages above are the detailed journey. These 4 phases are the same claims
// rolled up into the research → contact → submission pipeline operators think in.
export const CLAIM_PHASES = [
  {
    id: 'research',
    title: 'Research',
    short: 'Research',
    description: 'Verifying property, owner, and county rules',
    tone: 'info',
    targetStatus: 'open',
    targetStage: 'county_selected',
    stageIds: ['research'],
  },
  {
    id: 'contact',
    title: 'Contact',
    short: 'Contact',
    description: 'Reaching the claimant, agreement out for signature',
    tone: 'new',
    targetStatus: 'in_progress',
    targetStage: 'docs_in_progress',
    stageIds: ['outreach', 'agreement'],
  },
  {
    id: 'submission',
    title: 'Submission',
    short: 'Submission',
    description: 'Filed with the county and awaiting payout',
    tone: 'warning',
    targetStatus: 'submitted',
    targetStage: 'submitted_to_county',
    stageIds: ['filed', 'awaiting'],
  },
  {
    id: 'recovered',
    title: 'Recovered',
    short: 'Paid',
    description: 'Funds disbursed — claim closed',
    tone: 'success',
    targetStatus: 'paid',
    targetStage: 'paid',
    stageIds: ['recovered'],
  },
];

export function groupClaimsByPhase(claims = [], agreements = []) {
  const stageGroups = groupClaimsByStage(claims, agreements);
  const phases = Object.fromEntries(CLAIM_PHASES.map((p) => [p.id, []]));
  for (const phase of CLAIM_PHASES) {
    for (const stageId of phase.stageIds) {
      phases[phase.id].push(...(stageGroups[stageId] || []));
    }
    phases[phase.id].sort(sortByUrgency);
  }
  return phases;
}