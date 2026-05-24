import React from 'react';
import { cn } from '@/lib/utils';
import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';

export default function ConfidenceBadge({ score, size = 'md' }) {
  const tier = score >= 80 ? 'high' : score >= 50 ? 'medium' : score > 0 ? 'low' : 'none';
  const cfg = {
    high: { label: 'High confidence', icon: ShieldCheck, cls: 'bg-success-soft text-success border-success-soft' },
    medium: { label: 'Needs review', icon: ShieldAlert, cls: 'bg-warning-soft text-warning border-warning-soft' },
    low: { label: 'Low confidence', icon: ShieldAlert, cls: 'bg-critical-soft text-critical border-critical-soft' },
    none: { label: 'No match', icon: ShieldX, cls: 'bg-muted text-muted-foreground border-border' },
  }[tier];
  const Icon = cfg.icon;
  const sizeCls = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border font-medium', sizeCls, cfg.cls)}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {cfg.label} · {score}
    </span>
  );
}