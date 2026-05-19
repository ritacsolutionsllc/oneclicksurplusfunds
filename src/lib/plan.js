// Centralized plan gating logic
export const PLAN_FREE = 'free';
export const PRO_PLANS = ['pro_weekly', 'pro_monthly', 'pro_annual'];
export const ACTIVE_CLAIM_STATUSES = ['open', 'in_progress', 'submitted'];

export const PLAN_LABELS = {
  free: 'Free',
  pro_weekly: 'Pro · Weekly',
  pro_monthly: 'Pro · Monthly',
  pro_annual: 'Pro · Annual',
};

export const PLAN_PRICING = {
  pro_weekly: { price: 10, interval: 'week', label: 'Weekly' },
  pro_monthly: { price: 20, interval: 'month', label: 'Monthly', trial: 7 },
  pro_annual: { price: 192, interval: 'year', label: 'Annual', savings: '20%' },
};

export function isPro(plan) {
  if (!plan) return false;
  return plan.startsWith('pro_');
}

export function maxActiveClaims(plan) {
  return isPro(plan) ? 1000 : 2;
}

export function maxAlerts(plan) {
  return isPro(plan) ? 50 : 1;
}

export function maxVisibleLeads(plan) {
  return isPro(plan) ? 5000 : 25;
}

// Demo county slugs available to free users
export const FREE_COUNTY_SLUGS = ['inyo-ca', 'alpine-ca', 'loving-tx'];

export function canAccessCounty(plan, countySlug) {
  if (isPro(plan)) return true;
  return FREE_COUNTY_SLUGS.includes(countySlug);
}

export function canViewLesson(plan, requiredPlan) {
  if (requiredPlan === 'free') return true;
  return isPro(plan);
}

// Mask owner names for free users (e.g., "John Smith" -> "J••• S•••")
export function maskOwnerName(name) {
  if (!name) return '—';
  return name
    .split(' ')
    .map((part) => (part.length > 0 ? part[0] + '•••' : ''))
    .join(' ');
}

// Convert exact amount to a range for free users
export function maskAmountAsRange(amount) {
  if (amount == null) return '—';
  const a = Number(amount);
  if (a < 1000) return '< $1k';
  if (a < 5000) return '$1k–5k';
  if (a < 10000) return '$5k–10k';
  if (a < 15000) return '$10k–15k';
  if (a < 25000) return '$15k–25k';
  if (a < 50000) return '$25k–50k';
  if (a < 100000) return '$50k–100k';
  return '$100k+';
}

export function formatCurrency(amount) {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}