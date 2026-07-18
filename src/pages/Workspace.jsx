import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, isAgency, maxActiveClaims, ACTIVE_CLAIM_STATUSES, formatCurrency } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Briefcase, ChevronRight, AlertCircle, LayoutGrid, List, Workflow, TrendingUp, PenLine, FileText, AlertTriangle, Send, CheckCircle2, Clock } from 'lucide-react';
import BulkDocActions from '@/components/workspace/BulkDocActions';
import BulkSignDocs from '@/components/workspace/BulkSignDocs';
import SignaturesView from '@/components/workspace/SignaturesView';
import { format } from 'date-fns';
import { toast } from 'sonner';
import ExportClaimsButton from '@/components/workspace/ExportClaimsButton';
import CalendarSyncPanel from '@/components/calendar/CalendarSyncPanel';
import ClaimsKanban from '@/components/workspace/ClaimsKanban';
import ClaimStatusBoard from '@/components/workspace/ClaimStatusBoard';
import WorkspaceSummary from '@/components/workspace/WorkspaceSummary';
import WorkspaceToolbar from '@/components/workspace/WorkspaceToolbar';
import DeadlineAlerts from '@/components/workspace/DeadlineAlerts';
import ClaimWizard from '@/components/workspace/ClaimWizard';
import ClaimInboxViews from '@/components/workspace/ClaimInboxViews';
import RecoveryVsFeesChart from '@/components/workspace/RecoveryVsFeesChart';
import { filterClaimsByView } from '@/lib/dashboardQueues';
import DeficiencyTracker from '@/components/workspace/DeficiencyTracker';
import DocDueDateTracker from '@/components/workspace/DocDueDateTracker';
import EmailTemplateLibrary from '@/components/workspace/EmailTemplateLibrary';
import { applyClaimFilters, uniqueStates, DEFAULT_FILTERS } from '@/lib/claimFilters';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { buildClaimTasks } from '@/lib/playbookTasks';

