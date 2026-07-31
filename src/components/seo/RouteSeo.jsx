import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'https://oneclicksurplusfunds.com';
const BRAND = 'OneClickSurplusFunds';

// Route-by-route SEO metadata for every PUBLIC page.
// Any route NOT listed here (and not matching a public prefix) is treated as
// app/internal and gets a noindex robots tag + generic title.
const PUBLIC_META = {
  '/': {
    title: `Surplus Funds Recovery Software for Agents & Teams | ${BRAND}`,
    description: 'The AI-first operating system for surplus funds recovery. Find tax sale overage leads, verify claimability, contact owners, generate claim packets, and track recoveries in one platform.',
  },
  '/how-it-works': {
    title: `How Surplus Funds Recovery Works — From Lead to Payout | ${BRAND}`,
    description: 'See how excess proceeds claims work end to end: find leads, research and verify owners, run outreach, generate county-specific claim packets, and track submissions to payout.',
  },
  '/pricing': {
    title: `Surplus Funds Software Pricing — Starter, Pro & Agency Plans | ${BRAND}`,
    description: 'Transparent pricing for surplus funds recovery software. Compare Starter, Pro, and Agency plans: lead discovery, skip tracing, claim packet generation, and submission tracking.',
  },
  '/states': {
    title: `Surplus Funds by State — Excess Proceeds Directory | ${BRAND}`,
    description: 'Browse surplus funds and tax sale overages rules by state: who can claim, typical filing offices, deadlines, and county variations. Links to county-level claim guidance.',
  },
  '/about': {
    title: `About ${BRAND} — Built for Surplus Recovery Operators`,
    description: 'Why we built the operating system for surplus funds recovery: county-specific rules, claim packet generation, owner outreach, and submission tracking for professional claim filers.',
  },
  '/contact': {
    title: `Contact ${BRAND} — Support for Surplus Recovery Professionals`,
    description: 'Questions about surplus funds recovery software, plans, or claim workflows? Contact the OneClickSurplusFunds team.',
  },
  '/trust': {
    title: `Trust & Security | ${BRAND}`,
    description: 'How OneClickSurplusFunds protects claim data, claimant information, and enrichment records for surplus funds recovery professionals.',
  },
  '/signup': {
    title: `Start Free — Surplus Funds Recovery Software | ${BRAND}`,
    description: 'Create your free account and start recovering surplus funds: lead discovery, county rules, claim packets, and recovery tracking. No credit card required.',
  },
  '/login': {
    title: `Log In | ${BRAND}`,
    description: 'Log in to your OneClickSurplusFunds workspace to manage surplus funds leads, claims, outreach, and recoveries.',
  },
  '/register': {
    title: `Create Your Account — Surplus Funds Recovery Platform | ${BRAND}`,
    description: 'Register for OneClickSurplusFunds and get lead discovery, claim tracking, owner outreach, and county-specific claim packet generation in one place.',
  },
  '/forgot-password': {
    title: `Reset Your Password | ${BRAND}`,
    description: 'Reset your OneClickSurplusFunds account password to get back to your surplus funds recovery workspace.',
  },
  '/reset-password': {
    title: `Choose a New Password | ${BRAND}`,
    description: 'Set a new password for your OneClickSurplusFunds account.',
  },
  '/glossary': {
    title: `Surplus Funds Glossary — Excess Proceeds & Overages Terms | ${BRAND}`,
    description: 'Plain-English definitions of surplus funds, excess proceeds, tax sale overages, claim packets, assignment agreements, skip tracing, and more.',
  },
  '/knowledge-base': {
    title: `Surplus Funds Knowledge Base — Guides & How-Tos | ${BRAND}`,
    description: 'Educational guides on surplus funds recovery: claim lifecycles, documentation, state and county rules, owner outreach, agreements, and submission workflows.',
  },
  '/tools/calculator': {
    title: `Surplus Funds Calculator — Estimate Excess Proceeds | ${BRAND}`,
    description: 'Free surplus funds calculator: estimate excess proceeds from a tax sale or foreclosure and see what a recovery could be worth before you file a claim.',
  },
  '/tools/payoff': {
    title: `Payoff Calculator — Estimate Surplus After Liens | ${BRAND}`,
    description: 'Estimate the remaining surplus after mortgage payoff, liens, and fees with this free payoff calculator for surplus funds recovery.',
  },
  '/top-surplus-leads-today': {
    title: `Top Surplus Funds Leads Today — Fresh Excess Proceeds | ${BRAND}`,
    description: "Today's highest-value surplus funds and tax sale overage leads, updated from county records. See amounts, counties, and claim deadlines.",
  },
  '/best-surplus-counties': {
    title: `Best Counties for Surplus Funds Recovery | ${BRAND}`,
    description: 'Which counties produce the most claimable surplus funds? Rankings by volume, average amount, and filing difficulty for recovery professionals.',
  },
  '/outreach-scripts': {
    title: `Owner Outreach Scripts for Surplus Funds Recovery | ${BRAND}`,
    description: 'Proven call, letter, and email scripts for contacting property owners about surplus funds and excess proceeds claims — organized by funnel stage.',
  },
};

// Public dynamic route prefixes → templated metadata from the slug
const PUBLIC_PREFIXES = [
  {
    prefix: '/county/',
    meta: (slug) => ({
      title: `${slugToName(slug)} Surplus Funds & Excess Proceeds | ${BRAND}`,
      description: `Surplus funds and tax sale overages in ${slugToName(slug)}: current claimable amounts, filing process, deadlines, and claim forms.`,
    }),
  },
  {
    prefix: '/surplus-funds/',
    meta: (slug) => ({
      title: `${slugToName(slug)} Surplus Funds — How to Claim Excess Proceeds | ${BRAND}`,
      description: `How surplus funds and excess proceeds claims work in ${slugToName(slug)}: who can claim, filing offices, deadlines, and county-by-county guidance.`,
    }),
  },
  // Tokenized public utility pages — reachable but not indexable
  { prefix: '/sign/', meta: () => ({ title: `Sign Agreement | ${BRAND}`, description: 'Review and sign your agreement securely.', noindex: true }) },
  { prefix: '/portal', meta: () => ({ title: `Claim Status Portal | ${BRAND}`, description: 'Check the status of your surplus funds claim.', noindex: true }) },
];

function slugToName(slug) {
  return (slug || '')
    .split('-')
    .map((w) => (w.length === 2 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function resolveMeta(pathname) {
  if (PUBLIC_META[pathname]) return { ...PUBLIC_META[pathname], indexable: true };
  for (const { prefix, meta } of PUBLIC_PREFIXES) {
    if (pathname.startsWith(prefix)) {
      const slug = pathname.slice(prefix.length).split('/')[0];
      const m = meta(slug);
      return { ...m, indexable: !m.noindex };
    }
  }
  // App / internal / admin routes: generic title, never indexed
  return {
    title: BRAND,
    description: 'The professional surplus funds recovery platform. Track claims, enrich leads, and close deals faster with AI-powered research tools.',
    indexable: false,
  };
}

export default function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = resolveMeta(pathname);
    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', SITE + pathname);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'robots', meta.indexable ? 'index, follow' : 'noindex, nofollow');
    upsertCanonical(SITE + pathname);
  }, [pathname]);

  return null;
}