import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronRight, BookOpen, FileText, DollarSign, Users, Shield, Zap, HelpCircle, CheckCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicNav from '@/components/public/PublicNav';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  {
    id: 'getting-started',
    label: 'Getting Started',
    icon: Zap,
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
    articles: [
      {
        q: 'What is OneClickSurplusFunds?',
        a: 'OneClickSurplusFunds is a professional surplus funds recovery platform built for claim filers, recovery businesses, and attorneys. It provides AI-powered lead discovery, OSINT skip tracing, county playbooks, claim tracking, document automation, and outreach tools — all in one place. It is not a government website and is not affiliated with any state treasury.',
      },
      {
        q: 'How do I get started?',
        a: 'Start by creating a free account at oneclicksurplusfunds.com/register. The free plan lets you explore demo counties, view sample leads (masked), and access educational content. When ready, upgrade to Starter ($49/mo) to unlock live county data, claim tracking, and your document vault.',
      },
      {
        q: 'Do I need any special license or certification?',
        a: 'Requirements vary by state. Some states allow any individual to file a claim on behalf of another person for a fee (as an "heir finder" or "finder"), while others restrict this activity to licensed attorneys or require a specific contract. We strongly recommend reviewing your state\'s laws before taking fees. Our County Playbooks include state-specific notes on this topic.',
      },
      {
        q: 'What types of surplus funds does the platform cover?',
        a: 'The platform primarily covers: (1) Tax sale excess proceeds — funds left over after a county tax sale that exceeded the tax debt, (2) Mortgage foreclosure surplus — funds left after a foreclosure sale pays off the mortgage, (3) Unclaimed property — dormant accounts, insurance proceeds, and similar held by state treasuries. Each claim type has different rules, forms, and deadlines.',
      },
      {
        q: 'Can I use the platform to search for leads myself without the paid plan?',
        a: 'Free accounts can view a masked preview of leads in demo counties. To access real leads across all available states and counties, you need at minimum a Starter plan. The state directory at /states links to all official free government portals — those are always free to use directly.',
      },
    ],
  },
  {
    id: 'plans-billing',
    label: 'Plans & Billing',
    icon: DollarSign,
    color: 'text-green-500',
    bg: 'bg-green-500/10',
    articles: [
      {
        q: 'What are the plan tiers?',
        a: 'Free: Demo access, masked leads, educational content. Starter ($49/mo): 20 active claims, full 47-state database, claim tracking, templates, doc vault (50 docs). Pro ($99/mo): Unlimited claims, OSINT/skip tracing, outreach playbooks, Pro Hub, AI lead scoring, deal marketplace, priority support. Agency ($249/mo): Everything in Pro + 5 team seats, team workspace, bulk enrichment queue, white-label claimant portal, dedicated Slack support. Agency Plus ($499/mo): Everything in Agency + up to 15 team seats, a done-with-you onboarding session, and priority same-day support.',
      },
      {
        q: 'What is the difference between Starter and Pro?',
        a: 'Starter is for individuals who are just getting started filing claims — it covers the core claim tracking, county database access, and document tools for up to 20 active claims. Pro is for active recovery businesses and serious filers — it adds unlimited claims, AI-powered OSINT research, skip tracing, outreach automation, the Pro Hub resource library, and deal sharing with other operators.',
      },
      {
        q: 'Can I cancel or change my plan at any time?',
        a: 'Yes. All plans are billed through Stripe and you can upgrade, downgrade, or cancel at any time from the Billing page in your account. If you cancel, your access continues until the end of your current billing period.',
      },
      {
        q: 'Is there a free trial?',
        a: 'Yes, most paid plans include a free trial period. Check the current offer on the Pricing page. The free account is available indefinitely with limited access.',
      },
      {
        q: 'What payment methods are accepted?',
        a: 'All major credit and debit cards (Visa, Mastercard, Amex, Discover) via Stripe. ACH bank transfers may be available for Agency plans — contact support.',
      },
      {
        q: 'Are there discounts for annual billing?',
        a: 'Yes — annual billing plans are available at a significant discount (approximately 20% off). These are shown on the Pricing page. For Agency teams or large volume, contact us for a custom quote.',
      },
    ],
  },
  {
    id: 'claims-workflow',
    label: 'Claims & Workflow',
    icon: FileText,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
    articles: [
      {
        q: 'How do I create a new claim?',
        a: 'From your Workspace, click "New Claim." The claim wizard walks you through entering the property address, owner name, county, surplus amount, and claimant information. You can also convert a lead directly into a claim from the Lead Finder.',
      },
      {
        q: 'What is the claim lifecycle / stages?',
        a: 'Claims move through these stages: New Intake → Claimant Qualified → County Selected → Requirements Generated → Docs In Progress → Docs Ready → Packet Generated → Sent for Signature → Ready to Submit → Submitted to County → County Review → Approved/Denied → Payment Pending → Paid. You can manually advance stages or use the checklist-driven workflow.',
      },
      {
        q: 'How does the Packet Generator work?',
        a: 'The Packet Generator (Pro+) automatically assembles a county-specific claim packet based on the county\'s rules, your claimant\'s profile, and the claim type. It pulls the correct forms, generates a cover letter, fee agreement, and checklist of required documents. You can download the full packet as a PDF or send for e-signature.',
      },
      {
        q: 'How do I track deadlines?',
        a: 'Every claim has a deadline field. The system automatically flags approaching deadlines with color-coded alerts in your Workspace and Dashboard. The Calendar view (Pro+) shows all upcoming deadlines in a monthly/weekly view. You can also set automated reminders via the Reminders panel in each claim.',
      },
      {
        q: 'Can I manage multiple claimants per claim?',
        a: 'Yes. Each claim has a Claimant panel where you can record the primary claimant and any co-claimants (heirs, estate reps, trustees, lienholders). The system automatically adjusts document requirements based on claimant role.',
      },
      {
        q: 'How does the document vault work?',
        a: 'Each claim has a Documents panel where you can upload, organize, and track the status of all required documents. The system uses OCR to auto-classify uploaded documents and flags missing or unverified items. Starter accounts get 50 document slots; Pro and Agency have unlimited document storage.',
      },
      {
        q: 'What is the Submission Ops center?',
        a: 'Submission Ops (Pro+) is the mailing and submission tracking dashboard. It tracks certified mail tracking numbers, return receipt status, county acknowledgments, and deficiency notices for every submitted packet. It also manages resubmissions when a county requests corrections.',
      },
    ],
  },
  {
    id: 'leads-research',
    label: 'Leads & Research',
    icon: Search,
    color: 'text-orange-500',
    bg: 'bg-orange-500/10',
    articles: [
      {
        q: 'Where does the lead data come from?',
        a: 'Leads are sourced from official county tax sale records, foreclosure auction results, and state surplus databases. The platform automatically ingests, normalizes, and scores this data. All underlying source data is public record; the value we add is aggregation, normalization, scoring, and research tooling on top of it.',
      },
      {
        q: 'How is AI lead scoring calculated?',
        a: 'The AI scoring model evaluates: surplus amount size, county difficulty/ease rating, deadline urgency, property type, number of competing filers, and data quality. Higher scores indicate leads with a better combination of size and recoverability. This is a research aid — always verify the underlying data independently.',
      },
      {
        q: 'What is OSINT / skip tracing?',
        a: 'OSINT (Open Source Intelligence) research helps you find current contact information for property owners when their address is outdated. The Research Lab (Pro+) queries public records, property ownership data, business filings, and identity databases to help locate claimants. This is a research tool — never use it to harass or stalk individuals.',
      },
      {
        q: 'What is the Lead Enrichment queue?',
        a: 'The Enrichment queue (Pro+) lets you batch-enrich multiple leads at once — pulling current owner contact data, property details, and skip trace results. You set the enrichment criteria, add leads to the queue, and the system processes them. Results are stored in each lead\'s enrichment record.',
      },
      {
        q: 'What is the Fresh Leads feed?',
        a: 'Fresh Leads (Starter+) shows newly ingested leads from the past 7 days, sorted by recency. This is useful for staying on top of new county sale results as they come in. New leads are typically added within 1–3 business days of a county posting results.',
      },
    ],
  },
  {
    id: 'counties-rules',
    label: 'Counties & Rules',
    icon: BookOpen,
    color: 'text-teal-500',
    bg: 'bg-teal-500/10',
    articles: [
      {
        q: 'How many counties does the platform cover?',
        a: 'Coverage is growing and varies by state and county. Live lead data comes from verified official county sources in a growing set of states; some counties publish no digital list at all. The State Directory (/states) shows coverage by state.',
      },
      {
        q: 'What are County Playbooks?',
        a: 'County Playbooks (Pro+) are detailed, operator-written guides for filing in specific counties. Each playbook covers: exact forms required, filing office details, deadlines, common pitfalls, fee caps, notarization requirements, mailing instructions, and pro tips from successful filers. They are kept updated as county rules change.',
      },
      {
        q: 'How does the Rule Engine work?',
        a: 'The Rule Engine powers automatic document requirement generation. When you create a claim for a specific county and claimant type, the engine evaluates all applicable rules for that county and generates a tailored checklist of required documents, forms, and instructions. This ensures you never miss a county-specific requirement.',
      },
      {
        q: 'How do I know if a county form is current?',
        a: 'Each county form in the system has a verification status and last-verified date. The County Monitor system automatically checks official county websites for form changes and flags stale or broken links. Forms marked "Verified Current" have been manually confirmed by our team within the past 90 days.',
      },
      {
        q: 'What is the fee cap?',
        a: 'Many states limit the percentage fee a finder can charge for recovering surplus funds — often between 10–25% depending on the state and amount. Each county record in the platform shows the applicable fee cap. Always confirm the current cap with the county or a local attorney before signing fee agreements.',
      },
    ],
  },
  {
    id: 'agency-teams',
    label: 'Agency & Teams',
    icon: Users,
    color: 'text-pink-500',
    bg: 'bg-pink-500/10',
    articles: [
      {
        q: 'What is the Agency plan designed for?',
        a: 'The Agency plan ($249/mo) is built for recovery businesses with multiple team members. It includes 5 team seats, a shared team workspace where all members can see and work on the same claims, a bulk enrichment queue, white-label claimant portal links, and dedicated Slack support from our team.',
      },
      {
        q: 'How do team seats work?',
        a: 'The Agency admin invites team members via email. Each invited user gets their own login and can access the shared team workspace. Permissions are role-based — admins can see and manage all team claims; members see only claims assigned to them or the shared workspace. Data is scoped to your team and never shared with other organizations.',
      },
      {
        q: 'What is the white-label claimant portal?',
        a: 'The claimant portal is a read-only status link you can send to your clients (claimants) so they can check the status of their claim without needing an account. Agency plans can customize this portal with their business name. The portal never exposes other clients\' data — each link is unique and token-protected.',
      },
      {
        q: 'Can I add more than 5 team seats?',
        a: 'The standard Agency plan includes 5 seats. Agency Plus ($499/mo) includes up to 15 seats. For more than 15, contact us at support@oneclickit.online for custom pricing.',
      },
    ],
  },
  {
    id: 'security-legal',
    label: 'Security & Legal',
    icon: Shield,
    color: 'text-red-500',
    bg: 'bg-red-500/10',
    articles: [
      {
        q: 'Is my data secure?',
        a: 'Yes. All data is encrypted in transit (TLS 1.3) and at rest. Each user can only access their own claims and data — our row-level security model enforces strict data isolation between accounts. Agency teams share data within their team only. We do not sell or share user data with third parties.',
      },
      {
        q: 'Is OneClickSurplusFunds a government website?',
        a: 'No. We are a private software company. We are not affiliated with any government agency, state treasury, county, or court. We do not hold, disburse, or verify surplus funds directly — we provide research and workflow tools to help professionals file claims with the appropriate government agencies.',
      },
      {
        q: 'Is this legal advice?',
        a: 'No. Nothing on this platform constitutes legal advice. County rules, state laws, and fee regulations vary and change frequently. Always consult a licensed attorney in your state before taking fees or filing claims on behalf of others, especially in states with strict "heir finder" regulations.',
      },
      {
        q: 'How is claimant personal information protected?',
        a: 'Claimant data (names, addresses, SSN fragments) stored in the platform is accessible only to the user who created the claim record and, for Agency plans, their team. We apply field-level encryption for sensitive fields and enforce strict access control on all data queries.',
      },
      {
        q: 'What happens to my data if I cancel?',
        a: 'Your data is retained for 90 days after cancellation, during which you can export your claims and documents. After 90 days, data is permanently deleted from our systems. We recommend exporting a full backup before canceling.',
      },
    ],
  },
];

