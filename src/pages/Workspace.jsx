import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, maxActiveClaims, ACTIVE_CLAIM_STATUSES, formatCurrency } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Plus, Briefcase, ChevronRight, AlertCircle, LayoutGrid, List } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import ClaimsKanban from '@/components/workspace/ClaimsKanban';
import WorkspaceSummary from '@/components/workspace/WorkspaceSummary';
import WorkspaceToolbar from '@/components/workspace/WorkspaceToolbar';
import DeadlineAlerts from '@/components/workspace/DeadlineAlerts';
import { applyClaimFilters, uniqueStates, DEFAULT_FILTERS } from '@/lib/claimFilters';
import { trackEvent, EVENTS } from '@/lib/analytics';

export default function Workspace() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('kanban');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [form, setForm] = useState({
    county_name: '', state: '', owner_name: '', amount: '', deadline_date: '', priority: 'medium',
  });

  // Prefill from URL params (e.g. coming from a playbook "Start a claim" button).
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setForm((f) => ({
        ...f,
        county_name: searchParams.get('county') || f.county_name,
        state: searchParams.get('state') || f.state,
        deadline_date: searchParams.get('deadline') || f.deadline_date,
      }));
      setOpen(true);
      // Clean the URL so the dialog doesn't re-open after closing
      const next = new URLSearchParams(searchParams);
      next.delete('new'); next.delete('county'); next.delete('state'); next.delete('deadline');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: claims = [], isLoading } = useQuery({
    queryKey: ['claims'],
    queryFn: () => base44.entities.Claim.list('-created_date', 200),
    enabled: !!user,
  });

  const activeClaims = claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
  const closedClaims = claims.filter((c) => !ACTIVE_CLAIM_STATUSES.includes(c.status));
  const max = maxActiveClaims(user?.plan);
  const atLimit = activeClaims.length >= max;

  const states = React.useMemo(() => uniqueStates(claims), [claims]);
  const filteredClaims = React.useMemo(() => applyClaimFilters(claims, filters), [claims, filters]);
  const filteredActive = filteredClaims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
  const filteredClosed = filteredClaims.filter((c) => !ACTIVE_CLAIM_STATUSES.includes(c.status));

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Claim.create({
      ...data,
      amount: data.amount ? parseFloat(data.amount) : null,
      status: 'open',
      user_id: user?.email,
    }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['claims'] });
      setOpen(false);
      setForm({ county_name: '', state: '', owner_name: '', amount: '', deadline_date: '', priority: 'medium' });
      trackEvent(EVENTS.CLAIM_CREATED, {
        claim_id: created?.id || null,
        state: created?.state || null,
        priority: created?.priority || null,
        has_amount: !!created?.amount,
      });
      toast.success('Claim created');
    },
    onError: () => toast.error('Could not create claim'),
  });

  const handleNew = () => {
    if (atLimit) {
      toast.error(`Free accounts can manage ${max} active claims. Upgrade to Pro for more.`);
      return;
    }
    setOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (atLimit) return;
    if (!form.county_name || !form.owner_name) {
      toast.error('County and owner name are required');
      return;
    }
    createMutation.mutate(form);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Claim Workspace"
        title="Work every claim, end to end."
        description="Research, contact, prepare docs, and submit — all tracked in one place."
        actions={
          <div className="flex items-center gap-3">
            <div className="text-xs text-muted-foreground hidden sm:block">
              {activeClaims.length} of {userIsPro ? '∞' : max} active
            </div>
            <div className="inline-flex rounded-md border border-border bg-card overflow-hidden">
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
            </div>
            <Button onClick={handleNew}>
              <Plus className="w-4 h-4 mr-1.5" /> New claim
            </Button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        {!isLoading && claims.length > 0 && <WorkspaceSummary claims={claims} />}

        {!isLoading && claims.length > 0 && <DeadlineAlerts claims={claims} />}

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
              <div className="font-medium">You've hit the free limit of {max} active claims.</div>
              <div className="text-sm text-muted-foreground mt-1">Close a claim to open another, or upgrade to Pro for unlimited claims plus full agreements, contact logs, and exports.</div>
            </div>
            <Link to="/upgrade"><Button size="sm">Upgrade</Button></Link>
          </div>
        )}

        {view === 'kanban' ? (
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
                  <ClaimsTable claims={filteredActive} />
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
                    <ClaimsTable claims={filteredClosed} />
                  </Card>
                )}
              </section>
            )}
          </>
        )}

        {!userIsPro && <UpgradeCTA title="Run an unlimited pipeline" description="Pro removes the claim cap and unlocks agreements, full activity timeline, OSINT integration, and export." />}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">New claim</DialogTitle>
            <DialogDescription>You can edit any of these fields later.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>County</Label>
                <Input value={form.county_name} onChange={(e) => setForm({ ...form, county_name: e.target.value })} placeholder="Inyo" required />
              </div>
              <div className="space-y-1.5">
                <Label>State</Label>
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="CA" maxLength={2} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Owner name</Label>
              <Input value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Surplus amount</Label>
                <Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="12500" />
              </div>
              <div className="space-y-1.5">
                <Label>Deadline</Label>
                <Input type="date" value={form.deadline_date} onChange={(e) => setForm({ ...form, deadline_date: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating…' : 'Create claim'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ClaimsTable({ claims }) {
  return (
    <div className="divide-y divide-border">
      <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3 bg-muted/30 text-[11px] tracking-widest uppercase text-muted-foreground">
        <div className="col-span-3">Owner</div>
        <div className="col-span-3">County</div>
        <div className="col-span-2 text-right">Amount</div>
        <div className="col-span-2">Deadline</div>
        <div className="col-span-1">Status</div>
        <div className="col-span-1 text-right"></div>
      </div>
      {claims.map((c) => (
        <Link key={c.id} to={`/workspace/${c.id}`} className="grid grid-cols-12 gap-4 px-5 py-4 hover:bg-muted/30 transition-colors items-center">
          <div className="col-span-12 md:col-span-3">
            <div className="font-medium">{c.owner_name || '—'}</div>
            <div className="text-xs text-muted-foreground md:hidden">{c.county_name}, {c.state}</div>
          </div>
          <div className="hidden md:block col-span-3 text-sm text-muted-foreground">{c.county_name}, {c.state}</div>
          <div className="hidden md:block col-span-2 text-right font-medium">{formatCurrency(c.amount)}</div>
          <div className="hidden md:block col-span-2 text-sm text-muted-foreground">
            {c.deadline_date ? format(new Date(c.deadline_date), 'MMM d, yyyy') : '—'}
          </div>
          <div className="hidden md:block col-span-1">
            <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{c.status}</span>
          </div>
          <div className="hidden md:flex col-span-1 justify-end">
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>
        </Link>
      ))}
    </div>
  );
}