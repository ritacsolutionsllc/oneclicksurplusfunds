import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, MapPin, DollarSign, FileText, ArrowRight, Lock, Zap, Sparkles } from 'lucide-react';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';
import { formatDistanceToNow } from 'date-fns';
import { trackEvent, EVENTS } from '@/lib/analytics';

function trackPageView(slug) {
  const pageSlug = `/surplus-funds/${slug}`;
  base44.entities.SeoMetrics.filter({ slug: pageSlug }).then(existing => {
    if (existing[0]) {
      base44.entities.SeoMetrics.update(existing[0].id, { views: (existing[0].views || 0) + 1, last_viewed_at: new Date().toISOString() });
    } else {
      base44.entities.SeoMetrics.create({ slug: pageSlug, views: 1, last_viewed_at: new Date().toISOString() });
    }
  }).catch(() => {});
}

export default function CountySurplusPage() {
  const { slug } = useParams();
  const [aiPlaybook, setAiPlaybook] = useState('');
  const [loadingPlaybook, setLoadingPlaybook] = useState(false);
  const [aiFaqs, setAiFaqs] = useState(null);
  const [loadingFaqs, setLoadingFaqs] = useState(false);

  const { data: counties = [] } = useQuery({
    queryKey: ['county', slug],
    queryFn: () => base44.entities.County.filter({ slug }),
  });
  const county = counties[0] || null;

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['county_leads', slug],
    queryFn: () => base44.entities.SurplusLead.filter({ county_slug: slug }),
    enabled: !!slug,
  });

  const totalLeads = leads.length;
  const shownLeads = leads.slice(0, 8);
  const avgAmount = leads.length > 0
    ? Math.round(leads.reduce((s, l) => s + (l.surplus_amount || 0), 0) / leads.length)
    : null;
  const lastUpdated = leads.length > 0
    ? leads.sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0]?.created_date
    : null;

  const countyDisplay = county?.name || slug?.replace(/-[a-z]{2}$/, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'County';
  const stateDisplay = county?.state || slug?.slice(-2).toUpperCase() || '';

  useEffect(() => { if (slug) trackPageView(slug); }, [slug]);

  // Nearby counties (same state, different slug)
  const { data: allCounties = [] } = useQuery({
    queryKey: ['counties_for_nearby', stateDisplay],
    queryFn: () => base44.entities.County.filter({ state: stateDisplay }),
    enabled: !!stateDisplay,
  });
  const nearbyCounties = allCounties.filter(c => c.slug !== slug).slice(0, 5);

  async function generateAiFaqs() {
    setLoadingFaqs(true);
    trackEvent(EVENTS.COUNTY_PAGE_SEARCH, { slug, action: 'generate_ai_faq' });
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate 6 specific, helpful FAQ questions and answers about claiming surplus funds or excess proceeds in ${countyDisplay} County, ${stateDisplay}. Cover: what qualifies, who can claim, deadlines, required documents, difficulty, and tips. Return as JSON array: [{q: "...", a: "..."}]`,
        response_json_schema: {
          type: 'object',
          properties: {
            faqs: {
              type: 'array',
              items: { type: 'object', properties: { q: { type: 'string' }, a: { type: 'string' } } }
            }
          }
        }
      });
      setAiFaqs(result?.faqs || null);
    } catch (_) {
      setAiFaqs(null);
    }
    setLoadingFaqs(false);
  }

  async function generatePlaybook() {
    setLoadingPlaybook(true);
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Explain exactly how to claim surplus funds or excess proceeds in ${countyDisplay} County, ${stateDisplay}. Return structured steps a professional claim filer would follow, required documents, estimated timeline, and difficulty level. Be specific and practical.`,
      });
      setAiPlaybook(typeof result === 'string' ? result : result?.text || '');
    } catch (_) {
      setAiPlaybook('Could not generate playbook at this time.');
    }
    setLoadingPlaybook(false);
  }

  const seoTitle = `${countyDisplay} County Surplus Funds (2026) | Excess Proceeds List`;
  const seoDesc = `Find unclaimed surplus funds in ${countyDisplay}, ${stateDisplay}. Updated daily with new excess proceeds and tax sale overages.`;
  const canonicalUrl = `https://oneclicksurplusfunds.com/surplus-funds/${slug}`;
  const dateModified = new Date().toISOString();

  const datasetSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Dataset",
    "name": `${countyDisplay} County Surplus Funds`,
    "description": `List of unclaimed surplus funds in ${countyDisplay}, ${stateDisplay}`,
    "temporalCoverage": "2026",
    "frequency": "daily",
    "creator": { "@type": "Organization", "name": "One Click Surplus Funds" },
    "dateModified": dateModified,
    "distribution": {
      "@type": "DataDownload",
      "contentUrl": canonicalUrl
    }
  });

  const faqItems = [
    { q: `What are surplus funds in ${countyDisplay} County?`, a: `Surplus funds (also called excess proceeds) are the money left over after a tax sale or foreclosure auction in ${countyDisplay} County, ${stateDisplay} pays off all liens and fees. The original property owner or their heirs are typically entitled to claim these funds.` },
    { q: `How long do I have to claim excess proceeds in ${countyDisplay} County?`, a: `Claim deadlines vary by state and county. In ${stateDisplay}, the typical window is 1–5 years after the tax sale date. Check with the ${countyDisplay} County Treasurer or Tax Collector for the exact deadline for each parcel.` },
    { q: `Who can file a surplus funds claim?`, a: `Typically: the previous property owner, their heirs, lienholders of record, or an authorized representative (such as a licensed surplus funds recovery agent) with a signed agreement.` },
    { q: `What documents are required?`, a: `Common requirements include: government-issued photo ID, proof of ownership (recorded deed), the county's official claim form, and sometimes notarization. Heir claims may require a death certificate and probate documents.` },
  ];

  const faqSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqItems.map(f => ({
      "@type": "Question",
      "name": f.q,
      "acceptedAnswer": { "@type": "Answer", "text": f.a }
    }))
  });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <title>{seoTitle}</title>
      <meta name="description" content={seoDesc} />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:title" content={seoTitle} />
      <meta property="og:description" content={seoDesc} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datasetSchema }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqSchema }} />

      <PublicNav />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-hero-gradient py-14 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-3">
              <MapPin className="w-3.5 h-3.5" />
              <Link to="/states" className="hover:underline">State Directory</Link>
              <span>›</span>
              <span>{stateDisplay}</span>
              <span>›</span>
              <span>{countyDisplay}</span>
            </div>
            <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight">
              {countyDisplay} County Surplus Funds
            </h1>
            <p className="text-muted-foreground mt-4 text-lg max-w-2xl">
              Find unclaimed excess proceeds from tax sales and foreclosures in {countyDisplay} County, {stateDisplay}.
              Updated regularly from official county sources.
            </p>
            <div className="flex flex-wrap gap-4 mt-6 text-sm text-muted-foreground">
              {totalLeads > 0 && <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-success" />{totalLeads} active leads</span>}
              {avgAmount && <span className="flex items-center gap-1.5"><Zap className="w-4 h-4 text-primary" />Avg ${avgAmount.toLocaleString()}</span>}
              {lastUpdated && <span>Updated {formatDistanceToNow(new Date(lastUpdated))} ago</span>}
            </div>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">

          {/* Lead table */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Available Surplus Funds</h2>
              {totalLeads > 8 && (
                <span className="text-sm text-muted-foreground">Showing 8 of {totalLeads} — <Link to="/signup" className="text-primary underline">unlock full list</Link></span>
              )}
            </div>
            <Card className="overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : shownLeads.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <DollarSign className="w-8 h-8 mx-auto mb-3 opacity-30" />
                  <p>No leads currently indexed for this county.</p>
                  <p className="text-sm mt-1">Check back as new sources are discovered weekly.</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 text-[11px] uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="text-left px-5 py-3">Owner</th>
                      <th className="text-right px-5 py-3">Amount</th>
                      <th className="text-left px-5 py-3">Sale Date</th>
                      <th className="text-left px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {shownLeads.map((l, i) => (
                      <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3">
                          {i < 3 ? (l.owner_name || '—') : (
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Lock className="w-3.5 h-3.5" /> {l.owner_name ? l.owner_name.split(' ')[0] + ' ***' : '—'}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-medium">
                          {i < 5 ? `$${(l.surplus_amount || 0).toLocaleString()}` : (
                            <span className="text-muted-foreground">${'X'.repeat(5)}+</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{l.sale_date || '—'}</td>
                        <td className="px-5 py-3">
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            {l.status || 'new'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            {/* CTA gate */}
            <div className="mt-4 p-5 rounded-xl border border-primary/20 bg-primary/5 text-center space-y-3">
              <p className="font-semibold">Get full access to all {totalLeads > 0 ? totalLeads : ''} {countyDisplay} County leads</p>
              <p className="text-sm text-muted-foreground">See owner names, exact amounts, parcel IDs, and filing deadlines. Export to CSV.</p>
              <Link to="/signup">
                <Button>
                  Start Free <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </section>

          {/* Playbook */}
          <section>
            <h2 className="text-xl font-semibold mb-4">How to Claim in {countyDisplay} County</h2>
            {county?.rules_text ? (
              <Card className="p-5">
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{county.rules_text}</p>
              </Card>
            ) : (
              <Card className="p-5">
                {aiPlaybook ? (
                  <div className="text-sm leading-relaxed whitespace-pre-wrap">{aiPlaybook}</div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Get a step-by-step guide for filing a surplus funds claim in {countyDisplay} County.</p>
                    <Button variant="outline" onClick={generatePlaybook} disabled={loadingPlaybook}>
                      {loadingPlaybook ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> : <><FileText className="w-4 h-4 mr-2" />Generate Claim Guide</>}
                    </Button>
                  </div>
                )}
              </Card>
            )}
          </section>

          {/* Live data block */}
          {(county || totalLeads > 0) && (
            <section>
              <h2 className="text-xl font-semibold mb-3">Live Surplus Data</h2>
              <Card className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Active Leads</p>
                  <p className="text-2xl font-bold">{totalLeads || 0}</p>
                </div>
                {avgAmount && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Average Payout</p>
                    <p className="text-2xl font-bold">${avgAmount.toLocaleString()}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Last Updated</p>
                  <p className="text-sm font-medium">{new Date().toLocaleDateString()}</p>
                </div>
              </Card>
            </section>
          )}

          {/* FAQ */}
          <section>
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <h2 className="text-xl font-semibold">Frequently Asked Questions</h2>
              {!aiFaqs && (
                <Button variant="outline" size="sm" onClick={generateAiFaqs} disabled={loadingFaqs}>
                  {loadingFaqs
                    ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Generating…</>
                    : <><Sparkles className="w-3.5 h-3.5 mr-1.5" />AI: Generate specific FAQs</>}
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {(aiFaqs || faqItems).map((faq) => (
                <Card key={faq.q} className="p-4">
                  <h3 className="font-medium text-sm mb-1">{faq.q}</h3>
                  <p className="text-sm text-muted-foreground">{faq.a}</p>
                </Card>
              ))}
            </div>
            {aiFaqs && (
              <button
                className="mt-3 text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                onClick={() => setAiFaqs(null)}
              >
                Reset to default FAQs
              </button>
            )}
          </section>

          {/* Nearby counties internal links */}
          {nearbyCounties.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-3">Nearby Counties in {stateDisplay}</h2>
              <div className="flex flex-wrap gap-2">
                {nearbyCounties.map(c => (
                  <Link key={c.id} to={`/surplus-funds/${c.slug}`} className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                    {c.name} County
                  </Link>
                ))}
              </div>
              <div className="mt-3 text-sm text-muted-foreground">
                <Link to="/top-surplus-leads-today" className="text-primary underline underline-offset-2">
                  → View Top Leads Today (all states)
                </Link>
              </div>
            </section>
          )}

          {/* Final CTA */}
          <section className="rounded-xl bg-gradient-primary text-white p-8 text-center space-y-3">
            <h2 className="font-display text-3xl">Recover {countyDisplay} County Surplus Funds</h2>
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