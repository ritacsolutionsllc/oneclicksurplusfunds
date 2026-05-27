// Utilities for the Reports page — computes monthly recovered totals
// and per-county success rate from a list of Claim records.

import { format, parseISO, startOfMonth } from 'date-fns';

const PAID_STATUSES = new Set(['paid']);
const CLOSED_LOST_STATUSES = new Set(['closed_lost', 'rejected', 'closed']);

export function isPaidClaim(claim) {
  return PAID_STATUSES.has(claim.status) || PAID_STATUSES.has(claim.claim_stage);
}

export function isClosedLostClaim(claim) {
  return CLOSED_LOST_STATUSES.has(claim.status) || CLOSED_LOST_STATUSES.has(claim.claim_stage);
}

// Build a sorted array of { month, label, recovered, count } for the last N months.
export function buildMonthlyRecovered(claims, months = 12) {
  const now = new Date();
  const buckets = {};

  // Pre-seed the last N months so the chart always has continuous bars
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = format(d, 'yyyy-MM');
    buckets[key] = { month: key, label: format(d, 'MMM yy'), recovered: 0, count: 0 };
  }

  for (const c of claims) {
    if (!isPaidClaim(c)) continue;
    const raw = c.paid_date || c.filed_date || c.updated_date || c.created_date;
    if (!raw) continue;
    let d;
    try { d = typeof raw === 'string' ? parseISO(raw) : new Date(raw); } catch { continue; }
    if (isNaN(d)) continue;
    const key = format(startOfMonth(d), 'yyyy-MM');
    if (!buckets[key]) continue; // outside our window
    const amt = Number(c.paid_amount ?? c.amount ?? 0) || 0;
    buckets[key].recovered += amt;
    buckets[key].count += 1;
  }

  return Object.values(buckets);
}

// Build per-county stats with success rate.
// Success rate = paid / (paid + closed_lost). Open claims excluded from denominator.
export function buildCountyStats(claims) {
  const map = {};
  for (const c of claims) {
    const name = c.county_name?.trim() || 'Unknown';
    const state = c.state?.trim() || '';
    const key = `${name}__${state}`;
    if (!map[key]) {
      map[key] = {
        key,
        county_name: name,
        state,
        total: 0,
        paid: 0,
        closed_lost: 0,
        in_progress: 0,
        recovered_amount: 0,
        pipeline_amount: 0,
      };
    }
    const row = map[key];
    row.total += 1;
    const amt = Number(c.paid_amount ?? c.amount ?? 0) || 0;
    if (isPaidClaim(c)) {
      row.paid += 1;
      row.recovered_amount += amt;
    } else if (isClosedLostClaim(c)) {
      row.closed_lost += 1;
    } else {
      row.in_progress += 1;
      row.pipeline_amount += amt;
    }
  }

  return Object.values(map).map((r) => {
    const decided = r.paid + r.closed_lost;
    const success_rate = decided > 0 ? Math.round((r.paid / decided) * 100) : null;
    return { ...r, decided, success_rate };
  });
}

export function totalsFor(claims) {
  let recovered = 0;
  let pipeline = 0;
  let paidCount = 0;
  let closedLostCount = 0;
  for (const c of claims) {
    const amt = Number(c.paid_amount ?? c.amount ?? 0) || 0;
    if (isPaidClaim(c)) { recovered += amt; paidCount += 1; }
    else if (isClosedLostClaim(c)) { closedLostCount += 1; }
    else { pipeline += amt; }
  }
  const decided = paidCount + closedLostCount;
  const successRate = decided > 0 ? Math.round((paidCount / decided) * 100) : null;
  return { recovered, pipeline, paidCount, closedLostCount, successRate, totalClaims: claims.length };
}