import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, differenceInCalendarDays } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { ACTIVE_CLAIM_STATUSES, formatCurrency } from '@/lib/plan';
import { getClaimProgress } from '@/lib/claimProgress';
import { DollarSign, Briefcase, Phone, FileCheck, CheckCircle2, FileSignature, ListChecks, CalendarClock, ChevronRight } from 'lucide-react';

const STATUS_CARDS = [
  { id: 'open', title: 'New', icon: Briefcase, color: 'text-muted-foreground' },
  { id: 'in_progress', title: 'Contacted', icon: Phone, color: 'text-blue-600' },
  { id: 'submitted', title: 'Signed', icon: FileCheck, color: 'text-purple-600' },
  { id: 'paid', title: 'Paid', icon: CheckCircle2, color: 'text-green-600' },
];

export default function WorkspaceSummary({ claims }) {
  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements', 'all'],
    queryFn: () => base44.entities.Agreement.list('-created_date', 500),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', 'workspace-summary'],
    queryFn: () => base44.entities.Task.list('due_date', 100),
  });

  const stats = useMemo(() => {
    const activeClaims = claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
    const recovered = claims
      .filter((c) => c.status === 'paid')
      .reduce((sum, c) => sum + (c.paid_amount || c.amount || 0), 0);
    const activeValue = activeClaims.reduce((sum, c) => sum + (c.amount || 0), 0);

    const counts = {};
    for (const c of claims) {
      counts[c.status] = (counts[c.status] || 0) + 1;
    }

    const inFlight = claims.filter((c) => c.status !== 'paid' && c.status !== 'closed' && c.status !== 'rejected');
    let totalPercent = 0;
    let signedCount = 0;
    for (const c of inFlight) {
      const claimAgreements = agreements.filter((a) => a.claim_id === c.id);
      const { percent } = getClaimProgress(c, claimAgreements);
      totalPercent += percent;
      if (claimAgreements.some((a) => a.status === 'signed')) signedCount++;
    }
    const avgPercent = inFlight.length ? Math.round(totalPercent / inFlight.length) : 0;

    const today = new Date();
    const upcomingTasks = tasks
      .filter((task) => task.due_date && !task.completed_at)
      .map((task) => ({
        ...task,
        daysLeft: differenceInCalendarDays(new Date(task.due_date), today),
        claim: claims.find((claim) => claim.id === task.claim_id),
      }))
      .filter((task) => task.daysLeft <= 14)
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
      .slice(0, 6);

    return {
      recovered,
      activeValue,
      counts,
      activeCount: activeClaims.length,
      totalCount: claims.length,
      avgPercent,
      signedCount,
      inFlightCount: inFlight.length,
      upcomingTasks,
    };
  }, [claims, agreements, tasks]);

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-2xl">Workspace summary</h2>
          <p className="text-sm text-muted-foreground mt-1">Active claims, upcoming tasks, and status totals at a glance.</p>
        </div>
        <Link to="/workspace?view=all_active" className="text-sm text-primary hover:underline">
          View all claims
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary-foreground/80">
            <Briefcase className="w-3.5 h-3.5" /> Active claims
          </div>
          <div className="font-display text-3xl mt-2 leading-none">{stats.activeCount}</div>
          <div className="text-xs text-primary-foreground/70 mt-2">
            {formatCurrency(stats.activeValue)} active pipeline value
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
            <ListChecks className="w-3.5 h-3.5 text-accent" /> Upcoming tasks
          </div>
          <div className="font-display text-3xl mt-2 leading-none">{stats.upcomingTasks.length}</div>
          <div className="text-xs text-muted-foreground mt-2">due within 14 days or overdue</div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
            <FileSignature className="w-3.5 h-3.5 text-accent" /> Documentation
          </div>
          <div className="font-display text-3xl mt-2 leading-none">{stats.avgPercent}%</div>
          <div className="text-xs text-muted-foreground mt-2">
            {stats.signedCount} signed {stats.signedCount === 1 ? 'agreement' : 'agreements'}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
            <DollarSign className="w-3.5 h-3.5 text-success" /> Total recovered
          </div>
          <div className="font-display text-3xl mt-2 leading-none">{formatCurrency(stats.recovered)}</div>
          <div className="text-xs text-muted-foreground mt-2">
            {stats.counts.paid || 0} paid {stats.counts.paid === 1 ? 'claim' : 'claims'}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground mb-4">
            <CalendarClock className="w-3.5 h-3.5 text-primary" /> Upcoming tasks
          </div>
          {stats.upcomingTasks.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">No overdue or upcoming tasks in the next 14 days.</div>
          ) : (
            <div className="divide-y divide-border">
              {stats.upcomingTasks.map((task) => {
                const content = (
                  <div className="flex items-center gap-3 py-3 hover:bg-muted/30 -mx-2 px-2 rounded-md transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{task.title}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {task.claim?.owner_name || 'Unlinked task'}{task.claim?.county_name ? ` · ${task.claim.county_name}, ${task.claim.state || ''}` : ''}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className={task.daysLeft < 0 ? 'text-xs font-medium text-destructive' : task.daysLeft <= 3 ? 'text-xs font-medium text-accent-foreground' : 'text-xs font-medium text-foreground'}>
                        {task.daysLeft < 0 ? `${Math.abs(task.daysLeft)}d overdue` : task.daysLeft === 0 ? 'Today' : `${task.daysLeft}d left`}
                      </div>
                      <div className="text-[10px] text-muted-foreground">{format(new Date(task.due_date), 'MMM d')}</div>
                    </div>
                    {task.claim_id && <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  </div>
                );

                return task.claim_id ? (
                  <Link key={task.id} to={`/workspace/${task.claim_id}`}>{content}</Link>
                ) : (
                  <div key={task.id}>{content}</div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground mb-4">
            <CheckCircle2 className="w-3.5 h-3.5 text-success" /> Status totals
          </div>
          <div className="space-y-3">
            {STATUS_CARDS.map((s) => {
              const Icon = s.icon;
              const count = stats.counts[s.id] || 0;
              const percent = stats.totalCount ? Math.round((count / stats.totalCount) * 100) : 0;
              return (
                <div key={s.id}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-3.5 h-3.5 ${s.color}`} />
                      <span>{s.title}</span>
                    </div>
                    <span className="font-medium">{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </section>
  );
}