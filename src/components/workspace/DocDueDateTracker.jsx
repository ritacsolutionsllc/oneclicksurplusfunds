import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, CheckCircle2, Bell, ChevronRight, CalendarDays, FileText } from 'lucide-react';
import { differenceInDays, format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function getUrgency(daysLeft) {
  if (daysLeft < 0) return { label: 'Overdue', cls: 'text-critical bg-critical-soft border-critical-soft', icon: AlertTriangle };
  if (daysLeft <= 3) return { label: `${daysLeft}d left`, cls: 'text-critical bg-critical-soft border-critical-soft', icon: AlertTriangle };
  if (daysLeft <= 7) return { label: `${daysLeft}d left`, cls: 'text-warning bg-warning-soft border-warning-soft', icon: Clock };
  if (daysLeft <= 14) return { label: `${daysLeft}d left`, cls: 'text-info bg-info-soft border-info-soft', icon: CalendarDays };
  return null;
}

export default function DocDueDateTracker({ claims }) {
  const [dismissed, setDismissed] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('dismissed_doc_alerts') || '[]')); }
    catch { return new Set(); }
  });

  // Build alerts from claims that have a deadline_date and are not paid/closed
  const alerts = useMemo(() => {
    const today = new Date();
    const active = (claims || []).filter(
      (c) => c.deadline_date && !['paid', 'closed', 'expired', 'denied'].includes(c.status) && !['paid', 'closed', 'expired', 'denied'].includes(c.claim_stage)
    );

    return active
      .map((c) => {
        let deadline;
        try { deadline = parseISO(c.deadline_date); } catch { return null; }
        if (isNaN(deadline)) return null;
        const daysLeft = differenceInDays(deadline, today);
        const urgency = getUrgency(daysLeft);
        if (!urgency) return null; // only show claims within 14 days
        return { claim: c, daysLeft, deadline, urgency };
      })
      .filter(Boolean)
      .filter((a) => !dismissed.has(a.claim.id))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [claims, dismissed]);

  const dismissAlert = (claimId) => {
    const next = new Set(dismissed);
    next.add(claimId);
    setDismissed(next);
    localStorage.setItem('dismissed_doc_alerts', JSON.stringify([...next]));
    toast.success('Alert dismissed for today');
  };

  if (alerts.length === 0) return null;

  const critical = alerts.filter((a) => a.daysLeft <= 3);
  const warning = alerts.filter((a) => a.daysLeft > 3 && a.daysLeft <= 7);
  const upcoming = alerts.filter((a) => a.daysLeft > 7);

  return (
    <Card className="border-warning-soft overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 bg-warning-soft border-b border-warning-soft">
        <Bell className="w-4 h-4 text-warning" />
        <div>
          <span className="font-semibold text-sm text-warning">Document Deadline Tracker</span>
          <span className="text-xs text-muted-foreground ml-2">{alerts.length} claim{alerts.length !== 1 ? 's' : ''} need attention within 14 days</span>
        </div>
      </div>

      <div className="divide-y divide-border">
        {alerts.map(({ claim, daysLeft, deadline, urgency }) => {
          const UrgencyIcon = urgency.icon;
          return (
            <div key={claim.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 transition-colors">
              <div className={cn('shrink-0 w-8 h-8 rounded-lg flex items-center justify-center border', urgency.cls)}>
                <UrgencyIcon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{claim.owner_name || 'Unnamed'}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                  <span>{claim.county_name}{claim.state ? `, ${claim.state}` : ''}</span>
                  {claim.amount && <span className="text-muted-foreground/60">·</span>}
                  {claim.amount && <span>${Number(claim.amount).toLocaleString()}</span>}
                  <span className="text-muted-foreground/60">·</span>
                  <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {claim.missing_docs_count > 0 ? `${claim.missing_docs_count} docs missing` : 'Deadline'}: {format(deadline, 'MMM d, yyyy')}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={cn('text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full border font-medium', urgency.cls)}>
                  {urgency.label}
                </span>
                <button
                  onClick={() => dismissAlert(claim.id)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-muted"
                >
                  Dismiss
                </button>
                <Link to={`/workspace/${claim.id}`}>
                  <Button size="sm" variant="outline" className="h-7 text-xs">
                    Open <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {critical.length > 0 && (
        <div className="px-5 py-3 bg-critical-soft border-t border-critical-soft text-xs text-critical font-medium">
          ⚠ {critical.length} claim{critical.length !== 1 ? 's' : ''} {critical[0].daysLeft < 0 ? 'are overdue' : 'expire within 3 days'} — act immediately.
        </div>
      )}
    </Card>
  );
}