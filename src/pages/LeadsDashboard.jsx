import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, isAgency, isPaid, maxVisibleLeads, formatCurrency, maskOwnerName, maskAmountAsRange, FREE_COUNTY_SLUGS } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LeadConversionChart from '@/components/dashboard/LeadConversionChart';
import LeadsBulkBar from '@/components/leads/LeadsBulkBar';
import { Checkbox } from '@/components/ui/checkbox';
import { Search, TrendingUp, Zap, ArrowRight, RefreshCw, Loader2, Filter, Star, DollarSign } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { markLeadContacted } from '@/lib/leadTasks';

const STATUS_COLORS = {
  new:         'bg-muted text-muted-foreground',
  in_research: 'bg-info-soft text-info border border-info-soft',
  contacted:   'bg-warning-soft text-warning border border-warning-soft',
  claimed:     'bg-success-soft text-success border border-success-soft',
  paid:        'bg-success-soft text-success border border-success-soft',
  dead:        'bg-critical-soft text-critical border border-critical-soft',
};

const STAGES = ['new', 'in_research', 'contacted', 'claimed', 'paid', 'dead'];

export default function LeadsDashboard() {
  const { data: user } = useCurrentUser();
  const userPlan = user?.plan || 'free';
  // Every paid plan (Starter, Pro, Agency) sees the full, unmasked lead list.
  const hasLeadAccess = isPaid(userPlan) || user?.role === 'admin';
  // Pro-only extras layered on top of the feed (bulk actions, stage changes).
  const userIsPro = isPro(userPlan) || isAgency(userPlan) || user?.role === 'admin';
  // The lead pool is shared by all customers, so only admins change a lead's status.
  const isAdmin = user?.role === 'admin';
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [activeStage, setActiveStage] = useState('all');
  const [isIngesting, setIsIngesting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ['surplus_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-created_date', limit: 500 });
      return res.data.items || [];
    },
    enabled: !!user,
    // Reuse the feed briefly instead of re-reading the pool on every visit.
    // Status changes and "Pull fresh leads" invalidate this key explicitly.
    staleTime: 60 * 1000,
  });

  const { data: claims = [] } = useQuery({
    queryKey: ['claims', user?.email],
    queryFn: () => base44.entities.Claim.list('-created_date', 200),
    enabled: !!user,
  });

  const { data: counties = [] } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
    staleTime: 5 * 60 * 1000,
  });

  const countyBySlug = useMemo(() => {
    const m = {};
    counties.forEach((c) => { m[c.slug] = c; });
    return m;
  }, [counties]);

  const visibleLeads = useMemo(() => {
    let list = hasLeadAccess ? leads : leads.filter((l) => FREE_COUNTY_SLUGS.includes(l.county_slug));
    if (activeStage !== 'all') list = list.filter((l) => l.status === activeStage);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((l) =>
        (l.owner_name || '').toLowerCase().includes(q) ||
        (l.county_name || '').toLowerCase().includes(q) ||
        (l.state || '').toLowerCase().includes(q)
      );
    }
    return list.slice(0, maxVisibleLeads(userPlan));
  }, [leads, activeStage, search, hasLeadAccess, userPlan]);

  // Stage counts
  const stageCounts = useMemo(() => {
    const counts = { all: leads.length };
    STAGES.forEach((s) => { counts[s] = leads.filter((l) => l.status === s).length; });
    return counts;
  }, [leads]);

  // Stats
  const totalValue = useMemo(() => leads.reduce((s, l) => s + (l.surplus_amount || 0), 0), [leads]);
  const hotLeads = leads.filter((l) => {
    const age = (Date.now() - new Date(l.created_date || l.scraped_at).getTime()) / 3600000;
    return age < 48 && l.status === 'new';
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.SurplusLead.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surplus_leads'] }),
    onError: () => toast.error('Could not update lead status'),
  });

  // Deal Assistant "contact" flow: marks the lead contacted AND auto-schedules a 3-day follow-up task.
  const contactedMutation = useMutation({
    mutationFn: (lead) => markLeadContacted(lead, user),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['surplus_leads'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('3-day follow-up task scheduled');
    },
    onError: () => toast.error('Could not update lead status'),
  });

  const toggleSelect = (id) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const allVisibleSelected = visibleLeads.length > 0 && visibleLeads.every((l) => selectedIds.includes(l.id));
  const toggleSelectAll = () => {
    setSelectedIds(allVisibleSelected ? [] : visibleLeads.map((l) => l.id));
  };

  const bulkIgnoreMutation = useMutation({
    mutationFn: (ids) => base44.entities.SurplusLead.bulkUpdate(ids.map((id) => ({ id, status: 'dead' }))),
    onSuccess: (_d, ids) => {
      qc.invalidateQueries({ queryKey: ['surplus_leads'] });
      setSelectedIds([]);
      toast.success(`${ids.length} lead${ids.length === 1 ? '' : 's'} marked as ignored`);
    },
    onError: () => toast.error('Could not update leads'),
  });

  const bulkMoveMutation = useMutation({
    mutationFn: async (ids) => {
      const mine = await base44.entities.Claim.filter({ lead_id: { $in: ids }, created_by_id: user.id }, '-created_date', 500);
      const already = new Set(mine.map((c) => c.lead_id));
      const selected = leads.filter((l) => ids.includes(l.id) && !already.has(l.id));
      if (selected.length) await base44.entities.Claim.bulkCreate(selected.map((l) => ({
        county_name: l.county_name || countyBySlug[l.county_slug]?.name || 'Unknown County',
        county_slug: l.county_slug || null,
        state: l.state || null,
        owner_name: l.owner_name || 'Unknown Owner',
        property_addr: l.property_addr || l.address || null,
        parcel_id: l.parcel_id || l.parcel_number || null,
        amount: l.surplus_amount ?? l.amount ?? null,
        sale_date: l.sale_date || null,
        deadline_date: l.claim_deadline || l.deadline_date || null,
        status: 'open',
        user_id: user?.email,
        lead_id: l.id,
      })));
      if (isAdmin) await base44.entities.SurplusLead.bulkUpdate(ids.map((id) => ({ id, status: 'claimed' })));
      return selected.length;
    },
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: ['surplus_leads'] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      setSelectedIds([]);
      toast.success(`${n} claim${n === 1 ? '' : 's'} created in your workspace`);
    },
    onError: () => toast.error('Could not move leads to workspace'),
  });

  const handleIngest = async () => {
    setIsIngesting(true);
    try {
      const res = await base44.functions.invoke('fetchFreshSurplusLeads', {});
      const d = res.data;
      toast.success(`Ingested ${d.created || 0} new leads (${d.dupes || 0} dupes skipped)`);
      qc.invalidateQueries({ queryKey: ['surplus_leads'] });
    } catch (e) {
      toast.error('Ingestion failed — check logs');
    } finally {
      setIsIngesting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Leads Dashboard"
        title="Your lead pipeline."
        description="Track every surplus opportunity from discovery to conversion."
        actions={
          <div className="flex items-center gap-2">
            {isAdmin && <Button variant="outline" size="sm" onClick={handleIngest} disabled={isIngesting}>
              {isIngesting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
              Pull fresh leads
            </Button>}
            <Link to="/leads">
              <Button size="sm">
                <Search className="w-4 h-4 mr-1.5" /> Lead Finder
              </Button>
            </Link>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-8">

        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={TrendingUp} label="Total leads" value={leads.length} tone="info" />
          <StatCard icon={DollarSign} label="Total value" value={formatCurrency(totalValue)} tone="success" />
          <StatCard icon={Zap} label="Hot leads (48h)" value={hotLeads.length} tone="warning" />
          <StatCard icon={Star} label="Converted" value={leads.filter(l => ['claimed','paid'].includes(l.status)).length} tone="new" />
        </div>

        {/* Conversion chart */}
        <LeadConversionChart leads={leads} claims={claims} />

        {/* Stage board */}
        <div>
          <h2 className="font-display text-2xl mb-4">Lead Stage Board</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {STAGES.map((s) => (
              <StageTile
                key={s}
                stage={s}
                count={stageCounts[s] || 0}
                active={activeStage === s}
                onClick={() => setActiveStage(activeStage === s ? 'all' : s)}
              />
            ))}
          </div>
        </div>

        {/* Lead list */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between gap-3 bg-muted/30 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {userIsPro && (
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all visible leads"
                  className="flex-shrink-0"
                />
              )}
              <Filter className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <Input
                placeholder="Search by owner, county, state…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 text-sm max-w-xs"
              />
              {activeStage !== 'all' && (
                <button
                  onClick={() => setActiveStage('all')}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                >
                  ✕ clear stage
                </button>
              )}
            </div>
            <div className="text-sm text-muted-foreground">{visibleLeads.length} leads</div>
          </div>

          {leadsLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading…
            </div>
          ) : visibleLeads.length === 0 ? (
            <div className="text-center py-16">
              <Search className="w-8 h-8 mx-auto text-muted-foreground/40 mb-3" />
              <p className="font-medium">No leads found</p>
              <p className="text-sm text-muted-foreground mt-1">Try pulling fresh leads or adjusting your filters.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={handleIngest} disabled={isIngesting}>
                {isIngesting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
                Pull fresh leads
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {visibleLeads.map((lead) => {
                const county = countyBySlug[lead.county_slug];
                const ageHours = (Date.now() - new Date(lead.created_date || lead.scraped_at).getTime()) / 3600000;
                const isHot = ageHours < 48;
                return (
                  <div key={lead.id} className={`px-5 py-4 hover:bg-muted/30 transition-colors flex items-center gap-4 flex-wrap ${selectedIds.includes(lead.id) ? 'bg-primary/5' : ''}`}>
                    {userIsPro && (
                      <Checkbox
                        checked={selectedIds.includes(lead.id)}
                        onCheckedChange={() => toggleSelect(lead.id)}
                        aria-label={`Select ${lead.owner_name || 'lead'}`}
                        className="flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium truncate">
                          {hasLeadAccess ? (lead.owner_name || '—') : maskOwnerName(lead.owner_name)}
                        </span>
                        {isHot && (
                          <span className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-warning-soft text-warning border border-warning-soft font-medium flex-shrink-0">
                            🔥 Hot
                          </span>
                        )}
                        <span className={`text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${STATUS_COLORS[lead.status] || 'bg-muted text-muted-foreground'}`}>
                          {lead.status || 'new'}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>{county?.name || lead.county_name || '—'}, {lead.state}</span>
                        <span>·</span>
                        <span>{formatDistanceToNow(new Date(lead.created_date || lead.scraped_at), { addSuffix: true })}</span>
                        {lead.sale_date && <><span>·</span><span>Sale: {format(new Date(lead.sale_date), 'MMM d, yyyy')}</span></>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="font-display text-lg">
                        {hasLeadAccess ? formatCurrency(lead.surplus_amount) : maskAmountAsRange(lead.surplus_amount)}
                      </div>
                      {lead.score != null && (
                        <div className="text-xs text-muted-foreground">Score: {lead.score}</div>
                      )}
                    </div>
                    {userIsPro && lead.status !== 'claimed' && lead.status !== 'paid' && (
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isAdmin && lead.status !== 'in_research' && (
                          <Button size="sm" variant="ghost" className="text-xs" onClick={() => updateStatusMutation.mutate({ id: lead.id, status: 'in_research' })}>
                            Research
                          </Button>
                        )}
                        {lead.status !== 'contacted' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            disabled={contactedMutation.isPending && contactedMutation.variables?.id === lead.id}
                            onClick={() => contactedMutation.mutate(lead)}
                          >
                            {contactedMutation.isPending && contactedMutation.variables?.id === lead.id ? 'Scheduling…' : 'Mark contacted'}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <LeadsBulkBar
          count={selectedIds.length}
          onMoveToWorkspace={() => bulkMoveMutation.mutate(selectedIds)}
          onIgnore={isAdmin ? () => bulkIgnoreMutation.mutate(selectedIds) : null}
          onClear={() => setSelectedIds([])}
          isBusy={bulkMoveMutation.isPending || bulkIgnoreMutation.isPending}
        />

        <div className="flex justify-center">
          <Link to="/leads" className="text-sm text-primary hover:underline flex items-center gap-1">
            Open full Lead Finder <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  const tones = {
    info:    { bar: 'bg-gradient-to-r from-[hsl(var(--status-info))] to-[hsl(var(--status-new))]', icon: 'text-info bg-info-soft' },
    success: { bar: 'bg-gradient-to-r from-[hsl(var(--status-success))] to-[hsl(var(--status-teal))]', icon: 'text-success bg-success-soft' },
    warning: { bar: 'bg-gradient-to-r from-[hsl(var(--status-warning))] to-[hsl(var(--status-critical))]', icon: 'text-warning bg-warning-soft' },
    new:     { bar: 'bg-gradient-to-r from-[hsl(var(--status-new))] to-[hsl(var(--status-info))]', icon: 'text-status-new bg-new-soft' },
  };
  const t = tones[tone] || tones.info;
  return (
    <Card className="p-5 relative overflow-hidden hover-lift">
      <div className={`absolute top-0 inset-x-0 h-1 ${t.bar}`} />
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
        <div className={`w-7 h-7 rounded-md flex items-center justify-center ${t.icon}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className="font-display text-3xl mt-2 text-foreground">{value}</div>
    </Card>
  );
}

function StageTile({ stage, count, active, onClick }) {
  const labels = {
    new: 'New', in_research: 'Research', contacted: 'Contacted',
    claimed: 'Claimed', paid: 'Paid', dead: 'Dead',
  };
  const colors = {
    new:         'border-border',
    in_research: 'border-[hsl(var(--status-info)/0.4)]',
    contacted:   'border-[hsl(var(--status-warning)/0.4)]',
    claimed:     'border-[hsl(var(--status-success)/0.4)]',
    paid:        'border-[hsl(var(--status-success)/0.4)]',
    dead:        'border-[hsl(var(--status-critical)/0.3)]',
  };
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border p-4 text-left transition-all hover-lift ${colors[stage]} ${active ? 'bg-primary/10 border-primary' : 'bg-card'}`}
    >
      <div className="font-display text-2xl">{count}</div>
      <div className="text-xs text-muted-foreground mt-1 tracking-wide">{labels[stage]}</div>
    </button>
  );
}