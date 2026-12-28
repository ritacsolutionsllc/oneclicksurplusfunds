import React from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import { PLAN_CATALOG, planPrice } from '@/lib/planCatalog';

export default function OnboardingStepPlan({ value, onChange, recommendedKey }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1">Choose a plan to start</h2>
      <p className="text-muted-foreground mb-6">Start free or pick a paid tier — you can change anytime.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PLAN_CATALOG.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={value === p.id}
            onClick={() => onChange(p.id)}
            className={cn(
              'text-left px-5 py-4 rounded-xl border transition-all relative',
              value === p.id ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/40'
            )}
          >
            {value === p.id && <Check className="w-4 h-4 text-primary absolute top-4 right-4" />}
            <div className="font-display text-xl">{p.name}</div>
            <div className="text-primary font-semibold">{planPrice(p)}{p.keys ? '/mo' : ''}</div>
            {recommendedKey === p.id && (
              <div className="text-[10px] tracking-[0.18em] uppercase text-primary/80 mt-1">Recommended for teams</div>
            )}
            <div className="text-sm text-muted-foreground mt-1">{p.blurb}</div>
          </button>
        ))}
      </div>
    </div>
  );
}