export default function KnowledgeBase() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('getting-started');

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return CATEGORIES;
    const q = search.toLowerCase();
    return CATEGORIES.map(cat => ({
      ...cat,
      articles: cat.articles.filter(a => a.q.toLowerCase().includes(q) || a.a.toLowerCase().includes(q)),
    })).filter(cat => cat.articles.length > 0);
  }, [search]);

  const isSearching = search.trim().length > 0;
  const totalResults = filteredCategories.reduce((acc, c) => acc + c.articles.length, 0);

  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      {/* Hero */}
      <div className="bg-hero-gradient border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-primary mb-4">
            <HelpCircle className="w-3.5 h-3.5" />
            Help Center
          </div>
          <h1 className="font-display text-4xl lg:text-5xl text-foreground mb-4">
            How can we help you?
          </h1>
          <p className="text-muted-foreground text-lg mb-8">
            Everything you need to know about surplus funds recovery and using OneClickSurplusFunds.
          </p>
          <Link to="/county-guides" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mb-6">
            Browse county-by-county claim guides <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/county-guides" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mb-6">
            Browse county-by-county claim guides <ArrowRight className="w-4 h-4" />
          </Link>
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search articles… e.g. 'deadlines', 'packet generator', 'fee cap'"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-11 h-12 text-base bg-card border-border"
            />
          </div>
          {isSearching && (
            <p className="text-sm text-muted-foreground mt-3">
              {totalResults} result{totalResults !== 1 ? 's' : ''} for "{search}"
            </p>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12">
        {isSearching ? (
          /* Search results — flat list across all categories */
          <div className="max-w-3xl mx-auto space-y-4">
            {filteredCategories.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <HelpCircle className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-lg font-medium">No articles found</p>
                <p className="text-sm mt-1">Try different keywords, or <a href="mailto:support@oneclickit.online" className="text-primary underline">contact support</a>.</p>
              </div>
            ) : (
              filteredCategories.map(cat => (
                <div key={cat.id}>
                  <div className={cn('inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest mb-3 px-2 py-1 rounded-md', cat.bg, cat.color)}>
                    <cat.icon className="w-3.5 h-3.5" />
                    {cat.label}
                  </div>
                  <Accordion type="multiple" className="space-y-2">
                    {cat.articles.map((a, i) => (
                      <AccordionItem key={i} value={`${cat.id}-${i}`} className="border border-border rounded-xl px-4 bg-card">
                        <AccordionTrigger className="text-left font-medium text-foreground hover:no-underline text-sm">
                          {a.q}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground leading-relaxed text-sm">
                          {a.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Normal browseable layout */
          <div className="flex gap-8 lg:gap-12">
            {/* Sidebar */}
            <aside className="hidden lg:block w-56 shrink-0">
              <div className="sticky top-24 space-y-1">
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-semibold px-3 mb-3">Categories</p>
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-left transition-colors',
                      activeCategory === cat.id
                        ? 'bg-secondary text-foreground font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    )}
                  >
                    <cat.icon className={cn('w-4 h-4 shrink-0', activeCategory === cat.id ? cat.color : '')} />
                    {cat.label}
                    <span className="ml-auto text-[10px] text-muted-foreground">
                      {cat.articles.length}
                    </span>
                  </button>
                ))}
              </div>
            </aside>

            {/* Mobile category pills */}
            <div className="lg:hidden w-full mb-6 flex gap-2 overflow-x-auto pb-1 -mx-6 px-6">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={cn(
                    'shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                    activeCategory === cat.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border text-muted-foreground hover:text-foreground'
                  )}
                >
                  <cat.icon className="w-3 h-3" />
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Articles */}
            <div className="flex-1 min-w-0">
              {CATEGORIES.filter(c => c.id === activeCategory).map(cat => (
                <div key={cat.id}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', cat.bg)}>
                      <cat.icon className={cn('w-5 h-5', cat.color)} />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl text-foreground">{cat.label}</h2>
                      <p className="text-sm text-muted-foreground">{cat.articles.length} articles</p>
                    </div>
                  </div>
                  <Accordion type="multiple" className="space-y-3">
                    {cat.articles.map((a, i) => (
                      <AccordionItem key={i} value={`item-${i}`} className="border border-border rounded-xl px-4 bg-card">
                        <AccordionTrigger className="text-left font-medium text-foreground hover:no-underline">
                          {a.q}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground leading-relaxed">
                          {a.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              ))}

              {/* Still need help */}
              <div className="mt-12 rounded-2xl border border-border bg-card p-8 text-center">
                <CheckCircle className="w-8 h-8 text-primary mx-auto mb-3" />
                <h3 className="font-display text-xl mb-2">Still have questions?</h3>
                <p className="text-muted-foreground text-sm mb-5">
                  Our support team is available via live chat or email — typically responds within a few hours.
                </p>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <a
                    href="mailto:support@oneclickit.online"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
                  >
                    Email Support <ArrowRight className="w-4 h-4" />
                  </a>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors"
                  >
                    Contact Page
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}