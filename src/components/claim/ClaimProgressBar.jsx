import React from 'react';
import { Card } from '@/components/ui/card';
import { CheckCircle2, Circle } from 'lucide-react';
import { getClaimProgress } from '@/lib/claimProgress';

export default function ClaimProgressBar({ claim, agreements = [] }) {
  const { steps, completed, total, percent } = getClaimProgress(claim, agreements);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Signing & documentation</div>
          <div className="font-display text-2xl mt-1">{completed} of {total} complete</div>
        </div>
        <div className="text-right">
          <div className="font-display text-3xl text-primary">{percent}%</div>
        </div>
      </div>

      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        {steps.map((s) => (
          <li key={s.key} className="flex items-start gap-2 text-sm">
            {s.done ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-muted-foreground/40 mt-0.5 flex-shrink-0" />
            )}
            <span className={s.done ? 'text-foreground/90' : 'text-muted-foreground'}>
              {s.label}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}