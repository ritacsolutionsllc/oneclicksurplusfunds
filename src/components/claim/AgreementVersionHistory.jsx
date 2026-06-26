import React, { useState } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { History, ChevronDown, ChevronUp, Plus, ArrowRight, CheckCircle2, Send, XCircle, PenLine, Edit2, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const CHANGE_META = {
  created:              { label: 'Created',               icon: Plus,         color: 'bg-info-soft text-info' },
  status_changed:       { label: 'Status changed',        icon: ArrowRight,   color: 'bg-muted text-muted-foreground' },
  fee_updated:          { label: 'Fee updated',           icon: Edit2,        color: 'bg-warning-soft text-warning' },
  sent_for_signature:   { label: 'Sent for signature',    icon: Send,         color: 'bg-new-soft text-status-new' },
  signed:               { label: 'Signed',                icon: CheckCircle2, color: 'bg-success-soft text-success' },
  voided:               { label: 'Voided',                icon: XCircle,      color: 'bg-critical-soft text-critical' },
  recipient_updated:    { label: 'Recipient updated',     icon: User,         color: 'bg-muted text-muted-foreground' },
  other:                { label: 'Updated',               icon: Edit2,        color: 'bg-muted text-muted-foreground' },
};

export default function AgreementVersionHistory({ agreement }) {
  const [open, setOpen] = useState(false);
  const history = Array.isArray(agreement?.version_history) ? agreement.version_history : [];
  const sorted = [...history].sort((a, b) => new Date(b.changed_at) - new Date(a.changed_at));

  if (sorted.length === 0) {
    return (
      <div className="text-xs text-muted-foreground italic mt-2 flex items-center gap-1.5">
        <History className="w-3.5 h-3.5" /> No version history recorded yet.
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <History className="w-3.5 h-3.5" />
        Version history ({sorted.length})
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <ol className="mt-3 border border-border rounded-lg divide-y divide-border overflow-hidden">
          {sorted.map((entry) => {
            const meta = CHANGE_META[entry.change_type] || CHANGE_META.other;
            const Icon = meta.icon;
            const dt = entry.changed_at ? new Date(entry.changed_at) : null;
            return (
              <li key={entry.id} className="flex items-start gap-3 px-4 py-3 bg-card">
                <div className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5', meta.color)}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-medium">{meta.label}</span>
                    <span
                      className="text-[11px] text-muted-foreground"
                      title={dt ? format(dt, 'PPpp') : ''}
                    >
                      {dt ? `${format(dt, 'MMM d, yyyy h:mm a')} · ${formatDistanceToNow(dt, { addSuffix: true })}` : ''}
                    </span>
                  </div>
                  {entry.summary && <div className="text-xs text-foreground/80 mt-0.5">{entry.summary}</div>}
                  {entry.changed_by_name && (
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      By {entry.changed_by_name}
                      {entry.changed_by_email && entry.changed_by_email !== entry.changed_by_name ? ` (${entry.changed_by_email})` : ''}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}