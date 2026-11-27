import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, ExternalLink, Plus } from 'lucide-react';
import { FormStatusBadge, VerificationBadge, ConfidenceBadge, SyncStatusBadge } from './FormStatusBadge';
import { FORM_CATEGORY_LABELS, SOURCE_TYPE_LABELS, SYNC_STATUS_LABELS } from '@/lib/formLibraryEnums';
import { fetchAllRecords } from '@/lib/fetchAllRecords';

export default function FormLibraryIndex({ onSelectForm, onNewForm }) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterState, setFilterState] = useState('');

  // Four full-list reads on every visit to the index; admin edits invalidate these keys.
  const { data: forms = [], isLoading } = useQuery({
    queryKey: ['county_form_records'],
    queryFn: () => base44.entities.CountyFormRecord.list('-created_date', 200),
    staleTime: 60_000,
  });

  const { data: sources = [] } = useQuery({
    queryKey: ['form_source_records'],
    queryFn: () => fetchAllRecords('FormSourceRecord'),
    staleTime: 60_000,
  });

  const { data: syncChecks = [] } = useQuery({
    queryKey: ['form_sync_checks'],
    queryFn: () => fetchAllRecords('FormSyncCheck'),
    staleTime: 60_000,
  });

  const { data: templateLinks = [] } = useQuery({
    queryKey: ['form_template_links'],
    queryFn: () => fetchAllRecords('FormTemplateLink'),
    staleTime: 60_000,
  });

  const filtered = useMemo(() => {
    return forms.filter(f => {
      if (filterStatus && f.current_form_status !== filterStatus) return false;
      if (filterState && f.state !== filterState) return false;
      if (search) {
        const q = search.toLowerCase();
        return (f.form_name || '').toLowerCase().includes(q) ||
          (f.county_name || '').toLowerCase().includes(q) ||
          (f.state || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [forms, search, filterStatus, filterState]);

  const sourceMap = useMemo(() => {
    const m = {};
    sources.forEach(s => { if (s.is_preferred) m[s.county_form_id] = s; });
    return m;
  }, [sources]);

  const syncMap = useMemo(() => {
    const m = {};
    syncChecks.forEach(s => { m[s.county_form_id] = s; });
    return m;
  }, [syncChecks]);

  const templateMap = useMemo(() => {
    const m = {};
    templateLinks.forEach(t => {
      if (!m[t.county_form_id]) m[t.county_form_id] = [];
      m[t.county_form_id].push(t);
    });
    return m;
  }, [templateLinks]);

  const staleCount = forms.filter(f => f.stale_review_flag || f.current_form_status === 'stale_needs_review' || f.current_form_status === 'broken_link').length;

  return (
    <div className="space-y-4">
      {staleCount > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg text-sm text-orange-800 dark:text-orange-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{staleCount} form{staleCount !== 1 ? 's' : ''} need review or have broken sources.</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Search forms, counties, states…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={null}>All statuses</SelectItem>
            {['draft','candidate','verified_current','verified_superseded','stale_needs_review','broken_link','archived','rejected'].map(s => (
              <SelectItem key={s} value={s}>{s.replace(/_/g,' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterState} onValueChange={setFilterState}>
          <SelectTrigger className="w-24"><SelectValue placeholder="State" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={null}>All</SelectItem>
            {['CA','FL','TX','GA','AZ','NC','OH'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto">
          <Button size="sm" onClick={onNewForm}>
            <Plus className="w-3.5 h-3.5 mr-1.5" /> New Form Record
          </Button>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">{filtered.length} form record{filtered.length !== 1 ? 's' : ''}</div>

      <Card className="overflow-hidden">
        <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2.5 bg-muted/30 text-[10px] tracking-widest uppercase text-muted-foreground border-b border-border">
          <div className="col-span-3">Form</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Confidence</div>
          <div className="col-span-2">Source</div>
          <div className="col-span-2">Sync</div>
        </div>
        {isLoading ? (
          <div className="p-6 text-muted-foreground text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">No form records yet. Add the first one.</div>
        ) : filtered.map(form => {
          const preferredSource = sourceMap[form.id];
          const sync = syncMap[form.id];
          const tmps = templateMap[form.id] || [];
          return (
            <div
              key={form.id}
              className="grid grid-cols-12 gap-3 px-4 py-3 items-center border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer transition-colors"
              onClick={() => onSelectForm(form)}
            >
              <div className="col-span-12 md:col-span-3">
                <div className="font-medium text-sm truncate">{form.form_name}</div>
                <div className="text-xs text-muted-foreground">{form.county_name || form.state}</div>
              </div>
              <div className="col-span-6 md:col-span-2">
                <Badge variant="outline" className="text-[10px]">{FORM_CATEGORY_LABELS[form.form_category] || form.form_category}</Badge>
              </div>
              <div className="col-span-6 md:col-span-2 flex flex-col gap-1">
                <FormStatusBadge status={form.current_form_status} />
                <VerificationBadge status={form.current_verification_status} />
              </div>
              <div className="col-span-4 md:col-span-1">
                <ConfidenceBadge level={form.confidence_level} />
              </div>
              <div className="col-span-8 md:col-span-2 text-xs text-muted-foreground truncate">
                {preferredSource ? (
                  <span className="flex items-center gap-1 truncate">
                    <span className="truncate">{preferredSource.source_domain || SOURCE_TYPE_LABELS[preferredSource.source_type]}</span>
                    {preferredSource.source_url && (
                      <a href={preferredSource.source_url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                        <ExternalLink className="w-3 h-3 text-muted-foreground hover:text-primary" />
                      </a>
                    )}
                  </span>
                ) : <span className="text-muted-foreground/50">No source</span>}
              </div>
              <div className="col-span-12 md:col-span-2">
                <SyncStatusBadge status={sync?.sync_status || (form.current_verification_status !== 'verified' ? 'verification_needed' : tmps.length === 0 ? 'mapper_missing' : 'synced')} />
              </div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}