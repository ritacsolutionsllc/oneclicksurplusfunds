import React from 'react';
import { Button } from '@/components/ui/button';
import { Briefcase, XCircle, Loader2, X } from 'lucide-react';

export default function LeadsBulkBar({ count, onMoveToWorkspace, onIgnore, onClear, isBusy }) {
  if (count === 0) return null;
  return (
    <div className="sticky bottom-4 z-20 mx-auto max-w-2xl">
      <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-card shadow-lg px-4 py-3 flex-wrap">
        <div className="text-sm font-medium flex-1 min-w-0">
          {count} lead{count === 1 ? '' : 's'} selected
        </div>
        <Button size="sm" onClick={onMoveToWorkspace} disabled={isBusy}>
          {isBusy ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Briefcase className="w-3.5 h-3.5 mr-1.5" />}
          Move to Workspace
        </Button>
        {onIgnore && <Button size="sm" variant="outline" onClick={onIgnore} disabled={isBusy}>
          <XCircle className="w-3.5 h-3.5 mr-1.5" /> Mark ignored
        </Button>}
        <Button size="sm" variant="ghost" onClick={onClear} disabled={isBusy}>
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}