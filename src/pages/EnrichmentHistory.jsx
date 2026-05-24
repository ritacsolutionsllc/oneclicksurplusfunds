import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Clock, ExternalLink, Loader2 } from 'lucide-react';
import ConfidenceBadge from '@/components/enrichment/ConfidenceBadge';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'needs_review', label: 'Needs review' },
  { id: 'auto_merged', label: 'Auto-merged' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'no_match', label: 'No match' },
];

export default function EnrichmentHistory() {
  const [filter, setFilter] = useState('all');
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['enrichment-history'],
    queryFn: () => base44.entities.OsintEnrichment.list('-created_date', 200),
  });

  const filtered = filter === 'all' ? items : items.filter(i => i.review_status === filter);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="OSINT · History"
        title="Search history & audit trail"
        description="Every enrichment you've run, with full source provenance and outcome."
      />
      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-5">
        <Link to="/enrichment" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to enrichment
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs border transition-colors',
                filter === f.id ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground/70 border-border hover:bg-secondary'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isLoading && <Card className="p-10 text-center text-muted-foreground"><Loader2 className="w-5 h-5 inline animate-spin mr-1.5" /> Loading…</Card>}

        {!isLoading && filtered.length === 0 && (
          <Card className="p-10 text-center">
            <Clock className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <h3 className="font-display text-xl mt-4">No history yet</h3>
            <p className="text-sm text-muted-foreground mt-2">Run your first enrichment to populate this page.</p>
          </Card>
        )}

        <div className="space-y-2">
          {filtered.map((e) => (
            <Card key={e.id} className="p-4 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{e.search_type}</span>
                  <span className="text-xs text-muted-foreground">·</span>
                  <span className="text-xs text-muted-foreground">{format(new Date(e.created_date), 'MMM d, yyyy h:mm a')}</span>
                </div>
                <div className="font-medium mt-0.5 truncate">{e.matched_person || 'No match'}</div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">{e.matched_address}</div>
              </div>
              <ConfidenceBadge score={e.confidence_score || 0} size="sm" />
              <span className="text-[10px] uppercase tracking-wider px-2 py-1 rounded bg-secondary text-secondary-foreground">
                {(e.review_status || 'needs_review').replace('_', ' ')}
              </span>
              <Link to={`/enrichment/${e.id}`}>
                <Button size="sm" variant="ghost">
                  Audit <ExternalLink className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}