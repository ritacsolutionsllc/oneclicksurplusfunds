import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, DollarSign, ArrowRight, Flame, TrendingUp, Lock } from 'lucide-react';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';

const PAGE_SLUG = '/top-surplus-leads-today';

function trackView() {
  base44.entities.SeoMetrics.filter({ slug: PAGE_SLUG }).then(existing => {
    if (existing[0]) {
      base44.entities.SeoMetrics.update(existing[0].id, {
        views: (existing[0].views || 0) + 1,
        last_viewed_at: new Date().toISOString(),
      });
    } else {
      base44.entities.SeoMetrics.create({ slug: PAGE_SLUG, views: 1, last_viewed_at: new Date().toISOString() });
    }
  }).catch(() => {});
}

function trackConversion() {
  base44.entities.SeoMetrics.filter({ slug: PAGE_SLUG }).then(existing => {
    if (existing[0]) {
      base44.entities.SeoMetrics.update(existing[0].id, { conversions: (existing[0].conversions || 0) + 1 });
    }
  }).catch(() => {});
}

export default function TopSurplusLeadsToday() {
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['top_leads_today'],
    queryFn: () => base44.entities.SurplusLead.filter({ is_fresh: true }, '-score', 50),
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => { trackView(); }, []);

  const top = leads.slice(0, 20);
  const totalValue = leads.reduce((s, l) => s + (l.surplus_amount || 0), 0);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <title>Top Surplus Funds Leads Today ({today}) — Best Excess Proceeds</title>
      <meta name="description" content={`Updated daily: the highest-value surplus funds and excess proceeds opportunities across the US. Find new leads added ${today}.`} />
      <meta property="og:title" content={`Top Surplus Funds Leads Today — ${today}`} />

      <PublicNav />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-hero-gradient py-14 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-soft inline-block" />
              Updated Daily
            </div>
            <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight">
              Top Surplus Funds Leads Today
            </h1>
            <p className="text-muted-foreground mt-4 text-lg max-w-2xl">
              The highest-scored surplus funds and excess proceeds opportunities across the United States, refreshed daily from official county sources.
            </p>
            <div className="flex flex-wrap gap-6 mt-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Flame className="w-4 h-4 text-warning" />{leads.length} fresh leads</span>
              {totalValue > 0 && <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-success" />${(totalValue / 1000000).toFixed(1)}M+ total value</span>}
              <span className="flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-primary" />Last updated {today}</span>
            </div>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">

          {/* Lead list */}
          <section>
            <h2 className="text-xl font-semibold mb-4">🔥 Best Opportunities Right Now</h2>
            <Card className="overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : top.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <Flame className="w-8 h-8 mx-auto mb-3 opacity-30" />
                  <p>New leads are added weekly — check back soon.</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 text-[11px] uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="text-left px-5 py-3">#</th>
                      <th className="text-left px-5 py-3">County</th>
                      <th className="text-right px-5 py-3">Amount</th>
                      <th className="text-left px-5 py-3">ML Score</th>
                      <th className="text-left px-5 py-3">Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {top.map((l, i) => (
                      <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3 text-muted-foreground text-xs">#{i + 1}</td>
                        <td className="px-5 py-3">
                          <Link
                            to={`/surplus-funds/${l.county_slug}`}
                            className="text-primary hover:underline"
                          >
                            {l.county_name || l.county_slug}
                            {l.state ? `, ${l.state}` : ''}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold">
                          {i < 5 ? `$${(l.surplus_amount || 0).toLocaleString()}` : (
                            <span className="flex items-center justify-end gap-1 text-muted-foreground">
                              <Lock className="w-3 h-3" />Unlock
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {(l.probability || 0) > 0 ? (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${(l.probability || 0) > 80 ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'}`}>
                              {l.probability}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {i < 3 ? (l.owner_name || '—') : (
                            <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Hidden</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            {leads.length > 20 && (
              <p className="text-sm text-muted-foreground mt-3 text-center">
                Showing top 20 of {leads.length} fresh leads. <Link to="/signup" className="text-primary underline">Sign up free</Link> for the full list.
              </p>
            )}
          </section>

          {/* What are surplus funds */}
          <section>
            <h2 className="text-xl font-semibold mb-3">What Are Surplus Funds?</h2>
            <Card className="p-5">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Surplus funds (also called excess proceeds) are the money left over after a tax sale or foreclosure auction pays off all outstanding debts.
                These funds legally belong to the former property owner or their heirs — but must be claimed before the deadline.
                Professional claim filers help locate and recover these funds for a percentage of the recovery.
              </p>
            </Card>
          </section>

          {/* FAQ */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {[
                { q: 'How often are these leads updated?', a: 'Leads are ingested daily from official county sources. The list you see was last refreshed today.' },
                { q: 'Who can claim surplus funds?', a: 'The original property owner, their legal heirs, or an authorized representative (such as a licensed surplus funds recovery agent with a signed agreement).' },
                { q: 'How long does it take to receive funds?', a: 'Typically 60–120 days after a complete claim package is submitted, depending on the county.' },
                { q: 'What does the ML score mean?', a: 'Our machine learning model scores each lead on likelihood to close based on amount, recency, ownership type, and data quality. Scores above 80% are considered high-probability.' },
              ].map(faq => (
                <Card key={faq.q} className="p-4">
                  <h3 className="font-medium text-sm mb-1">{faq.q}</h3>
                  <p className="text-sm text-muted-foreground">{faq.a}</p>
                </Card>
              ))}
            </div>
          </section>

          {/* Internal links */}
          <section>
            <h2 className="text-xl font-semibold mb-3">Browse by State</h2>
            <div className="flex flex-wrap gap-2">
              {[
                ['california', 'California'],
                ['florida', 'Florida'],
                ['texas', 'Texas'],
                ['arizona', 'Arizona'],
                ['georgia', 'Georgia'],
                ['illinois', 'Illinois'],
                ['north-carolina', 'North Carolina'],
                ['ohio', 'Ohio'],
                ['pennsylvania', 'Pennsylvania'],
                ['new-jersey', 'New Jersey'],
              ].map(([slug, name]) => (
                <Link key={slug} to={`/surplus-funds/${slug}`} className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                  {name}
                </Link>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="rounded-xl bg-gradient-primary text-white p-8 text-center space-y-3">
            <h2 className="font-display text-3xl">Access the Full Lead Database</h2>
            <p className="text-white/80">Track claims, generate outreach, and close deals faster with AI-powered tools.</p>
            <Link to="/signup" onClick={trackConversion}>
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