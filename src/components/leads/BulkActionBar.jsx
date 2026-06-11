import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, ChevronRight } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'in_research', label: 'In research' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'claimed', label: 'Claimed' },
  { value: 'paid', label: 'Paid' },
  { value: 'dead', label: 'Dead' },
];

// Floating bar shown when one or more leads are selected.
export default function BulkActionBar({ count, onClear, onUpdateStatus, isPending }) {
  const [status, setStatus] = useState('');
  if (count === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
      <div className="flex items-center gap-3 rounded-full border border-border bg-card shadow-lg px-5 py-2.5">
        <span className="text-sm font-medium whitespace-nowrap">{count} selected</span>
        <div className="w-px h-5 bg-border" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40 h-8 text-sm">
            <SelectValue placeholder="Set status…" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" disabled={!status || isPending} onClick={() => { onUpdateStatus(status); setStatus(''); }}>
          {isPending ? 'Updating…' : <>Apply <ChevronRight className="w-3.5 h-3.5 ml-1" /></>}
        </Button>
        <button onClick={onClear} className="text-muted-foreground hover:text-foreground p-1" aria-label="Clear selection">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}