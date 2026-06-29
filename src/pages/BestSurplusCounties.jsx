import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, TrendingUp, DollarSign, ArrowRight, Zap } from 'lucide-react';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';

const PAGE_SLUG = '/best-surplus-counties';
const AVG_SUBSCRIPTION_VALUE = 99; // Pro plan monthly

function rankCounty(c) {
  return (
    (c.new_leads_7d || 0) * 4 +
    (c.total_volume_7d || 0) * 0.001 +
    (c.avg_amount || 0) * 0.002 +
    (c.success_rate || 0) * 20
  );
}

function trackView() {
  base44.entities.SeoMetrics.filter({ slug: PAGE_SLUG }).then(existing => {
    if (existing[0]) {
      base44.entities.SeoMetrics.update(existing[0].id, { views: (existing[0].views || 0) + 1, last_viewed_at: new Date().toISOString() });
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

export default function BestSurplusCounties() {
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const { data: rawMetrics = [], isLoading } = useQuery({
    queryKey: ['county_metrics_ranked'],
    queryFn: () => base44.entities.CountyMetrics.list(),
    staleTime: 30 * 60 * 1000,
  });

  useEffect(() => { trackView(); }, []);

  const ranked = rawMetrics
    .map(c => ({ ...c, _score: rankCounty(c) }))
    .sort((a, b) => b._score - a._score)
    .slice(0, 20);

  const seoTitle = 'Best Counties for Surplus Funds (2026) | Top Excess Proceeds Opportunities';
  const seoDesc = 'The top-ranked US counties for surplus funds recovery, ranked by lead volume, average payout, and success rate. Updated daily.';
  const canonicalUrl = 'https://oneclicksurplusfunds.com/best-surplus-counties';

  const datasetSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Best Counties for Surplus Funds 2026",
    "description": seoDesc,
    "url": canonicalUrl,
    "numberOfItems": ranked.length,
    "itemListElement": ranked.map((c, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": `${c.county_name || c.county_slug} — ${c.new_leads_7d || 0} new leads this week`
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datasetSchema }} />

      <PublicNav />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-hero-gradient py-14 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-3">
              <TrendingUp className="w-3.5 h-3.5" />
              Updated {today}
            </div>
            <h1 className="font-display text-4xl lg:text-5xl text-foreground leading-tight">
              Best Counties for Surplus Funds (2026)
            </h1>
            <p className="text-muted-foreground mt-4 text-lg max-w-2xl">
              These counties currently offer the highest surplus fund opportunities, ranked by lead volume, average payout, and recovery success rate.
            </p>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">

          {/* Ranked list */}
          <section>
            <h2 className="text-xl font-semibold mb-4">🔥 Top Counties Right Now</h2>
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : ranked.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground text-sm">
                County metrics are computed nightly — check back soon.
              </Card>
            ) : (
              <div className="space-y-3">
                {ranked.map((c, i) => (
                  <Link key={c.id || c.county_slug} to={`/surplus-funds/${c.county_slug}`} className="block">
                    <Card className="p-4 hover:border-primary/50 transition-colors hover-lift">
                      <div className="flex items-center gap-4">
                        <span className="text-2xl font-bold text-muted-foreground/40 w-8 shrink-0">#{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold">{c.county_name || c.county_slug}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{c.state}</p>
                        </div>
                        <div className="hidden sm:flex items-center gap-6 text-sm text-muted-foreground shrink-0">
                          <span className="flex items-center gap-1">
                            <Zap className="w-3.5 h-3.5 text-warning" />
                            {c.new_leads_7d || 0} leads/wk
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3.5 h-3.5 text-success" />
                            ${Math.round((c.total_volume_7d || 0) / 1000)}k vol
                          </span>
                          {c.avg_amount > 0 && (
                            <span className="text-xs">Avg ${Math.round(c.avg_amount).toLocaleString()}</span>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </div>
                      {/* Mobile stats */}
                      <div className="sm:hidden flex gap-4 mt-2 ml-12 text-xs text-muted-foreground">
                        <span>{c.new_leads_7d || 0} leads/wk</span>
                        <span>${Math.round((c.total_volume_7d || 0) / 1000)}k vol</span>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* How ranking works */}
          <section>
            <h2 className="text-xl font-semibold mb-3">How We Rank Counties</h2>
            <Card className="p-5">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Our county ranking formula weights four factors: <strong>new leads this week</strong> (highest weight),
                <strong> total dollar volume</strong>, <strong>average payout per lead</strong>, and <strong>success rate</strong> of recovery agents.
                Counties are re-ranked nightly as new data comes in from official sources.
              </p>
            </Card>
          </section>

          {/* Internal links */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Explore More</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/top-surplus-leads-today" className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                → Top Leads Today
              </Link>
              <Link to="/surplus-funds/california" className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                California
              </Link>
              <Link to="/surplus-funds/florida" className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                Florida
              </Link>
              <Link to="/surplus-funds/texas" className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                Texas
              </Link>
              <Link to="/states" className="text-sm px-3 py-1.5 rounded-full border border-border hover:border-primary hover:text-primary transition-colors">
                All States →
              </Link>
            </div>
          </section>

          {/* CTA */}
          <section className="rounded-xl bg-gradient-primary text-white p-8 text-center space-y-3">
            <h2 className="font-display text-3xl">Access the Full County Database</h2>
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