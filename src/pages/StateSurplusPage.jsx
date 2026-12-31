import { SITE_URL } from '@/lib/brand';
import { publicCounties, countyLabel } from '@/lib/publicCounties';
import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, MapPin, DollarSign, Loader2 } from 'lucide-react';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';
import { trackSeoEvent } from '@/lib/seoTracking';
import { jsonForScript } from '@/lib/jsonLd';

const STATE_NAMES = {
  ca: 'California', fl: 'Florida', tx: 'Texas', az: 'Arizona', ga: 'Georgia',
  il: 'Illinois', nc: 'North Carolina', oh: 'Ohio', pa: 'Pennsylvania', nj: 'New Jersey',
  nv: 'Nevada', co: 'Colorado', mi: 'Michigan', tn: 'Tennessee', wa: 'Washington',
  or: 'Oregon', va: 'Virginia', sc: 'South Carolina', mo: 'Missouri', mn: 'Minnesota',
};

const STATE_SLUG_MAP = {
  california: 'ca', florida: 'fl', texas: 'tx', arizona: 'az', georgia: 'ga',
  illinois: 'il', 'north-carolina': 'nc', ohio: 'oh', pennsylvania: 'pa', 'new-jersey': 'nj',
  nevada: 'nv', colorado: 'co', michigan: 'mi', tennessee: 'tn', washington: 'wa',
  oregon: 'or', virginia: 'va', 'south-carolina': 'sc', missouri: 'mo', minnesota: 'mn',
};

