import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import CountyTrackerSummary from '@/components/research/CountyTrackerSummary';
import CountyTrackerRow from '@/components/research/CountyTrackerRow';
import {
  TRACKED_STATES,
  STATE_RULES,
  STATUS_OPTIONS,
  keyOf,
  sourceForKey,
  defaultStatus,
} from '@/lib/countyTracker';

const today = () => new Date().toISOString().slice(0, 10);

export default function CountyResearchTracker() {
  const qc = useQueryClient();
  const [stateFilter, setStateFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [overrides, setOverrides] = useState({});

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['county-research'],
    queryFn: () => base44.entities.CountyResearch.list('-updated_date', 500),
    // Every save invalidates this key, so own edits still show immediately.
    staleTime: 60_000,
  });

  const saved = useMemo(
    () => Object.fromEntries(records.map((r) => [keyOf(r.state, r.county), r])),
    [records],
  );

  const rowFor = (state, county) => {
    const k = keyOf(state, county);
    const rec = saved[k];
    const ov = overrides[k];
    return {
      id: rec?.id,
      status: ov?.status ?? rec?.status ?? defaultStatus(state, county),
      notes: ov?.notes ?? rec?.notes ?? '',
      sourceUrl: sourceForKey(state, county) || rec?.source_url || '',
    };
  };

  const save = useMutation({
    mutationFn: ({ id, state, county, patch }) =>
      id
        ? base44.entities.CountyResearch.update(id, patch)
        : base44.entities.CountyResearch.create({ state, county, ...patch }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['county-research'] }),
  });

  const persist = (state, county, patch, next) => {
    const k = keyOf(state, county);
    setOverrides((prev) => ({ ...prev, [k]: { ...rowFor(state, county), ...next } }));
    save.mutate({ id: rowFor(state, county).id, state, county, patch });
  };

  const handleStatus = (state, county, status) => {
    persist(state, county, { status, last_checked_date: today() }, { status });
  };

  const handleNotes = (state, county, notes) => {
    persist(state, county, { notes }, { notes });
  };

  const counts = useMemo(() => {
    const c = { total: 0, found: 0, no_list: 0, needs_request: 0, not_checked: 0 };
    for (const s of TRACKED_STATES) {
      for (const county of s.counties) {
        c.total += 1;
        const st = rowFor(s.code, county).status;
        c[st] = (c[st] || 0) + 1;
      }
    }
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, overrides]);

  const q = search.trim().toLowerCase();
  const visibleStates = TRACKED_STATES.filter((s) => stateFilter === 'all' || s.code === stateFilter);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Research"
        title="County research tracker"
        description="Every county in the states you cover, with the status of its published surplus list. Mark each county as you work it."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        <CountyTrackerSummary counts={counts} />

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STATE_RULES.map((r) => (
            <Card key={r.code} className="p-4">
              <div className="flex items-center justify-between">
                <div className="font-display text-lg">{r.name}</div>
                <span className="text-[10px] tracking-widest text-muted-foreground">{r.code}</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{r.rule}</p>
            </Card>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <FilterChip active={stateFilter === 'all'} onClick={() => setStateFilter('all')}>All states</FilterChip>
            {TRACKED_STATES.map((s) => (
              <FilterChip key={s.code} active={stateFilter === s.code} onClick={() => setStateFilter(s.code)}>
                {s.name}
              </FilterChip>
            ))}
          </div>
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search counties…"
              className="pl-9 h-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="tracking-widest uppercase">Legend</span>
          {STATUS_OPTIONS.map((o) => (
            <span key={o.id} className={`px-2 py-0.5 rounded border ${o.tone}`}>{o.label}</span>
          ))}
        </div>

        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading your tracker…</div>
        ) : (
          visibleStates.map((s) => {
            const counties = s.counties.filter((c) => !q || c.toLowerCase().includes(q));
            if (counties.length === 0) return null;
            const found = s.counties.filter((c) => rowFor(s.code, c).status === 'found').length;
            return (
              <Card key={s.code} className="overflow-hidden">
                <div className="px-4 py-3 bg-muted/40 border-b border-border flex items-center justify-between gap-3">
                  <div className="font-display text-lg">{s.name}</div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {found} found · {s.counties.length} counties
                  </div>
                </div>
                <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 text-[10px] tracking-widest uppercase text-muted-foreground border-b border-border">
                  <div className="col-span-3">County</div>
                  <div className="col-span-3">Status</div>
                  <div className="col-span-6">Notes</div>
                </div>
                {counties.map((county) => {
                  const row = rowFor(s.code, county);
                  return (
                    <CountyTrackerRow
                      key={county}
                      county={county}
                      status={row.status}
                      notes={row.notes}
                      sourceUrl={row.sourceUrl}
                      onStatus={(status) => handleStatus(s.code, county, status)}
                      onNotes={(notes) => handleNotes(s.code, county, notes)}
                    />
                  );
                })}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

function FilterChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
        active
          ? 'bg-primary text-primary-foreground border-primary'
          : 'bg-card text-muted-foreground border-border hover:text-foreground'
      }`}
    >
      {children}
    </button>
  );
}