// Trace credit allocation by plan — used to communicate value of bundled
// OSINT/skip-trace lookups vs. paying per-trace on competitor platforms.
// One "trace" = one osintEnrich call.

export function monthlyTraceCredits(plan) {
  if (!plan || plan === 'free') return 10;
  if (plan.startsWith('starter_')) return 100;
  if (plan.startsWith('pro_')) return 1000;
  return 10;
}

// Approximate market rate per skip-trace on competitor platforms (USD).
// Used purely for value-display ("This $0.30 trace unlocked a $4,200 claim").
export const MARKET_TRACE_COST = 0.30;

export function tracesUsedThisMonth(searches) {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return (searches || []).filter((s) => (s.search_date || '').startsWith(monthKey) && s.from_cache !== true).length;
}