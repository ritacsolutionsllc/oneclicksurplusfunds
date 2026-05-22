import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Inbox, FileClock, AlertTriangle, Send } from 'lucide-react';
import { format } from 'date-fns';

function Metric({ icon: Icon, label, value, sub, to, tone = 'default' }) {
  const toneClasses = {
    default: 'text-foreground',
    warn: 'text-accent-foreground',
    danger: 'text-destructive',
  };
  const content = (
    <Card className="p-4 h-full hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
        <Icon className={`w-4 h-4 ${toneClasses[tone]}`} />
      </div>
      <div className={`font-display text-2xl mt-2 leading-tight ${toneClasses[tone]}`}>{value}</div>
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
  if (nextDeadline) {
    const d = nextDeadline.daysLeft;
    deadlineValue = d < 0 ? `${Math.abs(d)}d overdue` : d === 0 ? 'Today' : `${d}d`;
    deadlineSub = `${nextDeadline.owner_name || 'Claim'} · ${format(new Date(nextDeadline.deadline_date), 'MMM d')}`;
    deadlineTone = d < 0 ? 'danger' : d <= 7 ? 'warn' : 'default';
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
        />
        <Metric
          icon={FileClock}
          label="Awaiting docs"
          value={awaitingDocs}
          sub="Active claims w/o signed agreement"
          to="/workspace"
          tone={awaitingDocs > 0 ? 'warn' : 'default'}
        />
        <Metric
          icon={AlertTriangle}
          label="Days to next deadline"
          value={deadlineValue}
          sub={deadlineSub}
          to="/workspace"
          tone={deadlineTone}
        />
        <Metric
          icon={Send}
          label="Submitted"
          value={submittedCount}
          sub={overdueCount > 0 ? `${overdueCount} overdue · ${dueIn7} due ≤7d` : `${dueIn7} due within 7 days`}
          to="/workspace"
          tone={overdueCount > 0 ? 'danger' : 'default'}
        />
      </div>
    </div>
  );
}