export default function Workspace() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan) || isAgency(user?.plan);
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const VALID_VIEWS = ['status', 'kanban', 'list', 'signatures', 'deficiencies', 'templates'];
  const [view, setViewState] = useState(() => {
    const v = searchParams.get('view');
    return VALID_VIEWS.includes(v) ? v : 'status';
  });

  // Keep the view in sync with the URL so links like "?view=list" work.
  useEffect(() => {
    const v = searchParams.get('view');
    if (VALID_VIEWS.includes(v) && v !== view) setViewState(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const setView = (v) => {
    setViewState(v);
    const next = new URLSearchParams(searchParams);
    if (v === 'status') next.delete('view');
    else next.set('view', v);
    setSearchParams(next, { replace: true });
  };
  const [inboxView, setInboxView] = useState('all_active');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [wizardPrefill, setWizardPrefill] = useState(null);

  // Prefill from URL params (e.g. coming from a playbook "Start a claim" button).
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setWizardPrefill({
        county_name: searchParams.get('county') || '',
        state: searchParams.get('state') || '',
        deadline_date: searchParams.get('deadline') || '',
        owner_name: searchParams.get('owner') || '',
        notes: searchParams.get('notes') || '',
      });
      setOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new'); next.delete('county'); next.delete('state'); next.delete('deadline');
      next.delete('owner'); next.delete('notes');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['claims'],
    queryFn: () => base44.entities.Claim.list('-created_date', 200),
    enabled: !!user,
  });

  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements'],
    queryFn: () => base44.entities.Agreement.list('-created_date', 200),
    enabled: !!user,
  });

  const activeClaims = claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
  const closedClaims = claims.filter((c) => !ACTIVE_CLAIM_STATUSES.includes(c.status));
  const max = maxActiveClaims(user?.plan);
  const atLimit = activeClaims.length >= max;

  const states = React.useMemo(() => uniqueStates(claims), [claims]);
  const inboxFiltered = React.useMemo(() => filterClaimsByView(claims, inboxView), [claims, inboxView]);
  const filteredClaims = React.useMemo(() => applyClaimFilters(inboxFiltered, filters), [inboxFiltered, filters]);
  const filteredActive = filteredClaims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
  const filteredClosed = filteredClaims.filter((c) => !ACTIVE_CLAIM_STATUSES.includes(c.status));

  const createMutation = useMutation({
    mutationFn: async (data) => {
      // 1. Create claim
      const created = await base44.entities.Claim.create({
        ...data,
        amount: data.amount ? parseFloat(data.amount) : null,
        status: 'open',
        user_id: user?.email,
      });
      // 2. Try to match a County playbook (best-effort, non-blocking on failure)
      let county = null;
      try {
        if (data.county_name) {
          const matches = await base44.entities.County.filter({
            name: data.county_name,
            ...(data.state ? { state: data.state.toUpperCase() } : {}),
          }, '-rank', 1);
          county = matches?.[0] || null;
        }
      } catch (_) { /* ignore */ }

      // 3. Auto-populate county packet/filing data into claim notes
      if (county) {
        const packetParts = [];
        if (county.claim_form_url) packetParts.push(`Claim form: ${county.claim_form_url}`);
        if (county.instructions_url) packetParts.push(`Instructions: ${county.instructions_url}`);
        if (county.mailing_address) packetParts.push(`Mail to: ${county.mailing_address}`);
        if (county.supporting_docs) packetParts.push(`Required docs: ${county.supporting_docs}`);
        if (county.deadline_rule) packetParts.push(`Deadline rule: ${county.deadline_rule}`);
        if (packetParts.length > 0) {
          const countyNotes = `[Auto-filled from ${county.name}, ${county.state} county record]\n${packetParts.join('\n')}`;
          await base44.entities.Claim.update(created.id, {
            county_process_notes: countyNotes,
            county_slug: county.slug,
            ...(county.fee_cap && !created.fee_cap ? { fee_cap: county.fee_cap } : {}),
          });
        }
      }

      // 4. Auto-generate task checklist
      const tasks = buildClaimTasks(created, county);
      if (tasks.length > 0) {
        await base44.entities.Task.bulkCreate(tasks);
      }
      return { created, taskCount: tasks.length };
    },
    onSuccess: ({ created, taskCount }) => {
      qc.invalidateQueries({ queryKey: ['claims'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      setOpen(false);
      setWizardPrefill(null);
      trackEvent(EVENTS.CLAIM_CREATED, {
        claim_id: created?.id || null,
        state: created?.state || null,
        priority: created?.priority || null,
        has_amount: !!created?.amount,
        tasks_generated: taskCount,
      });
      toast.success(taskCount > 0 ? `Claim created · ${taskCount} tasks scheduled` : 'Claim created');
    },
    onError: () => toast.error('Could not create claim'),
  });

  const handleNew = () => {
    if (atLimit) {
      toast.error(`Your plan allows ${max} active claims. Upgrade to unlock more.`);
      return;
    }
    setWizardPrefill(null);
    setOpen(true);
  };

  const handleWizardSubmit = (data) => {
    if (atLimit) return;
    if (!data.county_name || !data.owner_name) {
      toast.error('County and owner name are required');
      return;
    }
    createMutation.mutate(data);
  };

  // Look up county playbook context for the wizard (best-effort match on prefill).
  const { data: prefilledCounty } = useQuery({
    queryKey: ['county-prefill', wizardPrefill?.county_name, wizardPrefill?.state],
    queryFn: async () => {
      if (!wizardPrefill?.county_name) return null;
      const matches = await base44.entities.County.filter({
        name: wizardPrefill.county_name,
        ...(wizardPrefill.state ? { state: wizardPrefill.state.toUpperCase() } : {}),
      }, '-rank', 1);
      return matches?.[0] || null;
    },
    enabled: !!wizardPrefill?.county_name && open,
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Workspace — Profits & Performance"
        title="Work every claim, end to end."
        description="Research, contact, prepare docs, and submit — all tracked in one place."
        actions={
          <div className="flex items-center gap-3">
            <div className="text-xs text-muted-foreground hidden sm:block">
              {activeClaims.length} of {userIsPro ? '∞' : max} active
            </div>
            <ExportClaimsButton claims={claims} filterActive />
            <Link to="/reports">
              <Button variant="outline" size="sm">
                <TrendingUp className="w-3.5 h-3.5 mr-1.5" /> Reports
              </Button>
            </Link>
            <div className="inline-flex rounded-md border border-border bg-card overflow-hidden">
              <button
                type="button"
                onClick={() => setView('status')}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === 'status' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                <Workflow className="w-3.5 h-3.5" /> Status
              </button>
              <button
                type="button"
                onClick={() => setView('kanban')}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === 'kanban' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Board
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === 'list' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                <List className="w-3.5 h-3.5" /> List
              </button>
              <button
                type="button"
                onClick={() => setView('signatures')}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === 'signatures' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                <PenLine className="w-3.5 h-3.5" /> Signatures
              </button>
              <button
                type="button"
                onClick={() => setView('deficiencies')}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === 'deficiencies' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Deficiencies
              </button>
              <button
                type="button"
                onClick={() => setView('templates')}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === 'templates' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                <FileText className="w-3.5 h-3.5" /> Templates
              </button>
            </div>
            <Button onClick={handleNew}>
              <Plus className="w-4 h-4 mr-1.5" /> New claim
            </Button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        {!isLoading && claims.length > 0 && <WorkspaceSummary claims={claims} />}

        {!isLoading && claims.filter(c => c.status === 'paid').length > 0 && (
          <RecoveryVsFeesChart claims={claims} />
        )}

        {!isLoading && userIsPro && <CalendarSyncPanel />}

        {!isLoading && claims.length > 0 && (
          <ClaimInboxViews
            claims={claims}
            activeView={inboxView}
            onChange={setInboxView}
            userIsPro={userIsPro}
          />
        )}

        {!isLoading && claims.length > 0 && <DeadlineAlerts claims={claims} />}
        {!isLoading && claims.length > 0 && <DocDueDateTracker claims={claims} />}

        {!isLoading && claims.length > 0 && (
          <WorkspaceToolbar
            filters={filters}
            setFilters={setFilters}
            states={states}
            resultCount={filteredClaims.length}
            totalCount={claims.length}
          />
        )}

        {atLimit && !userIsPro && (
          <div className="border border-accent/40 bg-accent/10 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-accent-foreground mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="font-medium">You've hit your plan's limit of {max} active claims.</div>
              <div className="text-sm text-muted-foreground mt-1">Close a claim to open another, or upgrade to Pro for unlimited claims plus full agreements, contact logs, and exports.</div>
            </div>
            <Link to="/upgrade"><Button size="sm">Upgrade</Button></Link>
          </div>
        )}

        {view === 'status' ? (
          <section>
            <div className="flex items-end justify-between mb-5 flex-wrap gap-2">
              <div>
                <h2 className="font-display text-2xl">Claim status board</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Every claim, from initial research to final payout. Drag a card to advance its stage.
                </p>
              </div>
            </div>
            {isLoading ? (
              <div className="text-muted-foreground">Loading…</div>
            ) : claims.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No claims yet"
                description="Find a lead, build out a claim, and work it through to payout."
                action={<Button onClick={handleNew}><Plus className="w-4 h-4 mr-1.5" /> Start your first claim</Button>}
              />
            ) : filteredClaims.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No claims match your filters"
                description="Try clearing search, status, or priority filters above."
              />
            ) : (
              <ClaimStatusBoard claims={filteredClaims} agreements={agreements} />
            )}
          </section>
        ) : view === 'kanban' ? (
          <section>
            <h2 className="font-display text-2xl mb-5">Pipeline</h2>
            {isLoading ? (
              <div className="text-muted-foreground">Loading…</div>
            ) : claims.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No claims yet"
                description="Find a lead, build out a claim, and work it through to payout."
                action={<Button onClick={handleNew}><Plus className="w-4 h-4 mr-1.5" /> Start your first claim</Button>}
              />
            ) : filteredClaims.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No claims match your filters"
                description="Try clearing search, status, or priority filters above."
              />
            ) : (
              <ClaimsKanban claims={filteredClaims} />
            )}
          </section>
        ) : (
          <>
            <section>
              <h2 className="font-display text-2xl mb-5">Active</h2>
              {isLoading ? (
                <div className="text-muted-foreground">Loading…</div>
              ) : activeClaims.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No active claims yet"
                  description="Find a lead, build out a claim, and work it through to payout."
                  action={<Button onClick={handleNew}><Plus className="w-4 h-4 mr-1.5" /> Start your first claim</Button>}
                />
              ) : filteredActive.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No active claims match your filters"
                  description="Adjust the toolbar to see more results."
                />
              ) : (
                <Card className="overflow-hidden">
                  <ClaimsTable claims={filteredActive} agreements={agreements} />
                </Card>
              )}
            </section>

            {closedClaims.length > 0 && (
              <section>
                <h2 className="font-display text-2xl mb-5">Closed</h2>
                {filteredClosed.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No closed claims match your filters.</div>
                ) : (
                  <Card className="overflow-hidden">
                    <ClaimsTable claims={filteredClosed} agreements={agreements} />
                  </Card>
                )}
              </section>
            )}
          </>
        )}

        {view === 'signatures' && (
          <section>
            <div className="mb-5">
              <h2 className="font-display text-2xl">Signature tracker</h2>
              <p className="text-muted-foreground text-sm mt-1">Pending and completed signatures for all your claim documents.</p>
            </div>
            <SignaturesView claims={claims} />
          </section>
        )}

        {view === 'deficiencies' && (
          <section>
            <DeficiencyTracker claims={claims} />
          </section>
        )}

        {view === 'templates' && (
          <section>
            <div className="mb-5">
              <h2 className="font-display text-2xl">Email Template Library</h2>
              <p className="text-muted-foreground text-sm mt-1">Pre-written templates for every claim situation. Click to expand, then copy.</p>
            </div>
            <EmailTemplateLibrary />
          </section>
        )}

        {/* Bulk document management — only shown when there are claims */}
        {!isLoading && claims.length > 0 && (
          <BulkDocActions claims={claims} />
        )}

        {/* Bulk sign docs — mark multiple claims' documents as signed in one action */}
        {!isLoading && claims.length > 0 && (
          <BulkSignDocs claims={claims} />
        )}

        {!userIsPro && <UpgradeCTA title="Run an unlimited pipeline" description="Pro removes the claim cap and unlocks agreements, full activity timeline, OSINT integration, and export." />}
      </div>

      <ClaimWizard
        open={open}
        onOpenChange={setOpen}
        prefill={wizardPrefill}
        county={prefilledCounty}
        onSubmit={handleWizardSubmit}
        isSubmitting={createMutation.isPending}
      />
    </div>
  );
}

