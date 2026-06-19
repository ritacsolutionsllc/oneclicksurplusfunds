// Deadline risk engine for surplus funds claims.
// Returns risk badges, urgency levels, and structured deadline data.

import { differenceInCalendarDays, format, parseISO } from 'date-fns';

export const DEADLINE_RISK = {
  OVERDUE:       { label: 'Overdue',         color: 'bg-critical-soft text-critical border-critical-soft',   dot: 'bg-[hsl(var(--status-critical))]', priority: 0 },
  DUE_7:         { label: 'Due in 7 days',   color: 'bg-critical-soft text-critical border-critical-soft',   dot: 'bg-[hsl(var(--status-critical))]', priority: 1 },
  DUE_14:        { label: 'Due in 14 days',  color: 'bg-warning-soft text-warning border-warning-soft',      dot: 'bg-[hsl(var(--status-warning))]',  priority: 2 },
  DUE_30:        { label: 'Due in 30 days',  color: 'bg-warning-soft text-warning border-warning-soft',      dot: 'bg-[hsl(var(--status-warning))]',  priority: 3 },
  ON_TRACK:      { label: 'On Track',        color: 'bg-success-soft text-success border-success-soft',      dot: 'bg-[hsl(var(--status-success))]',  priority: 5 },
  MANUAL_REVIEW: { label: 'Manual Review',   color: 'bg-muted text-muted-foreground border-border',          dot: 'bg-muted-foreground',              priority: 4 },
  UNKNOWN:       { label: 'Deadline Unknown', color: 'bg-muted text-muted-foreground border-border',         dot: 'bg-muted-foreground',              priority: 6 },
};

export function getDeadlineRisk(deadlineDateStr) {
  if (!deadlineDateStr) return { risk: DEADLINE_RISK.UNKNOWN, daysLeft: null };

  const today = new Date();
  const deadline = typeof deadlineDateStr === 'string' ? parseISO(deadlineDateStr) : deadlineDateStr;
  const daysLeft = differenceInCalendarDays(deadline, today);

  if (daysLeft < 0)  return { risk: DEADLINE_RISK.OVERDUE, daysLeft };
  if (daysLeft <= 7) return { risk: DEADLINE_RISK.DUE_7,   daysLeft };
  if (daysLeft <= 14) return { risk: DEADLINE_RISK.DUE_14, daysLeft };
  if (daysLeft <= 30) return { risk: DEADLINE_RISK.DUE_30, daysLeft };
  return { risk: DEADLINE_RISK.ON_TRACK, daysLeft };
}

export function getFollowUpRisk(nextFollowupDateStr) {
  if (!nextFollowupDateStr) return null;
  const today = new Date();
  const d = typeof nextFollowupDateStr === 'string' ? parseISO(nextFollowupDateStr) : nextFollowupDateStr;
  const daysLeft = differenceInCalendarDays(d, today);
  if (daysLeft < 0) return { label: 'Follow-up Overdue', color: 'bg-critical-soft text-critical border-critical-soft', daysLeft };
  if (daysLeft === 0) return { label: 'Follow-up Today', color: 'bg-warning-soft text-warning border-warning-soft', daysLeft };
  if (daysLeft <= 3) return { label: `Follow-up in ${daysLeft}d`, color: 'bg-warning-soft text-warning border-warning-soft', daysLeft };
  return { label: `Follow-up ${format(d, 'MMM d')}`, color: 'bg-info-soft text-info border-info-soft', daysLeft };
}

export function formatDeadlineDelta(daysLeft) {
  if (daysLeft === null) return 'Unknown';
  if (daysLeft < 0) return `${Math.abs(daysLeft)}d overdue`;
  if (daysLeft === 0) return 'Due today';
  if (daysLeft === 1) return 'Due tomorrow';
  return `${daysLeft}d left`;
}

// Sort claims by deadline urgency — most urgent first
export function sortByDeadlineUrgency(claims) {
  return [...claims].sort((a, b) => {
    const { risk: ra, daysLeft: da } = getDeadlineRisk(a.deadline_date);
    const { risk: rb, daysLeft: db } = getDeadlineRisk(b.deadline_date);
    const pDiff = ra.priority - rb.priority;
    if (pDiff !== 0) return pDiff;
    if (da !== null && db !== null) return da - db;
    return 0;
  });
}

// Filter claims that are stale (no activity, not closed/paid, past stale review date)
export function getStaleClaimRisk(claim) {
  const closedStages = ['paid', 'closed', 'expired', 'denied'];
  if (closedStages.includes(claim.claim_stage)) return null;
  if (!claim.stale_review_date) return null;
  const today = new Date();
  const stale = parseISO(claim.stale_review_date);
  if (differenceInCalendarDays(today, stale) > 0) {
    return { label: 'Stale — Review Needed', color: 'bg-muted text-muted-foreground border-border' };
  }
  return null;
}