import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, Lock, TrendingUp, Target, Clock } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';

// Free users see a preview (3 locked KPIs). Pro users see real numbers.
export default function ProInsightsPanel({ userIsPro, metrics, totalRecovered, totalPipeline, paidCount, totalCount }) {
  const winRate = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;
  const avgRecovered = paidCount > 0 ? totalRecovered / paidCount : 0;

  const items = [
    {
      icon: Target,
      label: 'Win rate',
      value: userIsPro ? `${winRate}%` : '••%',
      sub: userIsPro ? `${paidCount} of ${totalCount} claims paid` : 'Conversion across all claims',
    },
    {
      icon: TrendingUp,
      label: 'Avg recovery',
      value: userIsPro ? formatCurrency(avgRecovered) : '$ ••••',
      sub: userIsPro ? `Across ${paidCount} paid claims` : 'Per successful claim',
    },
    {
      icon: Clock,
      label: 'Pipeline value',
      value: userIsPro ? formatCurrency(totalPipeline) : '$ ••••',
      sub: userIsPro ? 'Across active claims' : 'Total $ at stake right now',
    },
  ];

  return (
    <Card className={`p-5 ${userIsPro ? '' : 'relative overflow-hidden border-accent/40'}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent-foreground" />
          <h3 className="font-display text-lg">Deep insights</h3>
          {!userIsPro && (
            <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded-full bg-accent/20 text-accent-foreground">Pro</span>
          )}
        </div>
        {!userIsPro && (
          <Link to="/upgrade">
            <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90">Unlock</Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <div key={it.label} className="rounded-lg border border-border p-3 bg-card relative">
              <div className="flex items-center justify-between">
                <div className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{it.label}</div>
                <Icon className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div className={`font-display text-xl mt-1.5 ${userIsPro ? '' : 'blur-[2px] select-none'}`}>{it.value}</div>
              <div className="text-[11px] text-muted-foreground mt-1">{it.sub}</div>
              {!userIsPro && (
                <Lock className="w-3 h-3 text-muted-foreground absolute top-2 right-2 hidden" />
              )}
            </div>
          );
        })}
      </div>

      {!userIsPro && (
        <div className="text-xs text-muted-foreground mt-4">
          Pro unlocks live win-rate, average recovery, and pipeline value — plus unlimited claims, OSINT Lab, and exports.
        </div>
      )}
    </Card>
  );
}