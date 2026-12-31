import React, { useState, useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import {
  hasProAccess,
  isPaid,
  maxVisibleLeads,
  maskOwnerName,
  maskAmountAsRange,
  formatCurrency,
  FREE_COUNTY_SLUGS,
} from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import ProBadge from '@/components/common/ProBadge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Download, Lock, Search, Upload, Sparkles, Zap } from 'lucide-react';
import DifficultyBadge from '@/components/common/DifficultyBadge';
import LeadSignalBadges from '@/components/leads/LeadSignalBadges';
import LeadNextStep from '@/components/leads/LeadNextStep';
import CsvImportDialog from '@/components/leads/CsvImportDialog';
import ConvertLeadDialog from '@/components/leads/ConvertLeadDialog';
import BulkActionBar from '@/components/leads/BulkActionBar';
import LeadDealAssistant from '@/components/leads/LeadDealAssistant';
import { Checkbox } from '@/components/ui/checkbox';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import PullToRefresh from '@/components/common/PullToRefresh';
import MobileSelect from '@/components/common/MobileSelect';
import { useQueryClient } from '@tanstack/react-query';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { ensureFollowupTask } from '@/lib/leadTasks';
import LeadIntakePanel from '@/components/leads/LeadIntakePanel';

const PAGE_SIZE = 25;

export default function LeadFinder() {
  const { data: user } = useCurrentUser();
  const userPlan = user?.plan || 'free';
  // Every paid plan (Starter, Pro, Agency) gets the full county database, unmasked.
  // Only free accounts get the masked demo preview.
  const hasLeadAccess = isPaid(userPlan) || user?.role === 'admin';
  // Pro-only extras layered on top of the lead feed (conversion, bulk actions, assistant).
  const userIsPro = hasProAccess(userPlan) || user?.role === 'admin';
  // The lead pool is shared by all customers, so only admins change a lead's status.
  const isAdmin = user?.role === 'admin';

  const queryClient = useQueryClient();
  // Links such as the empty pipeline's Import CSV button open the importer with ?import=1.
  const [importOpen, setImportOpen] = useState(() => new URLSearchParams(window.location.search).get('import') === '1');
  const [convertLead, setConvertLead] = useState(null);
  const [assistLead, setAssistLead] = useState(null);
  const [state, setState] = useState(() => localStorage.getItem('lf_state') || 'all');
  const [countySlug, setCountySlug] = useState(() => localStorage.getItem('lf_county') || 'all');
  const [minAmount, setMinAmount] = useState(() => localStorage.getItem('lf_amount') || '');
  const [status, setStatus] = useState(() => localStorage.getItem('lf_status') || 'all');
  const [difficulty, setDifficulty] = useState(() => localStorage.getItem('lf_difficulty') || 'all');
  const [page, setPage] = useState(0);

  // Persist filters to localStorage whenever they change
  React.useEffect(() => { localStorage.setItem('lf_state', state); }, [state]);
  React.useEffect(() => { localStorage.setItem('lf_county', countySlug); }, [countySlug]);
  React.useEffect(() => { localStorage.setItem('lf_amount', minAmount); }, [minAmount]);
  React.useEffect(() => { localStorage.setItem('lf_status', status); }, [status]);
  React.useEffect(() => { localStorage.setItem('lf_difficulty', difficulty); }, [difficulty]);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const { data: counties = [] } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
    // County reference table — shared key, refreshed by pull-to-refresh on this page.
    staleTime: 5 * 60 * 1000,
  });

  // The server returns the newest matches, so filter there too: older leads in the chosen county would be missed otherwise.
  const [serverMinAmount, setServerMinAmount] = useState(minAmount);
  React.useEffect(() => {
    const timer = setTimeout(() => setServerMinAmount(minAmount), 400);
    return () => clearTimeout(timer);
  }, [minAmount]);
  const serverFilters = {
    ...(state !== 'all' && { state }),
    ...(countySlug !== 'all' && { county_slug: countySlug }),
    ...(status !== 'all' && { status }),
    ...(parseFloat(serverMinAmount) > 0 && { min_amount: parseFloat(serverMinAmount) }),
  };

  // Shared lead pool + intake health in one round trip.
  const { data: leadFeed, isLoading } = useQuery({
    queryKey: ['shared_surplus_leads', serverFilters],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { filters: serverFilters, sort: '-created_date', limit: 500, include_status: true });
      return { items: res.data.items || [], intake: res.data.intake || null, hasMore: !!res.data.has_more };
    },
    placeholderData: keepPreviousData,
    // Scan for new leads, status changes and pull-to-refresh invalidate this key.
    staleTime: 60 * 1000,
  });
  const allLeads = leadFeed?.items || [];
  const intake = leadFeed?.intake;

  // "Scan for new leads": discover/verify county sources, then run the ingestion pass.
  const runIntake = useMutation({
    mutationFn: async () => {
      const discovery = await base44.functions.invoke('bootstrapCountySources', {});
      const ingestion = await base44.functions.invoke('fetchFreshSurplusLeads', {});
      return { discovery: discovery?.data, ingestion: ingestion?.data };
    },
    onSuccess: (r) => {
      const created = r?.ingestion?.created ?? 0;
      const sources = r?.discovery?.created ?? 0;
      const sourceNote = sources ? ` · ${sources} new source${sources === 1 ? '' : 's'}` : '';
      toast.success(created > 0
        ? `${created} new lead${created === 1 ? '' : 's'} added${sourceNote}`
        : `Scan complete, no new filings published yet${sourceNote}`);
      queryClient.invalidateQueries({ queryKey: ['shared_surplus_leads'] });
    },
    onError: (e) => {
      if (e?.response?.status === 409) {
        toast.info('A scan is already running. Try again in a minute.');
      } else {
        toast.error('Scan failed. Please try again.');
      }
    },
  });

  const countyBySlug = useMemo(() => {
    const m = {};
    counties.forEach((c) => { m[c.slug] = c; });
    return m;
  }, [counties]);

  // Server-style filtering on the client (since base44 entities)
  const filtered = useMemo(() => {
    let leads = allLeads;
    // Plan-level county gating - free users locked to the demo counties
    if (!hasLeadAccess) {
      leads = leads.filter((l) => FREE_COUNTY_SLUGS.includes(l.county_slug));
    }
    if (state !== 'all') leads = leads.filter((l) => countyBySlug[l.county_slug]?.state === state);
    if (countySlug !== 'all') leads = leads.filter((l) => l.county_slug === countySlug);
    if (status !== 'all') leads = leads.filter((l) => l.status === status);
    if (difficulty !== 'all') {
      leads = leads.filter((l) => {
        const r = countyBySlug[l.county_slug]?.easy_rating;
        if (difficulty === 'easy') return r >= 4;
        if (difficulty === 'medium') return r === 2 || r === 3;
        if (difficulty === 'hard') return r === 1;
        return true;
      });
    }
    if (minAmount) {
      const n = parseFloat(minAmount);
      if (!isNaN(n)) leads = leads.filter((l) => (l.surplus_amount || 0) >= n);
    }
    return leads;
  }, [allLeads, state, countySlug, minAmount, status, difficulty, hasLeadAccess, countyBySlug]);

  const cap = maxVisibleLeads(userPlan);
  const capped = filtered.slice(0, cap);
  const pageRows = capped.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(capped.length / PAGE_SIZE));

  const states = useMemo(() => Array.from(new Set(counties.map((c) => c.state))).filter(Boolean).sort(), [counties]);
  const availableCounties = hasLeadAccess ? counties : counties.filter((c) => FREE_COUNTY_SLUGS.includes(c.slug));

  const handleExport = () => {
    if (!hasLeadAccess) return;
    const headers = ['County', 'State', 'Owner', 'Parcel', 'Property', 'Amount', 'Sale Date', 'Deadline', 'Status', 'Score'];
    const rows = capped.map((l) => {
      const c = countyBySlug[l.county_slug];
      return [
        c?.name || '', c?.state || '',
        l.owner_name || '', l.parcel_id || '', l.property_addr || '',
        l.surplus_amount || '', l.sale_date || '', l.deadline_date || '',
        l.status || '', l.score || '',
      ];
    });
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `surplus-leads-${Date.now()}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const allOnPageSelected = pageRows.length > 0 && pageRows.every((l) => selectedIds.has(l.id));
  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) pageRows.forEach((l) => next.delete(l.id));
      else pageRows.forEach((l) => next.add(l.id));
      return next;
    });
  };

  const bulkStatusMutation = useMutation({
    mutationFn: async (newStatus) => {
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await base44.entities.SurplusLead.update(id, { status: newStatus });
      }
      // When moving leads to Contacted, auto-schedule a 3-day follow-up task for each.
      if (newStatus === 'contacted') {
        const snapshots = allLeads.filter((l) => ids.includes(l.id));
        await Promise.allSettled(snapshots.map((l) => ensureFollowupTask(l)));
      }
      return ids.length;
    },
    onSuccess: (n, newStatus) => {
      toast.success(
        newStatus === 'contacted'
          ? `Marked ${n} contacted — 3-day follow-ups scheduled`
          : `Updated ${n} lead${n === 1 ? '' : 's'} to "${newStatus.replace('_', ' ')}"`
      );
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ['shared_surplus_leads'] });
      if (newStatus === 'contacted') queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: () => toast.error('Could not update some leads. Please try again.'),
  });

  const handleRefresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shared_surplus_leads'] }),
      queryClient.invalidateQueries({ queryKey: ['counties'] }),
    ]);
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Lead Finder"
        title="Find surplus opportunities."
        description={hasLeadAccess
          ? 'Full live feed across every covered county. Filter, sort, and export.'
          : 'A taste of the pipeline. Upgrade to Starter for the full feed and CSV export.'}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="w-4 h-4 mr-1.5" />
              Import CSV
            </Button>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button onClick={handleExport} disabled={!hasLeadAccess} variant={hasLeadAccess ? 'default' : 'outline'}>
                      {hasLeadAccess ? <Download className="w-4 h-4 mr-1.5" /> : <Lock className="w-4 h-4 mr-1.5" />}
                      Export CSV
                    </Button>
                  </span>
                </TooltipTrigger>
                {!hasLeadAccess && <TooltipContent>CSV export is included with every paid plan.</TooltipContent>}
              </Tooltip>
            </TooltipProvider>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-6">
        <LeadIntakePanel
          intake={intake}
          canRun={user?.role === 'admin'}
          running={runIntake.isPending}
          onRun={() => runIntake.mutate()}
        />

        {/* Filters */}
        <Card className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <FilterField label="State">
              <MobileSelect
                value={state}
                onValueChange={(v) => { setState(v); setPage(0); trackEvent(EVENTS.LEAD_FILTER_APPLIED, { filter: 'state', value: v }); }}
                label="State"
                placeholder="All states"
                options={[{ value: 'all', label: 'All states' }, ...states.map((s) => ({ value: s, label: s }))]}
              >
                <Select value={state} onValueChange={(v) => { setState(v); setPage(0); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All states</SelectItem>
                    {states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </MobileSelect>
            </FilterField>
            <FilterField label="County">
              <MobileSelect
                value={countySlug}
                onValueChange={(v) => { setCountySlug(v); setPage(0); trackEvent(EVENTS.LEAD_FILTER_APPLIED, { filter: 'county', value: v }); }}
                label="County"
                placeholder="All counties"
                options={[{ value: 'all', label: 'All counties' }, ...availableCounties.map((c) => ({ value: c.slug, label: `${c.name}, ${c.state}` }))]}
              >
                <Select value={countySlug} onValueChange={(v) => { setCountySlug(v); setPage(0); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All counties</SelectItem>
                    {availableCounties.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.name}, {c.state}</SelectItem>)}
                  </SelectContent>
                </Select>
              </MobileSelect>
            </FilterField>
            <FilterField label="Min amount">
              <Input type="number" aria-label="Minimum amount" placeholder="$0" value={minAmount} onChange={(e) => { setMinAmount(e.target.value); setPage(0); }} onBlur={(e) => { if (e.target.value) trackEvent(EVENTS.LEAD_FILTER_APPLIED, { filter: 'min_amount', value: e.target.value }); }} />
            </FilterField>
            <FilterField label="Status">
              <MobileSelect
                value={status}
                onValueChange={(v) => { setStatus(v); setPage(0); trackEvent(EVENTS.LEAD_FILTER_APPLIED, { filter: 'status', value: v }); }}
                label="Status"
                placeholder="Any"
                options={[
                  { value: 'all', label: 'Any' },
                  { value: 'new', label: 'New' },
                  { value: 'in_research', label: 'In research' },
                  { value: 'contacted', label: 'Contacted' },
                  { value: 'claimed', label: 'Claimed' },
                  { value: 'paid', label: 'Paid' },
                  { value: 'dead', label: 'Dead' },
                ]}
              >
                <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any</SelectItem>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="in_research">In research</SelectItem>
                    <SelectItem value="contacted">Contacted</SelectItem>
                    <SelectItem value="claimed">Claimed</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="dead">Dead</SelectItem>
                  </SelectContent>
                </Select>
              </MobileSelect>
            </FilterField>
            <FilterField label="Difficulty">
              <MobileSelect
                value={difficulty}
                onValueChange={(v) => { setDifficulty(v); setPage(0); trackEvent(EVENTS.LEAD_FILTER_APPLIED, { filter: 'difficulty', value: v }); }}
                label="Difficulty"
                options={[
                  { value: 'all', label: 'Any difficulty' },
                  { value: 'easy', label: '🟢 Easy' },
                  { value: 'medium', label: '🟡 Medium' },
                  { value: 'hard', label: '🔴 Hard' },
                ]}
              />
            </FilterField>
            <FilterField label=" ">
              <Button variant="outline" className="w-full" onClick={() => {
                setState('all'); setCountySlug('all'); setMinAmount(''); setStatus('all'); setDifficulty('all'); setPage(0);
                ['lf_state','lf_county','lf_amount','lf_status','lf_difficulty'].forEach(k => localStorage.removeItem(k));
              }}>
                <Search className="w-4 h-4 mr-1.5" /> Reset
              </Button>
            </FilterField>
          </div>
          {!hasLeadAccess && (
            <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" />
              Free preview: {FREE_COUNTY_SLUGS.length} demo counties, {cap} leads max, owner names and amounts are masked.
            </div>
          )}
        </Card>

        {/* Quick filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] tracking-widest uppercase text-muted-foreground mr-1">Quick filters</span>
          <Chip active={status === 'new'} onClick={() => { setStatus(status === 'new' ? 'all' : 'new'); setPage(0); trackEvent(EVENTS.LEAD_QUICK_FILTER_CLICKED, { chip: 'new_leads' }); }}>New leads</Chip>
          <Chip active={minAmount === '25000'} onClick={() => { setMinAmount(minAmount === '25000' ? '' : '25000'); setPage(0); trackEvent(EVENTS.LEAD_QUICK_FILTER_CLICKED, { chip: 'high_value' }); }}>High value ($25k+)</Chip>
          <Chip active={status === 'in_research'} onClick={() => { setStatus(status === 'in_research' ? 'all' : 'in_research'); setPage(0); trackEvent(EVENTS.LEAD_QUICK_FILTER_CLICKED, { chip: 'in_research' }); }}>In research</Chip>
          <Chip active={status === 'contacted'} onClick={() => { setStatus(status === 'contacted' ? 'all' : 'contacted'); setPage(0); trackEvent(EVENTS.LEAD_QUICK_FILTER_CLICKED, { chip: 'contacted' }); }}>Contacted</Chip>
        </div>

        {/* Results */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between bg-muted/30">
            <div className="text-sm text-muted-foreground">
              {isLoading ? 'Loading…' : `${capped.length} leads${filtered.length > cap ? ` (of ${filtered.length} — upgrade for full feed)` : ''}`}
              {hasLeadAccess && leadFeed?.hasMore && ' (newest matches; pick a state or county to see older ones)'}
            </div>
            {!hasLeadAccess && capped.length > 0 && <ProBadge variant="lock" />}
          </div>
          <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
            <table className="w-full text-sm min-w-[720px]">
              <thead className="bg-muted/30 text-[11px] tracking-widest uppercase text-muted-foreground">
                <tr>
                  {isAdmin && (
                    <th className="px-4 py-3 w-10">
                      <Checkbox checked={allOnPageSelected} onCheckedChange={toggleSelectPage} aria-label="Select all on page" />
                    </th>
                  )}
                  <th className="text-left px-5 py-3 font-medium">County</th>
                  <th className="text-left px-5 py-3 font-medium">Signals</th>
                  <th className="text-left px-5 py-3 font-medium">Owner</th>
                  <th className="text-right px-5 py-3 font-medium">Amount</th>
                  <th className="text-left px-5 py-3 font-medium">Next step</th>
                  <th className="text-left px-5 py-3 font-medium">Status</th>
                  <th className="text-right px-5 py-3 font-medium">Score</th>
                  <th className="text-right px-5 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pageRows.map((l) => {
                  const c = countyBySlug[l.county_slug];
                  return (
                    <tr key={l.id} className={`transition-colors ${selectedIds.has(l.id) ? 'bg-primary/5' : 'hover:bg-muted/30'}`}>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <Checkbox checked={selectedIds.has(l.id)} onCheckedChange={() => toggleSelect(l.id)} aria-label="Select lead" />
                        </td>
                      )}
                      <td className="px-5 py-3">
                        <div className="font-medium">{c?.name || '—'}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                          {c?.state}
                          {c && <DifficultyBadge county={c} />}
                        </div>
                      </td>
                      <td className="px-5 py-3"><LeadSignalBadges lead={l} county={c} /></td>
                      <td className="px-5 py-3">{hasLeadAccess ? (l.owner_name || '—') : maskOwnerName(l.owner_name)}</td>
                      <td className="px-5 py-3 text-right font-medium">
                        {hasLeadAccess ? formatCurrency(l.surplus_amount) : maskAmountAsRange(l.surplus_amount)}
                      </td>
                      <td className="px-5 py-3"><LeadNextStep lead={l} county={c} masked={!hasLeadAccess} /></td>
                      <td className="px-5 py-3">
                        <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                          {l.status || 'new'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-muted-foreground">{l.score ?? '—'}</td>
                      <td className="px-5 py-3 text-right">
                        {l.status === 'claimed' ? (
                          <span className="text-xs text-muted-foreground italic">Claimed</span>
                        ) : userIsPro ? (
                          <div className="flex items-center gap-1.5 justify-end">
                            <Button size="sm" variant="ghost" onClick={() => setAssistLead(l)} title="Deal Assistant">
                              <Zap className="w-3.5 h-3.5 text-primary" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setConvertLead(l)}>
                              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Convert
                            </Button>
                          </div>
                        ) : (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span>
                                  <Button size="sm" variant="outline" disabled>
                                    <Lock className="w-3.5 h-3.5 mr-1.5" /> Convert
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>Lead-to-claim conversion is a Pro feature.</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!isLoading && pageRows.length === 0 && (
                  <tr><td colSpan={isAdmin ? 9 : 8} className="px-5 py-14 text-center">
                    <Search className="w-8 h-8 mx-auto text-muted-foreground/40 mb-3" />
                    <div className="font-medium text-foreground">No leads match your filters</div>
                    <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                      Try widening your state or amount filters, or reset to see the full feed.
                    </p>
                    <Button variant="outline" size="sm" className="mt-4" onClick={() => { setState('all'); setCountySlug('all'); setMinAmount(''); setStatus('all'); setPage(0); }}>
                      Reset filters
                    </Button>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-border flex items-center justify-between text-sm">
              <div className="text-muted-foreground">Page {page + 1} of {totalPages}</div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>Prev</Button>
                <Button variant="outline" size="sm" onClick={() => setPage(Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1}>Next</Button>
              </div>
            </div>
          )}
        </Card>

        {!hasLeadAccess && <UpgradeCTA title="See every lead, unmasked" description="Starter unlocks the full county database with real owner names, exact amounts, and CSV export." />}
      </div>

      <BulkActionBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        onUpdateStatus={(s) => bulkStatusMutation.mutate(s)}
        isPending={bulkStatusMutation.isPending}
      />

      <LeadDealAssistant
        lead={assistLead}
        county={assistLead ? countyBySlug[assistLead.county_slug] : null}
        open={!!assistLead}
        onOpenChange={(v) => { if (!v) setAssistLead(null); }}
      />
      <CsvImportDialog open={importOpen} onOpenChange={setImportOpen} counties={counties} />
      <ConvertLeadDialog
        open={!!convertLead}
        onOpenChange={(v) => { if (!v) setConvertLead(null); }}
        lead={convertLead}
        county={convertLead ? countyBySlug[convertLead.county_slug] : null}
      />
    </div>
    </PullToRefresh>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
        active
          ? 'bg-primary text-primary-foreground border-primary'
          : 'bg-card text-foreground/70 border-border hover:bg-muted'
      }`}
    >
      {children}
    </button>
  );
}

function FilterField({ label, children }) {
  return (
    <div>
      <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1.5">{label}</label>
      {children}
    </div>
  );
}