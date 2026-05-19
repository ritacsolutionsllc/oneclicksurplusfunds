import React from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ProBadge({ variant = 'default', className }) {
  if (variant === 'lock') {
    return (
      <span className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] tracking-widest uppercase bg-foreground/5 text-muted-foreground border border-border',
        className
      )}>
        <Lock className="w-3 h-3" /> Pro
      </span>
    );
  }
  return (
    <span className={cn(
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] tracking-widest uppercase bg-accent text-accent-foreground font-semibold',
      className
    )}>
      <Sparkles className="w-3 h-3" /> Pro
    </span>
  );
}