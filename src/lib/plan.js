// Centralized plan gating logic
export const PLAN_FREE = 'free';
export const STARTER_PLANS = ['starter_weekly', 'starter_monthly', 'starter_annual'];
export const PRO_PLANS = ['pro_monthly', 'pro_annual', 'lifetime_pro'];
export const AGENCY_PLANS = ['agency_monthly', 'agency_annual', 'agency_plus_monthly', 'agency_plus_annual', 'lifetime_agency'];
export const PAID_PLANS = [...STARTER_PLANS, ...PRO_PLANS, ...AGENCY_PLANS];
export const ACTIVE_CLAIM_STATUSES = ['open', 'in_progress', 'submitted'];

export const PLAN_LABELS = {
  free: 'Free',
  starter_weekly: 'Starter · Weekly',
  starter_monthly: 'Starter · Monthly',
  starter_annual: 'Starter · Annual',
  pro_monthly: 'Pro · Monthly',
  pro_annual: 'Pro · Annual',
  agency_monthly: 'Agency · Monthly',
  agency_annual: 'Agency · Annual',
  agency_plus_monthly: 'Agency Plus · Monthly',
  agency_plus_annual: 'Agency Plus · Annual',
  lifetime_pro: 'Pro · Lifetime',
  lifetime_agency: 'Agency · Lifetime',
};

// Display prices. Charged amounts live in base44/functions/createCheckoutSession (SUBSCRIPTION_CATALOG)
// and must match these. What each plan includes is described in src/lib/planCatalog.js. Subscriptions are charged via inline price_data.
export const PLAN_PRICING = {
  starter_monthly: { price: 49, interval: 'month', label: 'Monthly', tier: 'starter' },
  starter_annual: { price: 470, interval: 'year', label: 'Annual', tier: 'starter', savings: '20%' },
  pro_monthly: { price: 99, interval: 'month', label: 'Monthly', tier: 'pro' },
  pro_annual: { price: 950, interval: 'year', label: 'Annual', tier: 'pro', savings: '20%' },
  agency_monthly: { price: 249, interval: 'month', label: 'Monthly', tier: 'agency' },
  agency_annual: { price: 2390, interval: 'year', label: 'Annual', tier: 'agency', savings: '20%' },
  agency_plus_monthly: { price: 499, interval: 'month', label: 'Monthly', tier: 'agency_plus' },
  agency_plus_annual: { price: 4790, interval: 'year', label: 'Annual', tier: 'agency_plus', savings: '20%' },
  // Lifetime launch specials (one-time payments; offer expired 2026-07-05)
  lifetime_pro: { price: 149, interval: 'once', label: 'Lifetime', tier: 'pro', stripe_price_id: 'price_1ThF5oGjV1Qo4p4LTSgY7bU4' },
  lifetime_agency: { price: 249, interval: 'once', label: 'Lifetime', tier: 'agency', stripe_price_id: 'price_1ThF5oGjV1Qo4p4L0N1CrZKI' },
};

export function isStarter(plan) {
  return !!plan && plan.startsWith('starter_');
}

export function isPro(plan) {
  if (!plan) return false;
  return plan.startsWith('pro_') || plan === 'lifetime_pro';
}

export function isAgency(plan) {
  if (!plan) return false;
  return plan.startsWith('agency_') || plan === 'lifetime_agency';
}

/** Pro features are included in every Agency plan too. Use this for feature access, not isPro alone. */
export function hasProAccess(plan) {
  return isPro(plan) || isAgency(plan);
}

export function isPaid(plan) {
  return isStarter(plan) || isPro(plan) || isAgency(plan);
}

export function maxActiveClaims(plan) {
  if (hasProAccess(plan)) return 1000;
  if (isStarter(plan)) return 20;
  return 2;
}

export function maxAlerts(plan) {
  if (hasProAccess(plan)) return 50;
  if (isStarter(plan)) return 10;
  return 1;
}

export function maxVisibleLeads(plan) {
  if (hasProAccess(plan)) return 5000;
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
  return hasProAccess(plan);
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