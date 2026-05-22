import React from 'react';
import { Card } from '@/components/ui/card';

const STATUS_COLORS = {
  open: 'bg-blue-500',
  in_progress: 'bg-amber-500',
  submitted: 'bg-indigo-500',
  paid: 'bg-green-500',
  closed: 'bg-slate-400',
  rejected: 'bg-destructive',
};

export default function PipelineBreakdown({ breakdown, total }) {
  const nonZero = breakdown.filter((b) => b.count > 0);

  return (
    <Card className="p-5">
      <div className="flex items-end justify-between mb-4">
        <h3 className="font-display text-lg">Pipeline mix</h3>
        <div className="text-xs text-muted-foreground">{total} total</div>
      </div>

      {/* Stacked bar */}
      <div className="h-2.5 w-full rounded-full overflow-hidden bg-muted flex">
        {nonZero.map((b) => (
          <div
            key={b.key}
            className={`${STATUS_COLORS[b.key] || 'bg-muted'} h-full`}
            style={{ width: `${b.pct}%` }}
            title={`${b.label}: ${b.count}`}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="mt-4 space-y-2">
        {breakdown.map((b) => (
          <div key={b.key} className="flex items-center gap-3 text-sm">
            <div className={`w-2.5 h-2.5 rounded-full ${STATUS_COLORS[b.key] || 'bg-muted'}`} />
            <div className="flex-1 text-foreground/80">{b.label}</div>
            <div className="text-muted-foreground tabular-nums">{b.count}</div>
            <div className="text-xs text-muted-foreground tabular-nums w-10 text-right">{b.pct}%</div>
          </div>
        ))}
      </div>
    </Card>
  );
}