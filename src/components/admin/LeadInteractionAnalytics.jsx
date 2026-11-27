import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { TrendingUp, Zap, Target, BarChart2 } from 'lucide-react';

function computeFunnel(interactions) {
  const byType = {};
  const usersByType = {};
  for (const i of interactions) {
    byType[i.event_type] = (byType[i.event_type] || 0) + 1;
    if (!usersByType[i.event_type]) usersByType[i.event_type] = new Set();
    usersByType[i.event_type].add(i.user_id);
  }
  return {
    views: usersByType['view']?.size || 0,
    assists: usersByType['assist_open']?.size || 0,
    prompts: usersByType['upgrade_prompt']?.size || 0,
    upgrades: usersByType['upgrade_click']?.size || 0,
    contacts: usersByType['contact_attempt']?.size || 0,
  };
}

function computeScoreBuckets(interactions) {
  const buckets = {};
  for (const i of interactions) {
    if (i.score == null) continue;
    const b = Math.floor(i.score / 10) * 10;
    if (!buckets[b]) buckets[b] = { views: 0, upgrades: 0 };
    if (i.event_type === 'view') buckets[b].views++;
    if (i.event_type === 'upgrade_click') buckets[b].upgrades++;
  }
  return Object.entries(buckets)
    .map(([b, d]) => ({ bucket: Number(b), ...d, rate: d.views ? d.upgrades / d.views : 0 }))
    .sort((a, b) => b.bucket - a.bucket);
}

function computePositions(interactions) {
  const pos = {};
  for (const i of interactions) {
    if (i.position == null) continue;
    if (!pos[i.position]) pos[i.position] = { views: 0, upgrades: 0 };
    if (i.event_type === 'view') pos[i.position].views++;
    if (i.event_type === 'upgrade_click') pos[i.position].upgrades++;
  }
  return Object.entries(pos)
    .map(([p, d]) => ({ position: Number(p), ...d }))
    .sort((a, b) => a.position - b.position)
    .slice(0, 10);
}

function computeInsights(funnel, scoreBuckets, positions, interactions) {
  const insights = [];

  // Score insight
  const high = scoreBuckets.find(b => b.bucket >= 80);
  const mid = scoreBuckets.find(b => b.bucket >= 50 && b.bucket < 80);
  if (high && mid && mid.rate > 0 && high.rate > mid.rate * 1.8) {
    insights.push(`🔥 High-score leads (80+) convert ${(high.rate / mid.rate).toFixed(1)}x better than mid-score leads`);
  }

  // Position insight
  const top3 = positions.filter(p => p.position < 3).reduce((s, p) => s + p.upgrades, 0);
  const rest = positions.filter(p => p.position >= 3).reduce((s, p) => s + p.upgrades, 0);
  if (top3 > 0 && rest > 0 && top3 > rest * 1.5) {
    insights.push(`📈 Top 3 positions drive ${Math.round(top3 / (top3 + rest) * 100)}% of upgrade clicks`);
  }

  // Assistant impact
  const assistUsers = new Set(interactions.filter(i => i.event_type === 'assist_open').map(i => i.user_id));
  const upgradeUsers = new Set(interactions.filter(i => i.event_type === 'upgrade_click').map(i => i.user_id));
  const assistUpgrades = [...assistUsers].filter(u => upgradeUsers.has(u)).length;
  const nonAssistUpgrades = [...upgradeUsers].filter(u => !assistUsers.has(u)).length;
  const assistRate = assistUsers.size > 0 ? assistUpgrades / assistUsers.size : 0;
  const nonAssistRate = upgradeUsers.size > 0 ? nonAssistUpgrades / (interactions.filter(i => i.event_type === 'view').length - assistUsers.size || 1) : 0;
  if (assistRate > nonAssistRate * 1.5 && assistUpgrades > 2) {
    insights.push(`⚡ Deal Assistant users upgrade ${(assistRate / (nonAssistRate || 0.01)).toFixed(1)}x more often`);
  }

  // Funnel dropoff
  if (funnel.views > 0 && funnel.upgrades === 0) {
    insights.push(`⚠️ ${funnel.views} users viewed leads but no upgrade clicks yet — consider a stronger CTA`);
  } else if (funnel.prompts > 0 && funnel.upgrades === 0) {
    insights.push(`⚠️ ${funnel.prompts} upgrade prompts shown but 0 clicks — review the upgrade modal copy`);
  }

  if (insights.length === 0) insights.push('📊 Not enough data yet — insights will appear as interactions accumulate');
  return insights;
}

