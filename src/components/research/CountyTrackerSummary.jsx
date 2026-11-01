import React from 'react';
import { STATUS_OPTIONS } from '@/lib/countyTracker';

export default function CountyTrackerSummary({ counts }) {
  const worked = counts.found + counts.no_list + counts.needs_request;
  const pct = counts.total ? Math.round((worked / counts.total) * 100) : 0;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground">Progress</div>
          <div className="font-display text-2xl">{counts.total - counts.not_checked} of {counts.total} counties worked</div>
        </div>
        <div className="text-sm text-muted-foreground tabular-nums">{pct}% checked</div>
      </div>

      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-gradient-primary transition-all" style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {STATUS_OPTIONS.map((o) => (
          <div key={o.id} className="rounded-lg border border-border bg-muted/30 px-3 py-2">
            <div className="text-lg font-medium tabular-nums">{counts[o.id] || 0}</div>
            <div className="text-[10px] tracking-wider uppercase text-muted-foreground">{o.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}