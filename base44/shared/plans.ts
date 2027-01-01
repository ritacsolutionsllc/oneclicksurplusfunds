// Seats include the owner.
export function seatLimit(plan?: string | null): number {
  if (!plan) return 0;
  if (plan.startsWith('agency_plus_')) return 15;
  if (plan.startsWith('agency_') || plan === 'lifetime_agency') return 5;
  return 0;
}

export const isPaidPlan = (plan?: string | null): boolean => /^(starter|pro|agency|lifetime)_/.test(String(plan || ''));
export const isProPlan = (plan?: string | null): boolean => /^(pro|agency|lifetime)_/.test(String(plan || ''));
