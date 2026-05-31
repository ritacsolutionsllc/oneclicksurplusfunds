import React from 'react';
import { STATE_COORDS } from '@/lib/stateCoords';
import { cn } from '@/lib/utils';

const STATES = Object.entries(STATE_COORDS)
  .map(([code, { name }]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

export default function OnboardingStepState({ value, onChange }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1">Which state are you working in?</h2>
      <p className="text-muted-foreground mb-6">Pick your primary state. You can work more states later.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[360px] overflow-y-auto pr-1">
        {STATES.map((s) => (
          <button
            key={s.code}
            onClick={() => onChange(s.code)}
            className={cn(
              'text-left px-4 py-3 rounded-lg border text-sm transition-all',
              value === s.code
                ? 'border-primary bg-primary/10 text-foreground font-medium'
                : 'border-border bg-background hover:border-primary/40'
            )}
          >
            {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}