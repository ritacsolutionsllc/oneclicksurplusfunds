import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Loader2, FileText, Database, Globe } from 'lucide-react';
import ConfidenceBadge from '@/components/enrichment/ConfidenceBadge';
import SourceBadge from '@/components/enrichment/SourceBadge';
import { format } from 'date-fns';

export default function EnrichmentDetail() {
  const { id } = useParams();
  const { data: e, isLoading } = useQuery({
    queryKey: ['enrichment', id],
    queryFn: () => base44.entities.OsintEnrichment.get(id),
    enabled: !!id,
  });

  if (isLoading) {
    return <div className="p-16 text-center text-muted-foreground"><Loader2 className="w-5 h-5 inline animate-spin mr-1.5" /> Loading…</div>;
  }
  if (!e) {
    return (
      <div className="p-16 text-center">
        <p className="text-muted-foreground">Enrichment not found.</p>
        <Link to="/enrichment/history" className="text-primary text-sm mt-2 inline-block">Back to history</Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="OSINT · Audit trail"
        title={e.matched_person || 'Enrichment'}
        description={`${e.search_type} query · ${format(new Date(e.created_date), 'MMM d, yyyy h:mm a')}`}
        actions={<ConfidenceBadge score={e.confidence_score || 0} />}
      />
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-5">
        <Link to="/enrichment/history" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to history
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Query input</div>
            <pre className="text-xs bg-secondary rounded p-3 overflow-auto">{JSON.stringify(e.query_input, null, 2)}</pre>
          </Card>
          <Card className="p-5">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Top-line answers</div>
            <dl className="text-sm space-y-1.5">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Person</dt><dd className="font-medium text-right">{e.matched_person || '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Address</dt><dd className="font-medium text-right">{e.matched_address || '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Phone</dt><dd className="font-medium text-right">{e.possible_phone || '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="font-medium text-right">{e.possible_email || '—'}</dd></div>
            </dl>
          </Card>
        </div>

        <Card className="p-5">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
            <FileText className="w-3 h-3" /> Match reasoning
          </div>
          <p className="text-sm leading-relaxed">{e.match_reasoning}</p>
          <div className="mt-4 pt-4 border-t border-border">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-1.5">Suggested next action</div>
            <p className="text-sm">{e.suggested_next_action}</p>
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-3">Source provenance ({e.source_list?.length || 0})</div>
          <div className="flex flex-wrap gap-2">
            {(e.source_list || []).map((s, i) => <SourceBadge key={i} source={s} />)}
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
              <Database className="w-3 h-3" /> Raw paid-records data
            </div>
            <pre className="text-[11px] bg-secondary rounded p-3 overflow-auto max-h-64">{JSON.stringify(e.raw_enformion, null, 2)}</pre>
          </Card>
          <Card className="p-5">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
              <Globe className="w-3 h-3" /> Raw open-web data
            </div>
            <pre className="text-[11px] bg-secondary rounded p-3 overflow-auto max-h-64">{JSON.stringify(e.raw_web_search, null, 2)}</pre>
          </Card>
        </div>

        <Card className="p-5">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Review trail</div>
          <dl className="text-sm space-y-1.5">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Status</dt><dd className="font-medium uppercase tracking-wider">{e.review_status?.replace('_', ' ')}</dd></div>
            {e.reviewed_at && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Reviewed at</dt><dd className="font-medium">{format(new Date(e.reviewed_at), 'MMM d, yyyy h:mm a')}</dd></div>}
            {e.reviewed_by && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Reviewed by</dt><dd className="font-medium">{e.reviewed_by}</dd></div>}
            {e.linked_claim_id && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Linked claim</dt><dd className="font-medium"><Link to={`/workspace/${e.linked_claim_id}`} className="text-primary hover:underline">View claim</Link></dd></div>}
          </dl>
        </Card>
      </div>
    </div>
  );
}