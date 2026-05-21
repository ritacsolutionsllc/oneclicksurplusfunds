// Centralized plan gating logic
export const PLAN_FREE = 'free';
export const STARTER_PLANS = ['starter_weekly', 'starter_monthly', 'starter_annual'];
export const PRO_PLANS = ['pro_monthly', 'pro_annual'];
export const PAID_PLANS = [...STARTER_PLANS, ...PRO_PLANS];
export const ACTIVE_CLAIM_STATUSES = ['open', 'in_progress', 'submitted'];

export const PLAN_LABELS = {
  free: 'Free',
  starter_weekly: 'Starter · Weekly',
  starter_monthly: 'Starter · Monthly',
  starter_annual: 'Starter · Annual',
  pro_monthly: 'Pro · Monthly',
  pro_annual: 'Pro · Annual',
};

// Stripe price IDs (test mode)
export const PLAN_PRICING = {
  starter_weekly: { price: 5, interval: 'week', label: 'Weekly', tier: 'starter', stripe_price_id: 'price_1TZfvfGjV1Qo4p4LRYkolVHt' },
  starter_monthly: { price: 15, interval: 'month', label: 'Monthly', tier: 'starter', stripe_price_id: 'price_1TZfvfGjV1Qo4p4L3RqM9vVV' },
  starter_annual: { price: 144, interval: 'year', label: 'Annual', tier: 'starter', savings: '20%', trial_days: 7, stripe_price_id: 'price_1TZfvfGjV1Qo4p4LhZL9QbBO' },
  pro_monthly: { price: 49, interval: 'month', label: 'Monthly', tier: 'pro', stripe_price_id: 'price_1TZfvfGjV1Qo4p4LrCo3kKyZ' },
  pro_annual: { price: 470.40, interval: 'year', label: 'Annual', tier: 'pro', savings: '20%', trial_days: 7, stripe_price_id: 'price_1TZfvfGjV1Qo4p4LVYaCt9JU' },
};

export function isStarter(plan) {
  return !!plan && plan.startsWith('starter_');
}

export function isPro(plan) {
  if (!plan) return false;
  return plan.startsWith('pro_');
}

export function isPaid(plan) {
  return isStarter(plan) || isPro(plan);
}

export function maxActiveClaims(plan) {
  if (isPro(plan)) return 1000;
  if (isStarter(plan)) return 5;
  return 2;
}

export function maxAlerts(plan) {
  if (isPro(plan)) return 50;
  if (isStarter(plan)) return 10;
  return 1;
}

export function maxVisibleLeads(plan) {
  if (isPro(plan)) return 5000;
  if (isStarter(plan)) return 1000;
  return 25;
}

// Demo county slugs available to free users
export const FREE_COUNTY_SLUGS = ['inyo-ca', 'alpine-ca', 'loving-tx'];

export function canAccessCounty(plan, countySlug) {
  if (isPaid(plan)) return true;
  return FREE_COUNTY_SLUGS.includes(countySlug);
}

// Schooling/lessons are Pro-only. Starter has no schooling access.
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