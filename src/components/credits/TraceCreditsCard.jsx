import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { monthlyTraceCredits, tracesUsedThisMonth, MARKET_TRACE_COST } from '@/lib/traceCredits';
import { Fingerprint, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function TraceCreditsCard() {
  const { data: user } = useCurrentUser();

  const { data: searches = [] } = useQuery({
    queryKey: ['osint_searches_month', user?.email],
    queryFn: () => base44.entities.OsintSearch.filter({ user_email: user?.email }, '-search_date', 500),
    enabled: !!user?.email,
  });

  if (!user) return null;

  const credits = monthlyTraceCredits(user.plan);
  const used = tracesUsedThisMonth(searches);
  const remaining = Math.max(0, credits - used);
  const pct = Math.min(100, Math.round((used / credits) * 100));
  const marketValue = (credits * MARKET_TRACE_COST).toFixed(2);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <Fingerprint className="w-4 h-4 text-primary" />
            <h3 className="font-display text-lg">Trace credits</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Skip-trace & OSINT lookups included this month
          </p>
        </div>
        <span className="text-[10px] tracking-widest uppercase px-2 py-1 rounded-full bg-success-soft text-success font-semibold">
          ${marketValue} value
        </span>
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className="font-display text-3xl text-foreground">{remaining}</span>
        <span className="text-sm text-muted-foreground">of {credits} remaining</span>
      </div>

      <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
        <span>{used} used this month</span>
        <span className="flex items-center gap-1">
          <TrendingUp className="w-3 h-3" />
          Saves ~${(used * MARKET_TRACE_COST).toFixed(2)} vs. pay-per-trace
        </span>
      </div>

      <div className="flex gap-2">
        <Link to="/enrichment" className="flex-1">
          <Button size="sm" variant="outline" className="w-full">Run a trace</Button>
        </Link>
        {!user.plan?.startsWith('pro_') && (
          <Link to="/upgrade" className="flex-1">
            <Button size="sm" className="w-full">Get more</Button>
          </Link>
        )}
      </div>
    </Card>
  );
}