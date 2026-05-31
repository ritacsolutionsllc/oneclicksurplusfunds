import React from 'react';
import { Card } from '@/components/ui/card';
import { Briefcase, Search, Sparkles } from 'lucide-react';

function UsageStat({ icon: Icon, label, value, limit }) {
  return (
    <div className="flex items-center gap-3 p-4 rounded-xl border border-border bg-background">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold text-foreground">
          {value}
          {limit != null && <span className="text-sm text-muted-foreground font-normal"> / {limit}</span>}
        </div>
      </div>
    </div>
  );
}

export default function UsageSummaryCard({ activeClaims, claimLimit, leadsThisMonth, enrichmentsRun }) {
  return (
    <Card className="p-6 lg:p-8">
      <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-4">This month's usage</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <UsageStat icon={Briefcase} label="Active claims" value={activeClaims} limit={claimLimit >= 1000 ? '∞' : claimLimit} />
        <UsageStat icon={Search} label="Leads worked" value={leadsThisMonth} />
        <UsageStat icon={Sparkles} label="Enrichments run" value={enrichmentsRun} />
      </div>
    </Card>
  );
}