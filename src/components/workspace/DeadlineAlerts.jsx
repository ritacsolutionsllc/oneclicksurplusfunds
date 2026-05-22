import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { differenceInCalendarDays, format } from 'date-fns';
import { AlertTriangle, Clock, ChevronRight } from 'lucide-react';
import { ACTIVE_CLAIM_STATUSES, formatCurrency } from '@/lib/plan';

export default function DeadlineAlerts({ claims }) {
  const today = new Date();
  const upcoming = claims
    .filter((c) => c.deadline_date && ACTIVE_CLAIM_STATUSES.includes(c.status))
    .map((c) => ({ ...c, daysLeft: differenceInCalendarDays(new Date(c.deadline_date), today) }))
    .filter((c) => c.daysLeft <= 30)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcoming.length === 0) return null;

  const overdue = upcoming.filter((c) => c.daysLeft < 0);
  const soon = upcoming.filter((c) => c.daysLeft >= 0);

  return (
    <Card className="p-5 border-destructive/30 bg-destructive/5">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-destructive" />
        <h3 className="font-display text-lg">Deadlines need attention</h3>
        <span className="text-[10px] tracking-widest uppercase text-muted-foreground ml-auto">
          {overdue.length > 0 && <span className="text-destructive mr-2">{overdue.length} overdue</span>}
          {soon.length} within 30 days
        </span>
      </div>
      <div className="space-y-1.5 max-h-72 overflow-y-auto">
        {upcoming.map((c) => (
          <Link
            key={c.id}
            to={`/workspace/${c.id}`}
            className="flex items-center gap-3 px-3 py-2 rounded-md bg-card border border-border hover:bg-muted/40 transition-colors"
          >
            <Clock className={`w-3.5 h-3.5 flex-shrink-0 ${c.daysLeft < 0 ? 'text-destructive' : c.daysLeft <= 7 ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{c.owner_name || '—'}</div>
              <div className="text-xs text-muted-foreground truncate">
                {[c.county_name, c.state].filter(Boolean).join(', ') || '—'}
                {c.amount ? ` · ${formatCurrency(c.amount)}` : ''}
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className={`text-xs font-medium ${c.daysLeft < 0 ? 'text-destructive' : c.daysLeft <= 7 ? 'text-accent-foreground' : 'text-foreground'}`}>
                {c.daysLeft < 0 ? `${Math.abs(c.daysLeft)}d overdue` : c.daysLeft === 0 ? 'Today' : `${c.daysLeft}d left`}
              </div>
              <div className="text-[10px] text-muted-foreground">{format(new Date(c.deadline_date), 'MMM d')}</div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </Card>
  );
}