import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Inbox, FileClock, AlertTriangle, Send } from 'lucide-react';
import { format } from 'date-fns';

const TONE_MAP = {
  default: { text: 'text-foreground', icon: 'text-info bg-info-soft', bar: 'bg-[hsl(var(--status-info))]' },
  warn: { text: 'text-warning', icon: 'text-warning bg-warning-soft', bar: 'bg-[hsl(var(--status-warning))]' },
  danger: { text: 'text-critical', icon: 'text-critical bg-critical-soft', bar: 'bg-[hsl(var(--status-critical))]' },
  success: { text: 'text-success', icon: 'text-success bg-success-soft', bar: 'bg-[hsl(var(--status-success))]' },
};

function Metric({ icon: Icon, label, value, sub, to, tone = 'default', pulse = false }) {
  const t = TONE_MAP[tone] || TONE_MAP.default;
  const content = (
    <Card className="p-4 h-full hover-lift relative overflow-hidden">
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${t.bar} opacity-70`} />
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
        <div className={`w-7 h-7 rounded-md flex items-center justify-center ${t.icon}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className={`font-display text-2xl mt-2 leading-tight flex items-center gap-2 ${t.text}`}>
        {value}
        {pulse && (
          <span className={`w-2 h-2 rounded-full ${t.bar} animate-pulse-soft`} />
        )}
      </div>
      {sub && <div className="text-xs text-muted-foreground mt-1 truncate">{sub}</div>}
    </Card>
  );
  return to ? <Link to={to} className="block">{content}</Link> : content;
}

export default function OpsMetricsRow({ metrics }) {
  const { leadsInReview, awaitingDocs, nextDeadline, overdueCount, dueIn7, submittedCount } = metrics;

  let deadlineValue = '—';
  let deadlineSub = 'No upcoming deadline';
  let deadlineTone = 'default';
  let deadlinePulse = false;
  if (nextDeadline) {
    const d = nextDeadline.daysLeft;
    deadlineValue = d < 0 ? `${Math.abs(d)}d overdue` : d === 0 ? 'Today' : `${d}d`;
    deadlineSub = `${nextDeadline.owner_name || 'Claim'} · ${format(new Date(nextDeadline.deadline_date), 'MMM d')}`;
    deadlineTone = d < 0 ? 'danger' : d <= 7 ? 'warn' : 'default';
    deadlinePulse = d <= 7;
  }

  return (
    <div>
      <h2 className="font-display text-2xl mb-4">Operations</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric
          icon={Inbox}
          label="Leads in review"
          value={leadsInReview}
          sub="New claims not yet worked"
          to="/workspace"
          tone="default"
        />
        <Metric
          icon={FileClock}
          label="Awaiting docs"
          value={awaitingDocs}
          sub="Active claims w/o signed agreement"
          to="/workspace"
          tone={awaitingDocs > 0 ? 'warn' : 'default'}
          pulse={awaitingDocs > 0}
        />
        <Metric
          icon={AlertTriangle}
          label="Days to next deadline"
          value={deadlineValue}
          sub={deadlineSub}
          to="/workspace"
          tone={deadlineTone}
          pulse={deadlinePulse}
        />
        <Metric
          icon={Send}
          label="Submitted"
          value={submittedCount}
          sub={overdueCount > 0 ? `${overdueCount} overdue · ${dueIn7} due ≤7d` : `${dueIn7} due within 7 days`}
          to="/workspace"
          tone={overdueCount > 0 ? 'danger' : 'success'}
        />
      </div>
    </div>
  );
}