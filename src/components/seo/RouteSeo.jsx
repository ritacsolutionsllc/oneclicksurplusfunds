import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'https://surplusclickit.com';
const BRAND = 'OneClickSurplusFunds';

// Route-by-route SEO metadata for every PUBLIC page.
// Any route NOT listed here (and not matching a public prefix) is treated as
// app/internal and gets a noindex robots tag + generic title.
const PUBLIC_META = {
  '/': {
    title: 'OneClick Surplus Funds | Find Unclaimed Property & Surplus Funds',
    description: 'OneClick Surplus Funds — find unclaimed property and surplus funds owed to you or your business, with guided claim tracking and document support.',
  },
  '/how-it-works': {
    title: `How It Works — From Lead to Payout in One Platform | ${BRAND}`,
    description: 'See how OneClickSurplusFunds finds surplus funds leads, skip-traces claimants, generates claim packets, and tracks every case to payout. Built for recovery specialists.',
  },
  '/pricing': {
    title: `Pricing — Surplus Funds Recovery Software Plans | ${BRAND}`,
    description: 'Simple pricing for solo operators and recovery teams. Leads, CRM, AI research, and claim packet generator included. No contracts. See plans and start free.',
  },
  '/states': {
    title: 'Surplus Funds by State — Claim Deadlines, Statutes & County Directory',
    description: 'Surplus funds recovery rules, claim deadlines, and county contact info by state. Find where excess proceeds are held and how to file a claim in your state.',
  },
  '/leads': {
    title: 'Fresh Surplus Funds Leads — Tax Sale & Foreclosure Overages Nationwide',
    description: 'Skip-traced surplus funds leads updated daily. Search by state, county, and overage amount. Tax sale overages, foreclosure excess proceeds, and mortgage surplus.',
    noindex: true, // authenticated app route — meta shown in tab/social, never indexed
  },
  '/portal': {
    title: "Claimant Portal — Check If You're Owed Surplus Funds After Foreclosure",
    description: "Free portal for homeowners. Check if you're owed surplus funds from a tax sale or foreclosure, understand your rights, and connect with a licensed recovery specialist.",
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
    title: 'Surplus Funds Glossary — Terms Every Recovery Specialist Should Know',
    description: 'Plain-English definitions for surplus funds, excess proceeds, tax overages, skip tracing, redemption periods, and every term used in the recovery industry.',
  },
  '/county-guides': {
    title: `County Surplus Funds Claim Guides — Deadlines, Forms & Difficulty | ${BRAND}`,
    description: 'Step-by-step surplus funds claim guides by county: claim deadlines, statutes, required documents, third-party filing rules and official forms, each with cited official sources.',
  },
  '/knowledge-base': {
    title: `Surplus Funds Knowledge Base — Guides & How-Tos | ${BRAND}`,
    description: 'Educational guides on surplus funds recovery: claim lifecycles, documentation, state and county rules, owner outreach, agreements, and submission workflows.',
  },
  '/tools/calculator': {
    title: 'Surplus Funds Calculator — Estimate Overage on a Tax Sale or Foreclosure',
    description: 'Free calculator. Enter sale price, liens, and fees to estimate the surplus available to the former owner. Built for recovery agents and homeowners.',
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
  '/property-search': {
    title: `Property & Owner Lookup | ${BRAND}`,
    description: 'Verify property ownership and pull public assessor records by address or parcel ID before filing a surplus funds claim.',
    noindex: true, // Pro tool — not for search indexing
  },
  '/privacy': {
    title: `Privacy Policy | ${BRAND}`,
    description: `How ${BRAND} collects, uses, and protects your personal information and claim data, and the choices you have over your data.`,
  },
  '/terms': {
    title: `Terms of Service | ${BRAND}`,
    description: `The terms for using ${BRAND}, including your responsibilities, surplus funds recovery rules, payments, and disclaimers.`,
  },
  '/book': {
    title: 'Surplus Funds Secrets | Find and Recover Unclaimed Money',
    description: 'Learn how to locate, research, and recover surplus funds with our complete step-by-step guide. Download instantly and start today.',
  },
  '/book/thank-you': {
    title: `Your Download | ${BRAND}`,
    description: 'Download your copy of Surplus Funds Secrets.',
    noindex: true,
  },
  '/find-funds': {
    title: `Check If You're Owed Surplus Funds — Free Parcel Lookup | ${BRAND}`,
    description: 'Enter your parcel ID to instantly check for pending surplus funds from a tax sale or foreclosure. Free, secure, no obligation. See your eligible amount and claim deadline.',
  },
};

// Public dynamic route prefixes → templated metadata from the slug
const PUBLIC_PREFIXES = [
  // /county/:slug serves the same CountySurplusPage as /surplus-funds/:slug, so
  // canonicalize county content under /surplus-funds/:slug to avoid duplicates.
  {
    prefix: '/county/',
    meta: (slug) => ({ ...geoMeta(slug), canonical: `${SITE}/surplus-funds/${slug}` }),
  },
  {
    prefix: '/surplus-funds/',
    meta: (slug) => geoMeta(slug),
  },
  {
    prefix: '/county-guides/',
    meta: (slug) => {
      const m = (slug || '').match(/^(.+)-([a-z]{2})$/i);
      const place = m ? `${titleCaseWords(m[1]).replace(/\s+County$/i, '')} County, ${m[2].toUpperCase()}` : titleCaseWords(slug);
      return {
        title: `${place} Surplus Funds Claim Guide — Deadline, Forms & Steps | ${BRAND}`,
        description: `How to claim surplus funds in ${place}: claim deadline, statute, required documents, fees, third-party filing rules and the official claim form, with cited sources.`,
      };
    },
  },
  // Tokenized public utility pages — reachable but not indexable
  { prefix: '/sign/', meta: () => ({ title: `Sign Agreement | ${BRAND}`, description: 'Review and sign your agreement securely.', noindex: true }) },
];

function slugToName(slug) {
  return (slug || '')
    .split('-')
    .map((w) => (w.length === 2 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function titleCaseWords(s) {
  return (s || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// "miami-dade-fl" → county (ends with 2-letter state); "california" → state.
// County slugs get "{County} County, {ST}" titles; state slugs get the full state name.
function geoMeta(slug) {
  // Template/demo rows (e.g. tpl-starter-county) must never be indexed.
  if (/^(tpl-|demo-)/i.test(slug || '')) {
    return { title: BRAND, description: 'Surplus funds recovery platform.', noindex: true };
  }
  const m = (slug || '').match(/^(.+)-([a-z]{2})$/i);
  if (m) {
    const countyName = titleCaseWords(m[1]).replace(/\s+County$/i, '');
    const stateCode = m[2].toUpperCase();
    const place = `${countyName} County, ${stateCode}`;
    return {
      title: `${place} Surplus Funds & Excess Proceeds (2026) | ${BRAND}`,
      description: `Find unclaimed surplus funds and tax sale overages in ${place}. Current claimable amounts, filing deadlines, claim forms, and how to recover excess proceeds in ${countyName} County.`,
    };
  }
  const stateName = titleCaseWords(slug);
  return {
    title: `${stateName} Surplus Funds Recovery — Excess Proceeds by County (2026) | ${BRAND}`,
    description: `How to claim surplus funds in ${stateName}. Browse every county, claim deadlines, relevant statutes, county contact info, and current excess proceeds from tax sales and foreclosures.`,
  };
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
  if (PUBLIC_META[pathname]) {
    const m = PUBLIC_META[pathname];
    return { ...m, indexable: !m.noindex };
  }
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
    upsertCanonical(meta.canonical || (SITE + pathname));
  }, [pathname]);

  return null;
}