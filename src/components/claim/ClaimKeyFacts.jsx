import React from 'react';
import { differenceInCalendarDays, format } from 'date-fns';
import { CalendarClock, Flag, GitBranch } from 'lucide-react';
import { CLAIM_STAGE_LABEL, CLAIM_PRIORITY_LABEL, legacyStatusToStage } from '@/lib/claimStageLabels';

const PRIORITY_TONE = {
  urgent: 'text-critical bg-critical-soft border-critical-soft',
  high: 'text-warning bg-warning-soft border-warning-soft',
  medium: 'text-info bg-info-soft border-info-soft',
  low: 'text-muted-foreground bg-muted border-border',
};

function deadlineTone(days) {
  if (days == null) return 'text-muted-foreground bg-muted border-border';
  if (days < 0) return 'text-critical bg-critical-soft border-critical-soft';
  if (days <= 14) return 'text-warning bg-warning-soft border-warning-soft';
  return 'text-success bg-success-soft border-success-soft';
}

function Chip({ icon: Icon, label, value, tone }) {
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm ${tone}`}>
      <Icon className="w-3.5 h-3.5" />
      <span className="text-[10px] tracking-widest uppercase opacity-70">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

export default function ClaimKeyFacts({ claim }) {
  const stage = claim?.claim_stage || legacyStatusToStage(claim?.status);
  const priority = claim?.priority || 'medium';

  let deadlineValue = 'Not set';
  let days = null;
  if (claim?.deadline_date) {
    days = differenceInCalendarDays(new Date(claim.deadline_date), new Date());
    const dateStr = format(new Date(claim.deadline_date), 'MMM d, yyyy');
    deadlineValue =
      days < 0 ? `${dateStr} · ${Math.abs(days)}d overdue`
      : days === 0 ? `${dateStr} · today`
      : `${dateStr} · ${days}d left`;
  }

  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <Chip icon={CalendarClock} label="Deadline" value={deadlineValue} tone={deadlineTone(days)} />
      <Chip icon={Flag} label="Priority" value={CLAIM_PRIORITY_LABEL[priority] || priority} tone={PRIORITY_TONE[priority] || PRIORITY_TONE.medium} />
      <Chip icon={GitBranch} label="Stage" value={CLAIM_STAGE_LABEL[stage] || stage} tone="text-foreground bg-card border-border" />
    </div>
  );
}