import { PLAN_PRICING, formatCurrency } from '@/lib/plan';

// The one description of what each plan is and includes. Pricing, Upgrade, onboarding, the homepage
// preview and the knowledge base all read from here, so a plan can't be described two ways.
//
// Keep features in step with what the app enforces: route gates in src/App.jsx (PlanGate), limits in
// src/lib/plan.js, and the row-level security on each entity. Prices come from PLAN_PRICING, and the
// amounts charged live in base44/functions/createCheckoutSession.
export const PLAN_CATALOG = [
  {
    id: 'free',
    name: 'Free',
    keys: null,
    best: 'Exploring the product and the process',
    blurb: 'Track 2 claims and explore the workflow.',
    highlights: ['Up to 2 active claims', 'Claims pipeline', 'County claim guides'],
    features: [
      'Masked lead preview',
      'Up to 2 active claims',
      'Drag-and-drop claims pipeline',
      'Performance dashboard',
      'Document tracking basics',
      'County claim guides, state directory & glossary',
    ],
    cta: 'Start Free',
  },
  {
    id: 'starter',
    name: 'Starter',
    keys: { monthly: 'starter_monthly', annual: 'starter_annual' },
    best: 'Solo operators working their first cases',
    blurb: 'The full lead database, 20 active claims and document tools.',
    highlights: ['Full lead database', 'Up to 20 active claims', 'Document vault'],
    features: [
      'Full surplus lead database for covered counties',
      'Up to 20 active claims',
      'Claim tracking & task pipeline',
      'Document vault (50 docs)',
      'Core claim & outreach templates',
      'County research tracker',
      'Email support',
    ],
    cta: 'Choose Starter',
  },
  {
    id: 'pro',
    name: 'Pro',
    keys: { monthly: 'pro_monthly', annual: 'pro_annual' },
    best: 'Active recovery businesses',
    blurb: 'Unlimited claims, research tools, outreach and training.',
    highlights: ['Unlimited active claims', 'Research & skip tracing', 'Outreach & e-signatures'],
    popular: true,
    features: [
      'Everything in Starter',
      'Unlimited active claims',
      'Lead scoring & OSINT lab',
      'Skip tracing & bulk enrichment queue',
      'Outreach with e-signature agreements',
      'Lesson tracks & county playbooks',
      'Deal Marketplace & deal sharing',
      'Calendar & deadline tracking',
      'Pro Info Hub & priority support',
    ],
    cta: 'Choose Pro',
  },
  {
    id: 'agency',
    name: 'Agency',
    keys: { monthly: 'agency_monthly', annual: 'agency_annual' },
    best: 'Teams sharing one pipeline',
    blurb: 'Everything in Pro for up to 5 people.',
    highlights: ['Everything in Pro', 'Up to 5 team seats', 'Shared team workspace'],
    features: [
      'Everything in Pro',
      'Up to 5 team seats',
      'Shared team workspace & chat',
      'Teammate roles & permissions',
      'Dedicated support',
    ],
    cta: 'Choose Agency',
  },
  {
    id: 'agency_plus',
    name: 'Agency Plus',
    keys: { monthly: 'agency_plus_monthly', annual: 'agency_plus_annual' },
    best: 'Larger teams that want hands-on setup',
    blurb: 'Everything in Agency for up to 15 people, with guided setup.',
    highlights: ['Everything in Agency', 'Up to 15 team seats', 'Guided onboarding session'],
    features: [
      'Everything in Agency',
      'Up to 15 team seats',
      'Done-with-you onboarding session',
      'Priority same-day support',
    ],
    cta: 'Choose Agency Plus',
  },
];

export const TRIAL_LABEL = '7-day free trial';

export function getPlan(id) {
  return PLAN_CATALOG.find((p) => p.id === id);
}

/** Checkout key for a plan and billing period, or null for Free. */
export function planKeyFor(plan, billing) {
  return plan.keys?.[billing] ?? null;
}

/** Formatted price for a plan and billing period, e.g. "$2,390". */
export function planPrice(plan, billing = 'monthly') {
  const key = planKeyFor(plan, billing);
  return formatCurrency(key ? PLAN_PRICING[key].price : 0);
}

/** One-line plan summary used in help articles, e.g. "Pro ($99/mo): …". */
export function planSummary(id) {
  const plan = getPlan(id);
  const price = plan.keys ? ` (${planPrice(plan)}/mo)` : '';
  return `${plan.name}${price}: ${plan.features.join(', ')}.`;
}
