import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle, FileWarning, Target, Sparkles, ArrowRight, ChevronRight, Lock, Send,
} from 'lucide-react';
import { formatCurrency, hasProAccess } from '@/lib/plan';
import { CLAIM_STAGE_LABEL } from '@/lib/claimStageLabels';
import {
  buildOverdueTasks, buildMissingDocsQueue, buildNextActionsQueue, buildLeadsReadyToConvert,
  buildAwaitingResponseQueue, effectiveStage,
} from '@/lib/dashboardQueues';

const TABS = [
  { id: 'next',      label: "Today's actions", icon: Target,        tone: 'info' },
  { id: 'overdue',   label: 'Overdue tasks',   icon: AlertTriangle, tone: 'critical' },
  { id: 'docs',      label: 'Missing docs',    icon: FileWarning,   tone: 'warning' },
  { id: 'awaiting',  label: 'Awaiting reply',  icon: Send,          tone: 'teal' },
  { id: 'leads',     label: 'Leads ready',     icon: Sparkles,      tone: 'new' },
];

const TONE_CLS = {
  info: 'text-info bg-info-soft',
  critical: 'text-critical bg-critical-soft',
  warning: 'text-warning bg-warning-soft',
  teal: 'text-[hsl(var(--status-teal))] bg-[hsl(var(--status-teal)/0.12)]',
  new: 'text-status-new bg-new-soft',
};

export default function ActionQueues({ claims = [], user }) {
  const [tab, setTab] = useState('next');
  const userIsPro = hasProAccess(user?.plan);

  const { data: tasks = [] } = useQuery({
    queryKey: ['dashboard_tasks', user?.email],
    queryFn: () => base44.entities.Task.list('-created_date', 300),
    enabled: !!user,
  });

  const { data: documents = [] } = useQuery({
    queryKey: ['dashboard_docs', user?.email],
    queryFn: () => base44.entities.ClaimDocument.list('-created_date', 500),
    enabled: !!user,
  });

  const { data: leads = [] } = useQuery({
    queryKey: ['dashboard_leads', user?.email],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-created_date', limit: 100 });
      return res.data.items || [];
    },
    enabled: !!user,
    staleTime: 60 * 1000,
  });

  const overdue = useMemo(() => buildOverdueTasks(tasks, claims), [tasks, claims]);
  const missingDocs = useMemo(() => buildMissingDocsQueue(documents, claims), [documents, claims]);
  const nextActions = useMemo(() => buildNextActionsQueue(claims), [claims]);
  const awaiting = useMemo(() => buildAwaitingResponseQueue(claims), [claims]);
  const leadsReady = useMemo(() => buildLeadsReadyToConvert(leads), [leads]);

  const counts = {
    next: nextActions.length,
    overdue: overdue.length,
    docs: missingDocs.length,
    awaiting: awaiting.length,
    leads: leadsReady.length,
  };

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/30">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="font-display text-xl">Action queues</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Everything that needs you today.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              const count = counts[t.id];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors border ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card border-border hover:bg-muted'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                  {count > 0 && (
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${active ? 'bg-primary-foreground/20' : TONE_CLS[t.tone]}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="divide-y divide-border">
        {tab === 'next' && <NextActionsView rows={nextActions} />}
        {tab === 'overdue' && <OverdueView rows={overdue} />}
        {tab === 'docs' && <MissingDocsView rows={missingDocs} />}
        {tab === 'awaiting' && <AwaitingView rows={awaiting} />}
        {tab === 'leads' && <LeadsReadyView rows={leadsReady} userIsPro={userIsPro} />}
      </div>
    </Card>
  );
}

