import React from 'react';
import { Card } from '@/components/ui/card';
import { Activity } from 'lucide-react';

export default function QuotaIndicator({ used, limit, plan }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const low = limit - used <= 1;

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
        <Activity className="w-3.5 h-3.5" /> Today's searches
      </div>
      <div className="font-display text-2xl mt-1 leading-none">
        {used} <span className="text-muted-foreground text-base">/ {limit}</span>
      </div>
      <div className="text-xs text-muted-foreground mt-1 capitalize">{plan?.replace('_', ' · ')}</div>
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden mt-3">
        <div
          className={`h-full transition-all duration-500 ${low ? 'bg-destructive' : 'bg-primary'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </Card>
  );
}