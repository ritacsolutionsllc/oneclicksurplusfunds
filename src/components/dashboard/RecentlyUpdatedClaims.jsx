import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { ChevronRight, Clock, ArrowRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { formatCurrency } from '@/lib/plan';
import { CLAIM_STAGE_LABEL } from '@/lib/claimStageLabels';
import { effectiveStage } from '@/lib/dashboardQueues';

export default function RecentlyUpdatedClaims({ claims = [], limit = 6 }) {
  // Pick freshest by updated_date (falls back to created_date)
  const rows = [...claims]
    .sort((a, b) => new Date(b.updated_date || b.created_date) - new Date(a.updated_date || a.created_date))
    .slice(0, limit);

  if (rows.length === 0) return null;

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl flex items-center gap-2"><Clock className="w-4 h-4 text-muted-foreground" /> Recently updated</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Pick up where you left off.</p>
        </div>
        <Link to="/workspace" className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
          Workspace <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="divide-y divide-border">
        {rows.map((c) => {
          const when = c.updated_date || c.created_date;
          return (
            <Link key={c.id} to={`/workspace/${c.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{c.owner_name || '—'}</div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">
                  {c.county_name} · <span className="uppercase tracking-wider text-[10px]">{CLAIM_STAGE_LABEL[effectiveStage(c)]}</span>
                  {when && <> · {formatDistanceToNow(new Date(when), { addSuffix: true })}</>}
                </div>
              </div>
              <div className="flex items-center gap-3 ml-3">
                <span className="text-sm font-display">{formatCurrency(c.amount)}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}