export default function LeadInteractionAnalytics() {
  const since = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString();
  }, []);

  const { data: interactions = [], isLoading } = useQuery({
    queryKey: ['lead_interactions_analytics'],
    queryFn: () => base44.asServiceRole
      ? base44.entities.LeadInteraction.list('-created_date', 2000)
      : base44.entities.LeadInteraction.list('-created_date', 2000),
    // Same 2,000-record scan on every visit; funnel rates don't move second to second.
    staleTime: 60_000,
  });

  const funnel = useMemo(() => computeFunnel(interactions), [interactions]);
  const scoreBuckets = useMemo(() => computeScoreBuckets(interactions), [interactions]);
  const positions = useMemo(() => computePositions(interactions), [interactions]);
  const insights = useMemo(() => computeInsights(funnel, scoreBuckets, positions, interactions), [funnel, scoreBuckets, positions, interactions]);

  if (isLoading) return <div className="py-12 text-center text-muted-foreground text-sm">Loading analytics…</div>;

  const pct = (n, d) => d > 0 ? `${Math.round(n / d * 100)}%` : '—';

  return (
    <div className="space-y-6">

      {/* Funnel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="w-4 h-4 text-primary" /> Conversion Funnel (all time)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: 'Views', value: funnel.views, sub: 'unique users' },
              { label: 'Assist Opens', value: funnel.assists, sub: pct(funnel.assists, funnel.views) + ' of viewers' },
              { label: 'Upgrade Prompts', value: funnel.prompts, sub: pct(funnel.prompts, funnel.views) + ' of viewers' },
              { label: 'Upgrade Clicks', value: funnel.upgrades, sub: pct(funnel.upgrades, funnel.prompts) + ' of prompted' },
              { label: 'Contact Attempts', value: funnel.contacts, sub: pct(funnel.contacts, funnel.views) + ' of viewers' },
            ].map(({ label, value, sub }) => (
              <div key={label} className="text-center p-3 rounded-lg bg-muted/30">
                <div className="text-2xl font-bold text-foreground">{value}</div>
                <div className="text-xs font-medium text-muted-foreground mt-0.5">{label}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{sub}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">

        {/* Score buckets */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="w-4 h-4 text-primary" /> Conversion by Lead Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scoreBuckets.length === 0 ? (
              <p className="text-sm text-muted-foreground">No score data yet.</p>
            ) : (
              <div className="space-y-2">
                {scoreBuckets.map(b => (
                  <div key={b.bucket} className="flex items-center gap-3">
                    <div className="w-14 text-xs text-muted-foreground shrink-0">{b.bucket}–{b.bucket + 9}</div>
                    <div className="flex-1 h-5 bg-muted/40 rounded overflow-hidden">
                      <div
                        className="h-full bg-primary/70 rounded transition-all"
                        style={{ width: `${Math.min(b.rate * 100 * 10, 100)}%` }}
                      />
                    </div>
                    <div className="w-20 text-xs text-right">
                      <span className="font-medium">{Math.round(b.rate * 100)}%</span>
                      <span className="text-muted-foreground ml-1">({b.views}v / {b.upgrades}u)</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Position effectiveness */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart2 className="w-4 h-4 text-primary" /> Upgrades by Lead Position
            </CardTitle>
          </CardHeader>
          <CardContent>
            {positions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No position data yet.</p>
            ) : (
              <div className="space-y-2">
                {positions.map(p => (
                  <div key={p.position} className="flex items-center gap-3">
                    <div className="w-8 text-xs text-muted-foreground shrink-0">#{p.position + 1}</div>
                    <div className="flex-1 h-5 bg-muted/40 rounded overflow-hidden">
                      <div
                        className="h-full bg-accent/70 rounded transition-all"
                        style={{ width: `${Math.min((p.upgrades / (positions[0]?.upgrades || 1)) * 100, 100)}%` }}
                      />
                    </div>
                    <div className="w-24 text-xs text-right">
                      <span className="font-medium">{p.upgrades} upgrades</span>
                      <span className="text-muted-foreground ml-1">({p.views}v)</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Auto Insights */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="w-4 h-4 text-primary" /> Auto Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {insights.map((insight, i) => (
              <div key={i} className="text-sm bg-muted/30 rounded-lg px-4 py-2.5">{insight}</div>
            ))}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}