function AwaitingView({ rows }) {
  if (rows.length === 0) return <Empty message="Nothing awaiting county response right now." />;
  return rows.slice(0, 8).map(({ claim, daysSinceFiled }) => (
    <Link key={claim.id} to={`/workspace/${claim.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{claim.owner_name || '—'}</div>
        <div className="text-xs text-muted-foreground mt-0.5 truncate">
          {claim.county_name} · {formatCurrency(claim.amount)} · <span className="uppercase tracking-wider text-[10px]">{CLAIM_STAGE_LABEL[effectiveStage(claim)]}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 ml-3">
        {daysSinceFiled != null && (
          <span className={`text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded font-medium ${daysSinceFiled > 60 ? 'bg-critical-soft text-critical' : 'bg-[hsl(var(--status-teal)/0.12)] text-[hsl(var(--status-teal))]'}`}>
            {daysSinceFiled}d filed
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </div>
    </Link>
  ));
}

// --- views -------------------------------------------------------------------

function Empty({ message }) {
  return <div className="px-5 py-10 text-center text-sm text-muted-foreground italic">{message}</div>;
}

function NextActionsView({ rows }) {
  if (rows.length === 0) return <Empty message="No pending next actions. Set one on any active claim." />;
  return rows.slice(0, 8).map((c) => (
    <Link key={c.id} to={`/workspace/${c.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{c.next_action}</div>
        <div className="text-xs text-muted-foreground mt-0.5 truncate">
          {c.owner_name || '—'} · {c.county_name} · <span className="uppercase tracking-wider text-[10px]">{CLAIM_STAGE_LABEL[effectiveStage(c)]}</span>
        </div>
      </div>
      <div className="flex items-center gap-3 ml-3">
        {c.priority && c.priority !== 'medium' && (
          <span className={`text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded ${c.priority === 'urgent' || c.priority === 'high' ? 'bg-critical-soft text-critical' : 'bg-muted text-muted-foreground'}`}>
            {c.priority}
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </div>
    </Link>
  ));
}

function OverdueView({ rows }) {
  if (rows.length === 0) return <Empty message="No overdue tasks. Nice work staying on top of it." />;
  return rows.slice(0, 8).map(({ task, claim, daysOverdue }) => (
    <Link key={task.id} to={`/workspace/${claim.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{task.title}</div>
        <div className="text-xs text-muted-foreground mt-0.5 truncate">
          {claim.owner_name || '—'} · {claim.county_name}
        </div>
      </div>
      <div className="flex items-center gap-3 ml-3">
        <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-critical-soft text-critical font-medium">
          {daysOverdue}d late
        </span>
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </div>
    </Link>
  ));
}

function MissingDocsView({ rows }) {
  if (rows.length === 0) return <Empty message="All active claims have complete document packets." />;
  return rows.slice(0, 8).map(({ claim, missing, in_progress }) => (
    <Link key={claim.id} to={`/workspace/${claim.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{claim.owner_name || '—'}</div>
        <div className="text-xs text-muted-foreground mt-0.5 truncate">
          {claim.county_name} · <span className="uppercase tracking-wider text-[10px]">{CLAIM_STAGE_LABEL[effectiveStage(claim)]}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 ml-3">
        {missing > 0 && (
          <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-critical-soft text-critical font-medium">
            {missing} missing
          </span>
        )}
        {in_progress > 0 && (
          <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-warning-soft text-warning font-medium">
            {in_progress} wip
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </div>
    </Link>
  ));
}

function LeadsReadyView({ rows, userIsPro }) {
  if (rows.length === 0) {
    return (
      <div className="px-5 py-10 text-center">
        <div className="text-sm text-muted-foreground italic mb-3">No fresh leads in queue.</div>
        <Link to="/leads"><Button variant="outline" size="sm">Browse Lead Finder <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
      </div>
    );
  }
  return (
    <>
      {rows.slice(0, 8).map((l) => (
        <Link key={l.id} to="/leads" className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">
              {userIsPro ? (l.owner_name || '—') : '••• Locked'}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5 truncate">
              {l.county_slug} · {l.sale_date ? `sold ${l.sale_date}` : 'no sale date'}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-3">
            <span className="text-sm font-display">{userIsPro ? formatCurrency(l.surplus_amount) : <Lock className="w-3.5 h-3.5 inline" />}</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>
        </Link>
      ))}
      <div className="px-5 py-3 bg-muted/20">
        <Link to="/leads" className="text-xs text-primary hover:underline flex items-center gap-1">
          Open Lead Finder to convert <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </>
  );
}