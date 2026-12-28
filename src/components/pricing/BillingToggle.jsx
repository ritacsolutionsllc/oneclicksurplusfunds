import React from 'react';
import { cn } from '@/lib/utils';

const OPTIONS = [
  { key: 'monthly', label: 'Monthly' },
  { key: 'annual', label: 'Annual', note: 'Save 20%' },
];

export default function BillingToggle({ value, onChange }) {
  return (
    <div role="group" aria-label="Billing period" className="inline-flex items-center gap-1 bg-muted rounded-full p-1">
      {OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          aria-pressed={value === opt.key}
          onClick={() => onChange(opt.key)}
          className={cn(
            'px-5 py-2 rounded-full text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === opt.key ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {opt.label}
          {opt.note && <span className="text-success font-semibold ml-1.5">{opt.note}</span>}
        </button>
      ))}
    </div>
  );
}
