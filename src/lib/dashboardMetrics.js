// Pure helpers to compute Dashboard command-center metrics.
// No business logic changes — derived counts/aggregates only.

import { differenceInCalendarDays } from 'date-fns';
import { ACTIVE_CLAIM_STATUSES } from '@/lib/plan';

export function computeOpsMetrics(claims = [], agreements = []) {
  const today = new Date();
  const active = claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));

  const leadsInReview = claims.filter((c) => c.status === 'open').length;

  const claimIdsWithSignedAgreement = new Set(
    agreements.filter((a) => a.status === 'signed').map((a) => a.claim_id)
  );
  const awaitingDocs = active.filter((c) => !claimIdsWithSignedAgreement.has(c.id)).length;

  const upcoming = active
    .filter((c) => c.deadline_date)
    .map((c) => ({ ...c, daysLeft: differenceInCalendarDays(new Date(c.deadline_date), today) }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const nextDeadline = upcoming[0] || null;
  const overdueCount = upcoming.filter((c) => c.daysLeft < 0).length;
  const dueIn7 = upcoming.filter((c) => c.daysLeft >= 0 && c.daysLeft <= 7).length;

  const paid = claims.filter((c) => c.status === 'paid');
  const submitted = claims.filter((c) => c.status === 'submitted').length;
  const inProgress = claims.filter((c) => c.status === 'in_progress').length;

  return {
    leadsInReview,
    awaitingDocs,
    nextDeadline,
    overdueCount,
    dueIn7,
    submittedCount: submitted,
    inProgressCount: inProgress,
    paidCount: paid.length,
  };
}

export function statusBreakdown(claims = []) {
  const buckets = [
    { key: 'open', label: 'Open' },
    { key: 'in_progress', label: 'In progress' },
    { key: 'submitted', label: 'Submitted' },
    { key: 'paid', label: 'Paid' },
    { key: 'closed', label: 'Closed' },
    { key: 'rejected', label: 'Rejected' },
  ];
  const total = claims.length || 1;
  return buckets.map((b) => {
    const count = claims.filter((c) => c.status === b.key).length;
    return { ...b, count, pct: Math.round((count / total) * 100) };
  });
}