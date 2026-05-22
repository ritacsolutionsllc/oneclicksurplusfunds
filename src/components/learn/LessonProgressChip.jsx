import React from 'react';
import { Circle, PlayCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const VARIANTS = {
  not_started: { Icon: Circle, label: 'Not started', cls: 'text-muted-foreground bg-muted' },
  in_progress: { Icon: PlayCircle, label: 'In progress', cls: 'text-info bg-info-soft' },
  completed: { Icon: CheckCircle2, label: 'Completed', cls: 'text-success bg-success-soft' },
};

/**
 * Tiny status chip for a lesson. Read-only by default; pass `onClick` to make it actionable.
 */
export default function LessonProgressChip({ status = 'not_started', onClick, size = 'sm' }) {
  const v = VARIANTS[status] || VARIANTS.not_started;
  const Icon = v.Icon;
  const Tag = onClick ? 'button' : 'span';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium',
        size === 'sm' ? 'text-[10px] px-2 py-0.5 tracking-wider uppercase' : 'text-xs px-2.5 py-1',
        v.cls,
        onClick && 'hover:opacity-80 transition-opacity cursor-pointer'
      )}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {v.label}
    </Tag>
  );
}