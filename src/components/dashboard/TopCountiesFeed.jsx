import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, DollarSign, TrendingUp } from 'lucide-react';

function rankCounty(c) {
  return (
    (c.new_leads_7d || 0) * 4 +
    (c.total_volume_7d || 0) * 0.001 +
    (c.avg_amount || 0) * 0.002 +
    (c.success_rate || 0) * 20 +
    (c.parse_rate || 0) * 10
  );
}

function countyTag(c) {
  if ((c.new_leads_7d || 0) > 20) return { label: '🔥 Hot', cls: 'bg-warning-soft text-warning' };
  if ((c.avg_amount || 0) > 50000) return { label: '💰 High Value', cls: 'bg-success-soft text-success' };
  if ((c.success_rate || 0) > 0.5) return { label: '✅ Easy', cls: 'bg-info-soft text-info' };
  return null;
}

export default function TopCountiesFeed() {
  const { data: rawCounties = [], isLoading } = useQuery({
    queryKey: ['top_county_metrics'],
    queryFn: () => base44.entities.CountyMetrics.list('-rank_score', 50),
    staleTime: 5 * 60 * 1000,
  });

  const counties = rawCounties
    .map(c => ({ ...c, _rank: rankCounty(c) }))
    .sort((a, b) => b._rank - a._rank)
    .slice(0, 10);

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-border bg-muted/30">
          <h2 className="font-display text-xl">🔥 Top Counties Right Now</h2>
        </div>
        <div className="px-5 py-8 text-center text-sm text-muted-foreground">Loading…</div>
      </Card>
    );
  }

  if (counties.length === 0) {
    return (
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-border bg-muted/30">
          <h2 className="font-display text-xl">🔥 Top Counties Right Now</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Updates daily based on ingestion data.</p>
        </div>
        <div className="px-5 py-8 text-center text-sm text-muted-foreground italic">
          No county metrics yet — check back after the next ingestion run.
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl">🔥 Top Counties Right Now</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Ranked by lead volume, value, and parse reliability.</p>
        </div>
        <Link to="/leads" className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
          Find leads <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="divide-y divide-border">
        {counties.map((c, i) => {
          const tag = countyTag(c);
          return (
            <div key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
              <div className="w-6 text-center text-xs font-semibold text-muted-foreground">#{i + 1}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium truncate">
                    {c.county_name || c.county_slug}
                    {c.state ? `, ${c.state}` : ''}
                  </span>
                  {tag && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${tag.cls}`}>{tag.label}</span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-3">
                  {(c.new_leads_7d || 0) > 0 && (
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />{c.new_leads_7d} leads/wk
                    </span>
                  )}
                  {(c.avg_amount || 0) > 0 && (
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />avg ${Math.round(c.avg_amount / 1000)}k
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-display text-base text-success">
                  ${Math.round((c.total_volume_7d || 0) / 1000)}k
                </div>
                <div className="text-[10px] text-muted-foreground">this week</div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}