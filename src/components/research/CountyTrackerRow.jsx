import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { STATUS_OPTIONS, STATUS_TONE } from '@/lib/countyTracker';

export default function CountyTrackerRow({ county, status, sourceUrl, notes, onStatus, onNotes }) {
  const [draft, setDraft] = useState(notes || '');

  useEffect(() => { setDraft(notes || ''); }, [notes]);

  const commit = () => {
    if ((draft || '') !== (notes || '')) onNotes(draft);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center px-4 py-2.5 border-b border-border last:border-0">
      <div className="sm:col-span-3 text-sm font-medium flex items-center gap-2 min-w-0">
        <span className="truncate">{county}</span>
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary/70 hover:text-primary shrink-0"
            title="Official source"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div className="sm:col-span-3">
        <select
          value={status}
          onChange={(e) => onStatus(e.target.value)}
          aria-label={`Status for ${county}`}
          className={`w-full h-8 rounded-md border px-2 text-xs font-medium bg-transparent ${STATUS_TONE[status] || STATUS_TONE.not_checked}`}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-6">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          placeholder="Contact, request date, notes…"
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}