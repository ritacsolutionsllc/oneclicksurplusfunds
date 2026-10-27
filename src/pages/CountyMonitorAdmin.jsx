import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Navigate } from 'react-router-dom';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Activity, AlertTriangle, Plus, Play, CheckCircle, XCircle, Clock,
  Save, ChevronLeft, RefreshCw, Link2Off, Shield, FileSearch, BarChart2,
  TrendingUp, TrendingDown, Minus
} from 'lucide-react';
import {
  MONITOR_TARGET_TYPE_LABELS, MONITOR_CHECK_STATUS_LABELS, MONITOR_CHECK_STATUS_COLORS,
  CHANGE_TYPE_LABELS, CHANGE_TYPE_COLORS, DRIFT_SEVERITY_LABELS, DRIFT_SEVERITY_COLORS,
  REVIEW_TASK_TYPE_LABELS, REVIEW_TASK_STATUS_LABELS, REVIEW_TASK_STATUS_COLORS,
} from '@/lib/monitorEnums';

export default function CountyMonitorAdmin() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [tab, setTab] = useState('monitors');
  const [showMonitorForm, setShowMonitorForm] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState(null);
  const [runningId, setRunningId] = useState(null);

  // Hooks always first
  const { data: monitors = [], isLoading: monitorsLoading } = useQuery({
    queryKey: ['county_source_monitors'],
    queryFn: () => base44.entities.CountySourceMonitor.list('-created_date', 500),
  });

  const { data: changeEvents = [] } = useQuery({
    queryKey: ['county_change_events_all'],
    queryFn: () => base44.entities.CountyChangeEvent.list('-detected_at', 100),
  });

  const { data: reviewTasks = [] } = useQuery({
    queryKey: ['county_review_tasks_all'],
    queryFn: () => base44.entities.CountyReviewTask.list('-created_date', 100),
  });

  const saveMonitor = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.CountySourceMonitor.update(data.id, data)
      : base44.entities.CountySourceMonitor.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['county_source_monitors'] });
      setShowMonitorForm(false);
      setEditingMonitor(null);
      toast.success('Monitor saved');
    },
  });

  const deleteMonitor = useMutation({
    mutationFn: (id) => base44.entities.CountySourceMonitor.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_source_monitors'] }); toast.success('Monitor deleted'); },
  });

  // Self-heal only PROPOSES replacement URLs; an admin must confirm each one is official.
  const reviewCandidate = useMutation({
    mutationFn: ({ m, approve }) => base44.entities.CountySourceMonitor.update(m.id, approve
      ? { monitor_url: m.candidate_url, candidate_url: null, authority: 'official', verified_at: new Date().toISOString(),
          verification_source: m.candidate_url, active: true, fail_count: 0, error_type: null, last_error: '', cooldown_until: null,
          notes: `Candidate approved by ${user?.email || 'admin'} ${new Date().toISOString().slice(0, 10)}` }
      : { candidate_url: null, notes: `Candidate rejected by ${user?.email || 'admin'} ${new Date().toISOString().slice(0, 10)}: ${m.candidate_url}` }),
    onSuccess: (_, { approve }) => { qc.invalidateQueries({ queryKey: ['county_source_monitors'] }); toast.success(approve ? 'Candidate approved — monitor updated' : 'Candidate rejected'); },
    onError: () => toast.error('Could not update monitor'),
  });

  const updateTask = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CountyReviewTask.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_review_tasks_all'] }); toast.success('Task updated'); },
  });

  const markReviewed = useMutation({
    mutationFn: ({ id }) => base44.entities.CountyChangeEvent.update(id, { reviewed: true, reviewed_by: user?.email, reviewed_at: new Date().toISOString() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['county_change_events_all'] }),
  });

  const markAllReviewed = useMutation({
    mutationFn: () => Promise.all(
      changeEvents.filter(e => !e.reviewed).map(e =>
        base44.entities.CountyChangeEvent.update(e.id, { reviewed: true, reviewed_by: user?.email, reviewed_at: new Date().toISOString() })
      )
    ),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_change_events_all'] }); toast.success('All events marked reviewed'); },
  });

  const dismissDupeTasks = useMutation({
    mutationFn: () => {
      // Group by county+type, keep first open, dismiss exact-duplicate summaries
      const seen = new Set();
      const toDismiss = [];
      for (const t of reviewTasks.filter(t => t.status === 'open')) {
        const key = `${t.county_name}|${t.task_type}|${t.summary}`;
        if (seen.has(key)) { toDismiss.push(t.id); }
        else seen.add(key);
      }
      return Promise.all(toDismiss.map(id => base44.entities.CountyReviewTask.update(id, { status: 'dismissed' })));
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_review_tasks_all'] }); toast.success('Duplicate tasks dismissed'); },
  });

  const retryMonitor = useMutation({
    mutationFn: (id) => base44.entities.CountySourceMonitor.update(id, { fail_count: 0, last_check_status: 'scheduled', last_error: '', active: true }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_source_monitors'] }); toast.success('Monitor reset — will run next cycle'); },
  });

  const disableMonitor = useMutation({
    mutationFn: (id) => base44.entities.CountySourceMonitor.update(id, { active: false }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['county_source_monitors'] }); toast.success('Monitor disabled'); },
  });

  const runMonitor = async (monitorId) => {
    setRunningId(monitorId);
    try {
      const res = await base44.functions.invoke('runCountyMonitor', { monitor_id: monitorId });
      qc.invalidateQueries({ queryKey: ['county_source_monitors'] });
      qc.invalidateQueries({ queryKey: ['county_change_events_all'] });
      qc.invalidateQueries({ queryKey: ['county_review_tasks_all'] });
      const result = res.data?.results?.[0];
      if (result?.change_type && result.change_type !== 'no_change') {
        toast.warning(`Change detected: ${result.change_type} (${result.severity})`);
      } else {
        toast.success('Monitor ran — no change detected');
      }
    } catch (e) {
      toast.error('Monitor run failed: ' + e.message);
    } finally {
      setRunningId(null);
    }
  };

  if (user && user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const openTasks = reviewTasks.filter(t => t.status === 'open');
  const candidates = monitors.filter(m => m.candidate_url);
  const criticalEvents = changeEvents.filter(e => !e.reviewed && ['critical', 'high'].includes(e.drift_severity));

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Admin · Source Integrity</div>
          <h1 className="font-display text-3xl mt-1 flex items-center gap-2">
            <Activity className="w-7 h-7 text-primary" />
            County Source Monitor
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Track official county pages and PDFs for link changes, revision changes, and content drift.</p>
        </div>
        <div className="flex gap-2">
          {criticalEvents.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 dark:bg-red-950/30 border border-red-200 rounded text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              {criticalEvents.length} critical event{criticalEvents.length !== 1 ? 's' : ''}
            </div>
          )}
          <Button size="sm" onClick={() => { setEditingMonitor(null); setShowMonitorForm(true); }}>
            <Plus className="w-3.5 h-3.5 mr-1.5" /> New Monitor
          </Button>
        </div>
      </div>

      {/* Stat chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Active Monitors', val: monitors.filter(m => m.active).length, color: 'text-primary' },
          { label: 'Open Tasks', val: openTasks.length, color: openTasks.length > 0 ? 'text-orange-600' : 'text-green-600' },
          { label: 'Unreviewed Changes', val: changeEvents.filter(e => !e.reviewed).length, color: 'text-yellow-600' },
          { label: 'Critical Events', val: criticalEvents.length, color: criticalEvents.length > 0 ? 'text-red-600' : 'text-green-600' },
        ].map(({ label, val, color }) => (
          <Card key={label} className="p-3 text-center">
            <div className={`text-2xl font-bold ${color}`}>{val}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">{label}</div>
          </Card>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="monitors"><Activity className="w-3.5 h-3.5 mr-1.5" />Monitors ({monitors.length})</TabsTrigger>
          <TabsTrigger value="health"><BarChart2 className="w-3.5 h-3.5 mr-1.5" />Health</TabsTrigger>
          <TabsTrigger value="changes"><AlertTriangle className="w-3.5 h-3.5 mr-1.5" />Changes ({changeEvents.filter(e => !e.reviewed).length})</TabsTrigger>
          <TabsTrigger value="tasks"><Shield className="w-3.5 h-3.5 mr-1.5" />Tasks ({openTasks.length})</TabsTrigger>
          <TabsTrigger value="candidates"><FileSearch className="w-3.5 h-3.5 mr-1.5" />URL review ({candidates.length})</TabsTrigger>
        </TabsList>

        {/* ── Candidate URL review ── */}
        <TabsContent value="candidates" className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">
            When a source breaks, the scraper proposes a replacement URL but never switches on its own. Open each link and approve it
            only if it is the county's own official surplus/excess funds list.
          </p>
          {candidates.length === 0 && (
            <Card className="p-8 text-center text-sm text-muted-foreground">No proposed URLs waiting for review.</Card>
          )}
          {candidates.map(m => (
            <Card key={m.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="font-medium">{m.county_name}, {m.state}</p>
                <Badge variant="outline">{m.error_type || m.last_check_status || 'needs review'}</Badge>
              </div>
              <div className="text-xs space-y-1 break-all">
                <p><span className="text-muted-foreground">Current: </span><a href={m.monitor_url} target="_blank" rel="noopener noreferrer" className="underline">{m.monitor_url}</a></p>
                <p><span className="text-muted-foreground">Proposed: </span><a href={m.candidate_url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{m.candidate_url}</a></p>
                {m.last_error && <p className="text-muted-foreground">Last error: {m.last_error}</p>}
              </div>
              <div className="flex gap-2">
                <Button size="sm" disabled={reviewCandidate.isPending} onClick={() => reviewCandidate.mutate({ m, approve: true })}>
                  <CheckCircle className="w-3.5 h-3.5 mr-1" />Approve as official
                </Button>
                <Button size="sm" variant="outline" disabled={reviewCandidate.isPending} onClick={() => reviewCandidate.mutate({ m, approve: false })}>
                  <XCircle className="w-3.5 h-3.5 mr-1" />Reject
                </Button>
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* ── Monitors ── */}
        <TabsContent value="monitors" className="mt-4 space-y-4">
          {showMonitorForm && (
            <MonitorForm
              monitor={editingMonitor}
              onSave={(d) => saveMonitor.mutate(d)}
              onCancel={() => { setShowMonitorForm(false); setEditingMonitor(null); }}
              isSaving={saveMonitor.isPending}
            />
          )}
          {monitorsLoading ? (
            <div className="text-muted-foreground text-sm p-4">Loading…</div>
          ) : monitors.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">No monitors yet. Add one to start tracking official county sources.</div>
          ) : (
            <Card className="overflow-hidden">
              {monitors.map(m => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className="font-medium text-sm truncate">{m.county_name || m.monitor_url}</span>
                      <Badge variant="outline" className="text-[10px]">{MONITOR_TARGET_TYPE_LABELS[m.target_type]}</Badge>
                      {!m.active && <Badge className="text-[10px] bg-muted text-muted-foreground">Inactive</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{m.monitor_url}</div>
                    {m.last_check_at && (
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        Last check: {new Date(m.last_check_at).toLocaleString()} ·{' '}
                        <span className={`${MONITOR_CHECK_STATUS_COLORS[m.last_check_status]?.split(' ')[1] || ''}`}>
                          {MONITOR_CHECK_STATUS_LABELS[m.last_check_status]}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="sm" variant="outline" className="h-7 px-2 text-xs"
                      disabled={runningId === m.id}
                      onClick={() => runMonitor(m.id)}
                    >
                      {runningId === m.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditingMonitor(m); setShowMonitorForm(true); }}>Edit</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => { if (confirm('Delete monitor?')) deleteMonitor.mutate(m.id); }}>Del</Button>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        {/* ── Source Health Dashboard ── */}
        <TabsContent value="health" className="mt-4">
          <SourceHealthDashboard
            monitors={monitors}
            onRetry={(id) => retryMonitor.mutate(id)}
            onDisable={(id) => disableMonitor.mutate(id)}
            retryingId={retryMonitor.variables}
            disablingId={disableMonitor.variables}
          />
        </TabsContent>

        {/* ── Change Events ── */}
        <TabsContent value="changes" className="mt-4 space-y-3">
          {changeEvents.filter(e => !e.reviewed).length > 1 && (
            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => markAllReviewed.mutate()} disabled={markAllReviewed.isPending}>
                <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                {markAllReviewed.isPending ? 'Marking…' : `Mark all ${changeEvents.filter(e => !e.reviewed).length} reviewed`}
              </Button>
            </div>
          )}
          {changeEvents.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">No change events yet. Run a monitor to start detection.</div>
          ) : changeEvents.map(ev => (
            <Card key={ev.id} className={`p-4 ${ev.reviewed ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    <Badge className={`text-[10px] ${CHANGE_TYPE_COLORS[ev.change_type]}`}>{CHANGE_TYPE_LABELS[ev.change_type]}</Badge>
                    <Badge className={`text-[10px] ${DRIFT_SEVERITY_COLORS[ev.drift_severity]}`}>{DRIFT_SEVERITY_LABELS[ev.drift_severity]}</Badge>
                    {ev.reviewed && <Badge className="text-[10px] bg-green-100 text-green-800">Reviewed</Badge>}
                  </div>
                  <div className="font-medium text-sm">{ev.summary}</div>
                  {ev.diff_excerpt && (
                    <pre className="mt-2 text-[10px] text-muted-foreground bg-muted/40 rounded p-2 overflow-x-auto whitespace-pre-wrap max-h-24">{ev.diff_excerpt}</pre>
                  )}
                  <div className="text-[10px] text-muted-foreground mt-1">{ev.detected_at ? new Date(ev.detected_at).toLocaleString() : ''}</div>
                </div>
                {!ev.reviewed && (
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs shrink-0" onClick={() => markReviewed.mutate({ id: ev.id })}>
                    <CheckCircle className="w-3 h-3 mr-1" />Mark Reviewed
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* ── Review Tasks ── */}
        <TabsContent value="tasks" className="mt-4 space-y-3">
          {(() => {
            const seen = new Set();
            let dupeCount = 0;
            reviewTasks.filter(t => t.status === 'open').forEach(t => {
              const key = `${t.county_name}|${t.task_type}|${t.summary}`;
              if (seen.has(key)) dupeCount++;
              else seen.add(key);
            });
            return dupeCount > 0 ? (
              <div className="flex items-center justify-between p-3 rounded-lg bg-warning-soft border border-warning-soft">
                <span className="text-sm text-warning font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 inline mr-1.5" />
                  {dupeCount} duplicate tasks detected (same county + type)
                </span>
                <Button size="sm" variant="outline" onClick={() => dismissDupeTasks.mutate()} disabled={dismissDupeTasks.isPending}>
                  {dismissDupeTasks.isPending ? 'Dismissing…' : 'Dismiss duplicates'}
                </Button>
              </div>
            ) : null;
          })()}
          {reviewTasks.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm">No review tasks yet.</div>
          ) : reviewTasks.map(task => (
            <Card key={task.id} className={`p-4 ${['completed', 'dismissed'].includes(task.status) ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    <Badge className={`text-[10px] ${REVIEW_TASK_STATUS_COLORS[task.status]}`}>{REVIEW_TASK_STATUS_LABELS[task.status]}</Badge>
                    <Badge variant="outline" className="text-[10px]">{REVIEW_TASK_TYPE_LABELS[task.task_type]}</Badge>
                    <Badge className={`text-[10px] ${task.priority === 'critical' ? 'bg-red-100 text-red-800' : task.priority === 'high' ? 'bg-orange-100 text-orange-800' : 'bg-muted text-muted-foreground'}`}>
                      {task.priority}
                    </Badge>
                  </div>
                  <div className="font-medium text-sm">{task.summary}</div>
                  {task.instructions && <div className="text-xs text-muted-foreground mt-1">{task.instructions}</div>}
                  {task.due_date && <div className="text-[10px] text-muted-foreground mt-1">Due: {task.due_date}</div>}
                </div>
                {task.status === 'open' && (
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => updateTask.mutate({ id: task.id, data: { status: 'in_progress' } })}>Start</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-green-700" onClick={() => updateTask.mutate({ id: task.id, data: { status: 'completed', completed_at: new Date().toISOString() } })}>Complete</Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground" onClick={() => updateTask.mutate({ id: task.id, data: { status: 'dismissed' } })}>Dismiss</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Monitor Form ───────────────────────────────────────────────────────────────
const EMPTY_MONITOR = {
  county_name: '', county_slug: '', state: 'CA',
  target_type: 'county_page', monitor_url: '', active: true,
  check_frequency_hours: 24, css_selector_or_extraction_hint: '',
  ignore_patterns_json: '', notes: '',
};

// ── Source Health Dashboard ────────────────────────────────────────────────────

function SourceHealthDashboard({ monitors, onRetry, onDisable, retryingId, disablingId }) {
  const [filter, setFilter] = useState('all');

  const scored = monitors.map(m => ({
    ...m,
    health_score: (m.success_count || 0) * 2 - (m.fail_count || 0) * 5,
    parse_rate: m.parse_attempts > 0 ? Math.round((m.parse_success || 0) / m.parse_attempts * 100) : null,
  }));

  const filtered = scored.filter(m => {
    if (filter === 'broken') return (m.fail_count || 0) >= 3;
    if (filter === 'attention') return m.health_score < 0;
    if (filter === 'healthy') return m.health_score >= 0 && (m.fail_count || 0) < 3;
    return true;
  }).sort((a, b) => a.health_score - b.health_score);

  const broken = scored.filter(m => (m.fail_count || 0) >= 3).length;
  const needsAttention = scored.filter(m => m.health_score < 0).length;
  const healthy = scored.filter(m => m.health_score >= 0 && (m.fail_count || 0) < 3).length;

  return (
    <div className="space-y-4">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-3">
        <button onClick={() => setFilter('broken')} className={`p-3 rounded-lg border text-center transition-colors ${filter === 'broken' ? 'border-red-400 bg-red-50 dark:bg-red-950/30' : 'border-border hover:border-red-300'}`}>
          <div className="text-xl font-bold text-red-600">{broken}</div>
          <div className="text-[10px] text-muted-foreground">Broken (3+ fails)</div>
        </button>
        <button onClick={() => setFilter('attention')} className={`p-3 rounded-lg border text-center transition-colors ${filter === 'attention' ? 'border-orange-400 bg-orange-50 dark:bg-orange-950/30' : 'border-border hover:border-orange-300'}`}>
          <div className="text-xl font-bold text-orange-600">{needsAttention}</div>
          <div className="text-[10px] text-muted-foreground">Needs Attention</div>
        </button>
        <button onClick={() => setFilter('healthy')} className={`p-3 rounded-lg border text-center transition-colors ${filter === 'healthy' ? 'border-green-400 bg-green-50 dark:bg-green-950/30' : 'border-border hover:border-green-300'}`}>
          <div className="text-xl font-bold text-success">{healthy}</div>
          <div className="text-[10px] text-muted-foreground">Healthy</div>
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2">
        {['all', 'broken', 'attention', 'healthy'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1 text-xs rounded-full border transition-colors ${filter === f ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-foreground'}`}>
            {f === 'all' ? 'All' : f === 'broken' ? '🔴 Broken' : f === 'attention' ? '🟡 Needs Attention' : '🟢 Healthy'}
          </button>
        ))}
      </div>

      {/* Monitor health rows */}
      {filtered.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">No monitors match this filter.</div>
      ) : (
        <Card className="overflow-hidden">
          {filtered.map(m => {
            const isBroken = (m.fail_count || 0) >= 3;
            const isNegative = m.health_score < 0;
            const scoreColor = isBroken ? 'text-red-600' : isNegative ? 'text-orange-500' : 'text-success';
            const ScoreIcon = isBroken ? TrendingDown : isNegative ? Minus : TrendingUp;

            return (
              <div key={m.id} className={`px-4 py-3 border-b border-border last:border-0 ${isBroken ? 'bg-red-50/30 dark:bg-red-950/10' : ''}`}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-medium text-sm">{m.county_name || m.county_slug || 'Unknown'}</span>
                      {m.state && <span className="text-[10px] text-muted-foreground">{m.state}</span>}
                      {!m.active && <Badge className="text-[10px] bg-muted text-muted-foreground">Inactive</Badge>}
                      {m.best_parser && (
                        <Badge variant="outline" className="text-[10px]">
                          parser: {m.best_parser}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-success" />{m.success_count || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <XCircle className="w-3 h-3 text-red-500" />{m.fail_count || 0}
                      </span>
                      {m.parse_rate !== null && (
                        <span>parse rate: {m.parse_rate}%</span>
                      )}
                      {m.last_check_at && (
                        <span>checked {new Date(m.last_check_at).toLocaleDateString()}</span>
                      )}
                    </div>
                    {m.last_error && (
                      <div className="mt-1 text-[10px] text-red-500 truncate max-w-md">{m.last_error}</div>
                    )}
                    {m.notes && m.notes.startsWith('AI-recovered') && (
                      <div className="mt-1 text-[10px] text-primary truncate max-w-md">✨ {m.notes}</div>
                    )}
                    {m.notes && m.notes.startsWith('Auto-healed') && (
                      <div className="mt-1 text-[10px] text-success truncate max-w-md">🔧 {m.notes}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className={`flex items-center gap-1 font-bold text-sm ${scoreColor}`}>
                      <ScoreIcon className="w-3.5 h-3.5" />
                      {m.health_score}
                    </div>
                    {isBroken && (
                      <Button size="sm" variant="outline" className="h-7 px-2 text-xs"
                        disabled={retryingId === m.id}
                        onClick={() => onRetry(m.id)}>
                        {retryingId === m.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Reset'}
                      </Button>
                    )}
                    {m.active && (
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground"
                        disabled={disablingId === m.id}
                        onClick={() => onDisable(m.id)}>
                        Disable
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

function MonitorForm({ monitor, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({ ...EMPTY_MONITOR, ...monitor });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="font-semibold">{form.id ? 'Edit Monitor' : 'New Monitor'}</div>
        <Button variant="ghost" size="sm" onClick={onCancel}><ChevronLeft className="w-4 h-4" /></Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Label>Monitor URL *</Label>
          <Input className="mt-1" value={form.monitor_url} onChange={e => set('monitor_url', e.target.value)} placeholder="https://…" />
        </div>
        <div>
          <Label>Target Type *</Label>
          <Select value={form.target_type} onValueChange={v => set('target_type', v)}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(MONITOR_TARGET_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Check Frequency (hours)</Label>
          <Input type="number" className="mt-1" value={form.check_frequency_hours} onChange={e => set('check_frequency_hours', parseInt(e.target.value) || 24)} />
        </div>
        <div>
          <Label>County Name</Label>
          <Input className="mt-1" value={form.county_name} onChange={e => set('county_name', e.target.value)} />
        </div>
        <div>
          <Label>County Slug</Label>
          <Input className="mt-1" value={form.county_slug} onChange={e => set('county_slug', e.target.value)} placeholder="e.g. sacramento-ca" />
        </div>
        <div className="sm:col-span-2">
          <Label>Extraction Hint (keyword or CSS hint)</Label>
          <Input className="mt-1" value={form.css_selector_or_extraction_hint} onChange={e => set('css_selector_or_extraction_hint', e.target.value)} placeholder="e.g. excess proceeds claim form" />
        </div>
        <div className="sm:col-span-2">
          <Label>Ignore Patterns (JSON array)</Label>
          <Input className="mt-1" value={form.ignore_patterns_json} onChange={e => set('ignore_patterns_json', e.target.value)} placeholder='["last updated", "cookie"]' />
        </div>
        <div className="sm:col-span-2">
          <Label>Notes</Label>
          <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={!!form.active} onCheckedChange={v => set('active', v)} />
          <Label>Active</Label>
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => onSave(form)} disabled={isSaving || !form.monitor_url}>
          <Save className="w-3.5 h-3.5 mr-1.5" />{isSaving ? 'Saving…' : 'Save Monitor'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </Card>
  );
}