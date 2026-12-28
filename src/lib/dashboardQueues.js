// Pure helpers for dashboard rollups + claim inbox saved views.
// Reads directly from Claim, Task, ClaimDocument, SurplusLead, Activity.

import { differenceInCalendarDays, startOfWeek, isAfter } from 'date-fns';
import { currentStage } from '@/lib/claimStageLabels';
import { CLAIM_STAGES } from '@/lib/claimStages';

// --- stage helpers -----------------------------------------------------------

export const effectiveStage = currentStage;

// Inbox views share their stage groups with the claim board, so both agree.
const stagesIn = (...columnIds) =>
  CLAIM_STAGES.filter((c) => columnIds.includes(c.id)).flatMap((c) => c.mappedStages);

const ACTIVE_STAGES = stagesIn('research', 'outreach', 'agreement', 'filed', 'awaiting');

export function isActiveClaim(claim) {
  return ACTIVE_STAGES.includes(effectiveStage(claim));
}

// --- queues ------------------------------------------------------------------

/** Tasks that are past their due date and not completed. */
export function buildOverdueTasks(tasks = [], claims = []) {
  const claimsById = Object.fromEntries(claims.map((c) => [c.id, c]));
  const today = new Date();
  return tasks
    .filter((t) => !t.completed_at && t.due_date && new Date(t.due_date) < today)
    .map((t) => ({
      task: t,
      claim: claimsById[t.claim_id] || null,
      daysOverdue: differenceInCalendarDays(today, new Date(t.due_date)),
    }))
    .filter((row) => row.claim) // ignore orphans
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

/** Active claims with documents still missing or in-progress, grouped by claim. */
export function buildMissingDocsQueue(documents = [], claims = []) {
  const byClaim = {};
  for (const d of documents) {
    if (d.status === 'ready' || d.status === 'submitted') continue;
    if (!d.required) continue;
    if (!byClaim[d.claim_id]) byClaim[d.claim_id] = { claim_id: d.claim_id, missing: 0, in_progress: 0 };
    if (d.status === 'in_progress') byClaim[d.claim_id].in_progress++;
    else byClaim[d.claim_id].missing++;
  }
  const claimsById = Object.fromEntries(claims.map((c) => [c.id, c]));
  return Object.values(byClaim)
    .map((row) => ({ ...row, claim: claimsById[row.claim_id] }))
    .filter((row) => row.claim && isActiveClaim(row.claim))
    .sort((a, b) => (b.missing + b.in_progress) - (a.missing + a.in_progress));
}

/** Active claims that have a `next_action` set — the daily worklist. */
export function buildNextActionsQueue(claims = []) {
  return claims
    .filter((c) => isActiveClaim(c) && c.next_action && c.next_action.trim())
    .sort((a, b) => {
      const pr = { urgent: 0, high: 1, medium: 2, low: 3 };
      return (pr[a.priority] ?? 2) - (pr[b.priority] ?? 2);
    });
}

/** New leads (status=new, not yet claimed) ready to convert, sorted by amount. */
export function buildLeadsReadyToConvert(leads = []) {
  return leads
    .filter((l) => l.status === 'new' || l.status === 'in_research')
    .sort((a, b) => (b.surplus_amount || 0) - (a.surplus_amount || 0));
}

/** Submitted claims awaiting county response (with days since submitted). */
export function buildAwaitingResponseQueue(claims = []) {
  const today = new Date();
  return claims
    .filter((c) => stagesIn('filed').includes(effectiveStage(c)))
    .map((c) => ({
      claim: c,
      daysSinceFiled: c.filed_date ? differenceInCalendarDays(today, new Date(c.filed_date)) : null,
    }))
    .sort((a, b) => (b.daysSinceFiled ?? 0) - (a.daysSinceFiled ?? 0));
}

// --- conversion metrics ------------------------------------------------------

/** This-week counts across the lead → claim → submitted → paid funnel. */
export function computeConversionMetrics({ leads = [], claims = [], activities = [] }) {
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });

  const newerThan = (record, field = 'created_date') => {
    const d = record?.[field];
    return d && isAfter(new Date(d), weekStart);
  };

  const leadsConverted = activities.filter(
    (a) => a.activity_type === 'system' && newerThan(a) && /created from lead/i.test(a.summary || '')
  ).length;

  const claimsOpened = claims.filter((c) => newerThan(c)).length;
  const claimsSubmitted = claims.filter((c) => c.filed_date && isAfter(new Date(c.filed_date), weekStart)).length;
  const claimsPaid = claims.filter((c) => c.paid_date && isAfter(new Date(c.paid_date), weekStart)).length;

  return { leadsConverted, claimsOpened, claimsSubmitted, claimsPaid };
}

// --- inbox saved views -------------------------------------------------------

export const INBOX_VIEWS = [
  { id: 'all_active', label: 'All active', stages: ACTIVE_STAGES },
  { id: 'researching', label: 'Researching', stages: stagesIn('research') },
  { id: 'outreach', label: 'Outreach', stages: stagesIn('outreach') },
  { id: 'packet_prep', label: 'Packet prep', stages: stagesIn('agreement') },
  { id: 'submitted', label: 'Submitted', stages: stagesIn('filed', 'awaiting') },
  { id: 'paid', label: 'Paid', stages: ['paid'] },
  { id: 'at_risk', label: 'At risk', stages: null /* computed */ },
];

/** Returns claims filtered to a given inbox view id. */
export function filterClaimsByView(claims = [], viewId = 'all_active') {
  const view = INBOX_VIEWS.find((v) => v.id === viewId) || INBOX_VIEWS[0];
  if (view.id === 'at_risk') {
    const today = new Date();
    return claims.filter((c) => {
      if (!isActiveClaim(c)) return false;
      const days = c.deadline_date ? differenceInCalendarDays(new Date(c.deadline_date), today) : null;
      const overdue = days !== null && days < 0;
      const critical = days !== null && days <= 7;
      const stuckMissingDocs = (c.missing_docs_count || 0) >= 3;
      const urgentPriority = c.priority === 'urgent';
      return overdue || critical || stuckMissingDocs || urgentPriority;
    });
  }
  return claims.filter((c) => view.stages.includes(effectiveStage(c)));
}

/** Per-view counts for the inbox tabs. */
export function viewCounts(claims = []) {
  const out = {};
  for (const v of INBOX_VIEWS) {
    out[v.id] = filterClaimsByView(claims, v.id).length;
  }
  return out;
}