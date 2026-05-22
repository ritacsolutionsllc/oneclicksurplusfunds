import React from 'react';
import { Card } from '@/components/ui/card';

const STATUS_COLORS = {
  open: 'bg-[hsl(var(--status-info))]',
  in_progress: 'bg-[hsl(var(--status-warning))]',
  submitted: 'bg-[hsl(var(--status-new))]',
  paid: 'bg-[hsl(var(--status-success))]',
  closed: 'bg-muted-foreground',
  rejected: 'bg-[hsl(var(--status-critical))]',
};

export default function PipelineBreakdown({ breakdown, total }) {
  const nonZero = breakdown.filter((b) => b.count > 0);

  return (
    <Card className="p-5 hover-lift">
      <div className="flex items-end justify-between mb-4">
        <h3 className="font-display text-lg">Pipeline mix</h3>
        <div className="text-xs text-muted-foreground tabular-nums">{total} total</div>
      </div>

      {/* Stacked bar */}
      <div className="h-3 w-full rounded-full overflow-hidden bg-muted flex shadow-inner">
        {nonZero.map((b) => (
          <div
            key={b.key}
            className={`${STATUS_COLORS[b.key] || 'bg-muted'} h-full transition-all duration-500`}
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
            <div className="text-foreground tabular-nums font-medium">{b.count}</div>
            <div className="text-xs text-muted-foreground tabular-nums w-10 text-right">{b.pct}%</div>
          </div>
        ))}
      </div>
    </Card>
  );
}