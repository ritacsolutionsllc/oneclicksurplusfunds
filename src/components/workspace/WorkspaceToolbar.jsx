import React from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Search, X, ArrowDownUp } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'paid', label: 'Paid' },
  { value: 'closed', label: 'Closed' },
  { value: 'rejected', label: 'Rejected' },
];

const PRIORITY_OPTIONS = [
  { value: 'all', label: 'Any priority' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const DIFFICULTY_OPTIONS = [
  { value: 'all', label: 'Any difficulty' },
  { value: 'easy', label: '🟢 Easy' },
  { value: 'medium', label: '🟡 Medium' },
  { value: 'hard', label: '🔴 Hard' },
];

const SORT_OPTIONS = [
  { value: 'created_desc', label: 'Newest first' },
  { value: 'created_asc', label: 'Oldest first' },
  { value: 'deadline_asc', label: 'Deadline (soonest)' },
  { value: 'deadline_desc', label: 'Deadline (latest)' },
  { value: 'amount_desc', label: 'Amount (high → low)' },
  { value: 'amount_asc', label: 'Amount (low → high)' },
];

export default function WorkspaceToolbar({ filters, setFilters, states = [], resultCount, totalCount }) {
  const update = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const hasActive =
    filters.query ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.state !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.sort !== 'created_desc';

  const reset = () =>
    setFilters({ query: '', status: 'all', priority: 'all', state: 'all', difficulty: 'all', sort: 'created_desc' });

  return (
    <div className="bg-card border border-border rounded-xl p-3 flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search claims"
          value={filters.query}
          onChange={(e) => update({ query: e.target.value })}
          placeholder="Search owner, county, parcel…"
          className="pl-8"
        />
      </div>

      <Select value={filters.status} onValueChange={(v) => update({ status: v })}>
        <SelectTrigger aria-label="Status" className="w-[150px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}
        </SelectContent>
      </Select>

      <Select value={filters.priority} onValueChange={(v) => update({ priority: v })}>
        <SelectTrigger aria-label="Priority" className="w-[140px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          {PRIORITY_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}
        </SelectContent>
      </Select>

      {states.length > 0 && (
        <Select value={filters.state} onValueChange={(v) => update({ state: v })}>
          <SelectTrigger aria-label="State" className="w-[120px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All states</SelectItem>
            {states.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
          </SelectContent>
        </Select>
      )}

      <Select value={filters.difficulty || 'all'} onValueChange={(v) => update({ difficulty: v })}>
        <SelectTrigger aria-label="County difficulty" className="w-[150px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          {DIFFICULTY_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}
        </SelectContent>
      </Select>

      <Select value={filters.sort} onValueChange={(v) => update({ sort: v })}>
        <SelectTrigger aria-label="Sort claims" className="w-[180px]">
          <ArrowDownUp className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}
        </SelectContent>
      </Select>

      <div className="text-xs text-muted-foreground ml-1 whitespace-nowrap">
        {resultCount} of {totalCount}
      </div>

      {hasActive && (
        <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground">
          <X className="w-3.5 h-3.5 mr-1" /> Reset
        </Button>
      )}
    </div>
  );
}