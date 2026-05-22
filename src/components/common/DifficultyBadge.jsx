import React from 'react';
import { getDifficulty } from '@/lib/countyDifficulty';

export default function DifficultyBadge({ county, size = 'sm', showLabel = true }) {
  const d = getDifficulty(county);
  if (!d) return null;
  const sizeClasses = size === 'lg'
    ? 'text-xs px-2.5 py-1'
    : 'text-[10px] px-2 py-0.5';
  return (
    <span
      title={d.description}
      className={`inline-flex items-center rounded-full border tracking-widest uppercase font-medium ${sizeClasses} ${d.classes}`}
    >
      {showLabel ? d.label : d.label.charAt(0)}
    </span>
  );
}