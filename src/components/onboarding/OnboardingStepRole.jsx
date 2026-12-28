import React from 'react';
import { cn } from '@/lib/utils';
import { User, Users, Check } from 'lucide-react';

const ROLES = [
  {
    key: 'individual',
    title: 'Individual filer',
    blurb: 'I research, contact, and file claims myself.',
    detail: 'Personal workspace · solo pipeline · your own counties',
    icon: User,
  },
  {
    key: 'agency',
    title: 'Agency team member',
    blurb: 'I work claims with a team in one shared workspace.',
    detail: 'Shared workspace · seats for closers and VAs · team pipeline',
    icon: Users,
  },
];

export default function OnboardingStepRole({ value, onChange }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1">How will you use OneClick Surplus Funds?</h2>
      <p className="text-muted-foreground mb-6">
        We'll tailor the setup steps and your workspace to match.
      </p>
      <div className="space-y-3">
        {ROLES.map((role) => {
          const Icon = role.icon;
          const selected = value === role.key;
          return (
            <button
              key={role.key}
              onClick={() => onChange(role.key)}
              className={cn(
                'w-full text-left flex items-start gap-4 px-5 py-4 rounded-xl border transition-all relative',
                selected ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/40'
              )}
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div className="pr-6">
                <div className="font-medium text-foreground">{role.title}</div>
                <div className="text-sm text-muted-foreground">{role.blurb}</div>
                <div className="text-[11px] text-muted-foreground/80 mt-1">{role.detail}</div>
              </div>
              {selected && <Check className="w-4 h-4 text-primary absolute top-4 right-4" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}