function ClaimStatusBadge({ claim }) {
  // Priority: Deficiency > Pending Signature > stage-based
  if (claim.deficiency_status && claim.deficiency_status !== 'none') {
    return <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-critical-soft text-critical border border-critical-soft font-medium whitespace-nowrap">⚠ Deficiency</span>;
  }
  if (claim.claim_stage === 'sent_for_signature') {
    return <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-warning-soft text-warning border border-warning-soft font-medium whitespace-nowrap">✍ Pending Sig.</span>;
  }
  const stage = claim.claim_stage || claim.status;
  const map = {
    new_intake:            ['bg-muted text-muted-foreground', 'New'],
    claimant_qualified:    ['bg-new-soft text-status-new border border-new-soft', 'Qualified'],
    county_selected:       ['bg-new-soft text-status-new border border-new-soft', 'County Set'],
    requirements_generated:['bg-info-soft text-info border border-info-soft', 'Requirements'],
    docs_in_progress:      ['bg-info-soft text-info border border-info-soft', 'Docs In Progress'],
    docs_ready:            ['bg-info-soft text-info border border-info-soft', 'Docs Ready'],
    packet_generated:      ['bg-info-soft text-info border border-info-soft', 'Packet Ready'],
    ready_to_submit:       ['bg-warning-soft text-warning border border-warning-soft', 'Ready to Send'],
    submitted_to_county:   ['bg-warning-soft text-warning border border-warning-soft', 'Submitted'],
    county_review:         ['bg-warning-soft text-warning border border-warning-soft', 'Under Review'],
    county_info_requested: ['bg-critical-soft text-critical border border-critical-soft', 'Info Requested'],
    approved:              ['bg-success-soft text-success border border-success-soft', 'Approved'],
    denied:                ['bg-critical-soft text-critical border border-critical-soft', 'Denied'],
    payment_pending:       ['bg-success-soft text-success border border-success-soft', 'Pmt. Pending'],
    paid:                  ['bg-success-soft text-success border border-success-soft', 'Paid'],
    closed:                ['bg-muted text-muted-foreground', 'Closed'],
    expired:               ['bg-muted text-muted-foreground', 'Expired'],
    // legacy status fallbacks
    open:                  ['bg-info-soft text-info border border-info-soft', 'In Progress'],
    in_progress:           ['bg-info-soft text-info border border-info-soft', 'In Progress'],
    submitted:             ['bg-warning-soft text-warning border border-warning-soft', 'Submitted'],
    rejected:              ['bg-critical-soft text-critical border border-critical-soft', 'Rejected'],
  };
  const [cls, label] = map[stage] || ['bg-muted text-muted-foreground', stage || '—'];
  return <span className={`text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${cls}`}>{label}</span>;
}

