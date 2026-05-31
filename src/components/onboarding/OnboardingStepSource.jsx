import React from 'react';
import { cn } from '@/lib/utils';
import { Landmark, Gavel, Layers } from 'lucide-react';

const SOURCES = [
  { key: 'county', label: 'County records', desc: 'Tax-sale overage & surplus lists published by counties.', icon: Landmark },
  { key: 'court', label: 'Court filings', desc: 'Mortgage-foreclosure surplus from court-supervised sales.', icon: Gavel },
  { key: 'both', label: 'Both', desc: 'Cast the widest net across county and court sources.', icon: Layers },
];

export default function OnboardingStepSource({ value, onChange }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1">Where do your leads come from?</h2>
      <p className="text-muted-foreground mb-6">Choose your preferred lead source to tailor your workspace.</p>
      <div className="space-y-3">
        {SOURCES.map((s) => (
          <button
            key={s.key}
            onClick={() => onChange(s.key)}
            className={cn(
              'w-full text-left flex items-start gap-4 px-5 py-4 rounded-xl border transition-all',
              value === s.key
                ? 'border-primary bg-primary/10'
                : 'border-border bg-background hover:border-primary/40'
            )}
          >
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <s.icon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="font-medium text-foreground">{s.label}</div>
              <div className="text-sm text-muted-foreground">{s.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}