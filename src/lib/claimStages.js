// Derives the 6-stage claim journey position for a claim.
// Stages reflect the actual workflow: Research → Outreach → Agreement → Filed → Awaiting Payout → Recovered.
// A claim's stage is computed from its status, linked agreements, and dates — NOT just the raw status field.

import { differenceInCalendarDays } from 'date-fns';
import { getClaimProgress } from '@/lib/claimProgress';

export const CLAIM_STAGES = [
  {
    id: 'research',
    title: 'Research',
    short: 'Researching',
    description: 'Verifying property, owner, and county rules',
    tone: 'info',
    // Maps drag-drop target back to a Claim.status
    targetStatus: 'open',
  },
  {
    id: 'outreach',
    title: 'Outreach',
    short: 'Contacting',
    description: 'Reaching out to the claimant',
    tone: 'new',
    targetStatus: 'in_progress',
  },
  {
    id: 'agreement',
    title: 'Agreement',
    short: 'Signing',
    description: 'Fee agreement sent or signed',
    tone: 'teal',
    targetStatus: 'in_progress',
  },
  {
    id: 'filed',
    title: 'Filed',
    short: 'Filed',
    description: 'Claim packet submitted to county',
    tone: 'warning',
    targetStatus: 'submitted',
  },
  {
    id: 'awaiting',
    title: 'Awaiting payout',
    short: 'Awaiting',
    description: 'Submitted and waiting on disbursement',
    tone: 'warning',
    targetStatus: 'submitted',
  },
  {
    id: 'recovered',
    title: 'Recovered',
    short: 'Paid',
    description: 'Funds disbursed — claim closed',
    tone: 'success',
    targetStatus: 'paid',
  },
];

export const STAGE_TONES = {
  info:     { bar: 'bg-gradient-to-r from-[hsl(var(--status-info))] to-[hsl(var(--status-new))]',     pill: 'text-info bg-info-soft',                             dot: 'bg-[hsl(var(--status-info))]',     border: 'border-info-soft' },
  new:      { bar: 'bg-gradient-to-r from-[hsl(var(--status-new))] to-[hsl(var(--status-info))]',    pill: 'text-status-new bg-new-soft',                        dot: 'bg-[hsl(var(--status-new))]',      border: 'border-new-soft' },
  teal:     { bar: 'bg-gradient-to-r from-[hsl(var(--status-teal))] to-[hsl(var(--status-success))]',pill: 'text-[hsl(var(--status-teal))] bg-[hsl(var(--status-teal)/0.12)]', dot: 'bg-[hsl(var(--status-teal))]', border: 'border-[hsl(var(--status-teal)/0.3)]' },
  warning:  { bar: 'bg-gradient-to-r from-[hsl(var(--status-warning))] to-[hsl(var(--status-critical))]', pill: 'text-warning bg-warning-soft',                  dot: 'bg-[hsl(var(--status-warning))]',  border: 'border-warning-soft' },
  success:  { bar: 'bg-gradient-to-r from-[hsl(var(--status-success))] to-[hsl(var(--status-teal))]',pill: 'text-success bg-success-soft',                       dot: 'bg-[hsl(var(--status-success))]',  border: 'border-success-soft' },
};

// Given a claim and its agreements, decide which stage bucket it belongs in.
export function getClaimStageId(claim, agreements = []) {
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

    groups[stageId].push({ claim: c, daysLeft, urgency, progress });
  }

  // Sort each stage: most urgent first, then highest amount.
  const urgencyRank = { overdue: 0, critical: 1, warning: 2, none: 3 };
  for (const id of Object.keys(groups)) {
    groups[id].sort((a, b) => {
      const u = urgencyRank[a.urgency] - urgencyRank[b.urgency];
      if (u !== 0) return u;
      return (b.claim.amount || 0) - (a.claim.amount || 0);
    });
  }

  return groups;
}