function AgreementBadge({ status }) {
  if (!status) return <span className="text-[10px] text-muted-foreground">—</span>;
  if (status === 'signed') return (
    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-success-soft text-success border border-success-soft font-medium">
      <CheckCircle2 className="w-3 h-3" /> Signed
    </span>
  );
  if (status === 'sent') return (
    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-warning-soft text-warning border border-warning-soft font-medium">
      <Send className="w-3 h-3" /> Sent
    </span>
  );
  if (status === 'draft') return (
    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
      <Clock className="w-3 h-3" /> Draft
    </span>
  );
  return <span className="text-[10px] text-muted-foreground capitalize">{status}</span>;
}

function ClaimsTable({ claims, agreements = [] }) {
  // Build a map: claim_id → best agreement status (signed > sent > draft)
  const agreementMap = React.useMemo(() => {
    const priority = { signed: 3, sent: 2, draft: 1, void: 0 };
    const map = {};
    for (const ag of agreements) {
      if (!ag.claim_id) continue;
      const existing = map[ag.claim_id];
      if (!existing || (priority[ag.status] ?? -1) > (priority[existing] ?? -1)) {
        map[ag.claim_id] = ag.status;
      }
    }
    return map;
  }, [agreements]);

  return (
    <div className="overflow-x-auto">
    <div className="divide-y divide-border md:min-w-0 min-w-full">
      <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3 bg-muted/30 text-[11px] tracking-widest uppercase text-muted-foreground">
        <div className="col-span-3">Owner</div>
        <div className="col-span-2">County</div>
        <div className="col-span-2 text-right">Amount</div>
        <div className="col-span-1">Deadline</div>
        <div className="col-span-2">Agreement</div>
        <div className="col-span-2">Status</div>
      </div>
      {claims.map((c) => (
        <Link key={c.id} to={`/workspace/${c.id}`} className="grid grid-cols-12 gap-4 px-5 py-4 hover:bg-muted/30 transition-colors items-center">
          <div className="col-span-12 md:col-span-3">
            <div className="font-medium">{c.owner_name || '—'}</div>
            <div className="text-xs text-muted-foreground md:hidden flex items-center gap-2 mt-1">
              <span>{c.county_name}, {c.state}</span>
              <ClaimStatusBadge claim={c} />
            </div>
          </div>
          <div className="hidden md:block col-span-2 text-sm text-muted-foreground">{c.county_name}, {c.state}</div>
          <div className="hidden md:block col-span-2 text-right font-medium">{formatCurrency(c.amount)}</div>
          <div className="hidden md:block col-span-1 text-sm text-muted-foreground">
            {c.deadline_date ? format(new Date(c.deadline_date), 'MMM d') : '—'}
          </div>
          <div className="hidden md:flex col-span-2 items-center">
            <AgreementBadge status={agreementMap[c.id]} />
          </div>
          <div className="hidden md:flex col-span-2 items-center gap-2">
            <ClaimStatusBadge claim={c} />
          </div>
        </Link>
      ))}
    </div>
    </div>
  );
}