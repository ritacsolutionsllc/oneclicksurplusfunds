import React from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

const PLANS = [
  { key: 'free', name: 'Free', price: '$0', blurb: 'Sample data & demo counties.' },
  { key: 'starter', name: 'Starter', price: '$49/mo', blurb: 'Full lists, templates, claim tracking.' },
  { key: 'pro', name: 'Pro', price: '$99/mo', blurb: 'OSINT, enrichment, research & Pro Hub.' },
  { key: 'agency', name: 'Agency', price: '$249/mo', blurb: 'Team workspace, outreach & marketplace.' },
];

export default function OnboardingStepPlan({ value, onChange, recommendedKey }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1">Choose a plan to start</h2>
      <p className="text-muted-foreground mb-6">Start free or pick a paid tier — you can change anytime.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PLANS.map((p) => (
          <button
            key={p.key}
            onClick={() => onChange(p.key)}
            className={cn(
              'text-left px-5 py-4 rounded-xl border transition-all relative',
              value === p.key ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/40'
            )}
          >
            {value === p.key && <Check className="w-4 h-4 text-primary absolute top-4 right-4" />}
            <div className="font-display text-xl">{p.name}</div>
            <div className="text-primary font-semibold">{p.price}</div>
            {recommendedKey === p.key && (
              <div className="text-[10px] tracking-[0.18em] uppercase text-primary/80 mt-1">Recommended for teams</div>
            )}
            <div className="text-sm text-muted-foreground mt-1">{p.blurb}</div>
          </button>
        ))}
      </div>
    </div>
  );
}