export default function StateSurplusPage() {
  const { slug } = useParams();

  // Detect if this is a state slug (no trailing state code like "-ca")
  const stateCode = STATE_SLUG_MAP[slug] || null;
  const stateName = stateCode ? STATE_NAMES[stateCode] : null;
  const stateUpper = stateCode?.toUpperCase() || slug?.toUpperCase();

  useEffect(() => { trackSeoEvent(`/surplus-funds/${slug}`); }, [slug]);

  const { data: counties = [], isLoading } = useQuery({
    queryKey: ['counties_by_state', stateCode],
    queryFn: async () => publicCounties(await base44.entities.County.filter({ state: stateUpper })),
    enabled: !!stateCode,
  });

  // Public page: masked preview (count + amount ranges) from a public endpoint —
  // signed-out visitors cannot read SurplusLead directly.
  const { data: preview } = useQuery({
    queryKey: ['leads_by_state', stateCode],
    queryFn: async () => (await base44.functions.invoke('publicLeadPreview', { state: stateUpper })).data,
    enabled: !!stateCode,
  });
  const leads = preview?.rows || [];
  const leadTotal = preview?.total || 0;

  // If not a state slug, render the county page instead
  if (!stateCode) {
    const CountySurplusPage = React.lazy(() => import('@/pages/CountySurplusPage'));
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
        <CountySurplusPage />
      </React.Suspense>
    );
  }

  const displayName = stateName || stateUpper;
  const seoTitle = `${displayName} Surplus Funds List (2026) — Excess Proceeds by County`;
  const seoDesc = `Find surplus funds and excess proceeds in ${displayName}. Browse counties with data from official sources, updated regularly.`;

  const faqItems = [
    { q: `What are surplus funds in ${displayName}?`, a: `Surplus funds (excess proceeds) in ${displayName} are leftover money after a tax sale or foreclosure pays off all debts. The former property owner or their heirs may claim these funds within the state's deadline window.` },
    { q: `How long do I have to claim in ${displayName}?`, a: `Deadlines vary by county in ${displayName}. Most counties allow 1–5 years from the sale date. Always verify the specific deadline with the county office.` },
    { q: 'Who can be a surplus funds recovery agent?', a: 'Requirements vary by state. Most states allow any person with a signed agreement from the claimant to file on their behalf, while some require licensing or attorney involvement.' },
  ];
  const faqSchema = jsonForScript({ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": faqItems.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } })) });
  const breadcrumbSchema = jsonForScript({ "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "State Directory", "item": `${SITE_URL}/states` }, { "@type": "ListItem", "position": 2, "name": `${displayName} Surplus Funds`, "item": `${SITE_URL}/surplus-funds/${slug}` }] });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <title>{seoTitle}</title>
      <meta name="description" content={seoDesc} />
      <meta property="og:title" content={seoTitle} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqSchema }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbSchema }} />

      <PublicNav />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-hero-gradient py-14 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-3">
              <MapPin className="w-3.5 h-3.5" />
              <Link to="/states" className="hover:underline">State Directory</Link>
              <span>›</span>
              <span>{displayName}</span>
            </div>
            <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight">
              {displayName} Surplus Funds
            </h1>
            <p className="text-muted-foreground mt-4 text-lg max-w-2xl">
              Find unclaimed surplus funds and excess proceeds across counties in {displayName}.
              Updated regularly from official county tax sale and foreclosure records where counties publish them.
            </p>
            <div className="flex flex-wrap gap-4 mt-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-primary" />{counties.length} counties tracked</span>
              <span className="flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-success" />
                {leadTotal > 0 ? `${leadTotal} active leads` : 'New leads added weekly'}
              </span>
            </div>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">

          {/* County list */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Top Counties in {displayName}</h2>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : counties.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground text-sm">
                No counties indexed yet for {displayName}. Check back as more sources are added.
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {counties.map(c => (
                  <Link key={c.id} to={`/surplus-funds/${c.slug}`} className="block">
                    <Card className="p-4 hover:border-primary/50 transition-colors hover-lift">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{countyLabel(c.name)}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{c.state} · surplus funds</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Top leads preview — masked for public visitors */}
          {leads.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold mb-4">Latest Leads in {displayName}</h2>
              <p className="text-sm text-muted-foreground -mt-2 mb-4">
                Showing {leads.length} of {leadTotal} — owner names and exact amounts are unlocked on any paid plan.
              </p>
              <Card className="overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 text-[11px] uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="text-left px-5 py-3">County</th>
                      <th className="text-right px-5 py-3">Amount</th>
                      <th className="text-left px-5 py-3">Sale Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {leads.map((l) => (
                      <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3">
                          <Link to={`/surplus-funds/${l.county_slug}`} className="text-primary hover:underline text-sm">
                            {l.county_name || l.county_slug}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-right font-medium">{l.amount_range || '—'}</td>
                        <td className="px-5 py-3 text-muted-foreground">{l.sale_date || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </section>
          )}

          {/* FAQ */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {faqItems.map(faq => (
                <Card key={faq.q} className="p-4">
                  <h3 className="font-medium text-sm mb-1">{faq.q}</h3>
                  <p className="text-sm text-muted-foreground">{faq.a}</p>
                </Card>
              ))}
            </div>
          </section>

          {/* Internal links */}
          <section>
            <h2 className="text-lg font-semibold mb-3">Browse Other States</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(STATE_SLUG_MAP).filter(([s]) => s !== slug).slice(0, 12).map(([s, code]) => (
                <Link key={s} to={`/surplus-funds/${s}`} className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                  {STATE_NAMES[code] || code.toUpperCase()}
                </Link>
              ))}
            </div>
            <div className="mt-4">
              <Link to="/top-surplus-leads-today" className="text-primary text-sm underline underline-offset-2">
                → View Top Leads Today (all states)
              </Link>
            </div>
          </section>

          {/* CTA */}
          <section className="rounded-xl bg-gradient-primary text-white p-8 text-center space-y-3">
            <h2 className="font-display text-3xl">Unlock Full {displayName} Lead Database</h2>
            <p className="text-white/80">Track claims, generate outreach, and close deals faster with AI-powered tools.</p>
            <Link to="/signup">
              <Button variant="secondary" size="lg" className="mt-2">
                Start Free — No Credit Card <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </section>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}