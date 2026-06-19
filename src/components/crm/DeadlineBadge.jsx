import React from 'react';
import { getDeadlineRisk, formatDeadlineDelta, getFollowUpRisk } from '@/lib/deadlineEngine';
import { AlertTriangle, Clock, CheckCircle } from 'lucide-react';

export default function DeadlineBadge({ deadlineDate, className = '' }) {
  const { risk, daysLeft } = getDeadlineRisk(deadlineDate);

  const Icon = daysLeft !== null && daysLeft < 0 ? AlertTriangle
    : daysLeft !== null && daysLeft <= 14 ? AlertTriangle
    : Clock;

  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${risk.color} ${className}`}>
      <Icon className="w-3 h-3" />
      {risk.label === 'On Track' ? formatDeadlineDelta(daysLeft) : risk.label}
    </span>
  );
}

export function FollowUpBadge({ followUpDate, className = '' }) {
  const result = getFollowUpRisk(followUpDate);
  if (!result) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${result.color} ${className}`}>
      <Clock className="w-3 h-3" />
      {result.label}
    </span>
  );
}

export function StageBadge({ stage, label, className = '' }) {
  const colors = {
    intake:     'bg-info-soft text-info border-info-soft',
    prep:       'bg-new-soft text-status-new border-new-soft',
    submission: 'bg-warning-soft text-warning border-warning-soft',
    resolution: 'bg-success-soft text-success border-success-soft',
  };
  return (
    <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full border ${colors[stage] || 'bg-muted text-muted-foreground border-border'} ${className}`}>
      {label}
    </span>
  );
}