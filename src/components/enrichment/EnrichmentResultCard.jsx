import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link as RouterLink } from 'react-router-dom';
import { User, Phone, Mail, MapPin, FileText, ExternalLink, CheckCircle2, XCircle, Link2 } from 'lucide-react';
import ConfidenceBadge from './ConfidenceBadge';
import SourceBadge from './SourceBadge';

function Field({ icon: Icon, label, value }) {
  const isNoMatch = !value || value === 'Not found';
  return (
    <div className="flex items-start gap-3 py-2">
      <div className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{label}</div>
        <div className={`text-sm mt-0.5 ${isNoMatch ? 'text-muted-foreground italic' : 'text-foreground font-medium'}`}>
          {value || 'Not found'}
        </div>
      </div>
    </div>
  );
}

export default function EnrichmentResultCard({ enrichment, onApprove, onReject, onAttach, onMarkReview, busy }) {
  const status = enrichment.review_status;
  return (
    <Card className="overflow-hidden">
      <div className="p-5 border-b border-border bg-hero-gradient">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Enrichment result</div>
            <div className="font-display text-2xl mt-1 leading-tight">{enrichment.matched_person || 'No match'}</div>
            {enrichment.linked_claim_id && (
              <div className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1">
                <Link2 className="w-3 h-3" /> Linked to claim
              </div>
            )}
          </div>
          <ConfidenceBadge score={enrichment.confidence_score} />
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
        <Field icon={User} label="Matched person" value={enrichment.matched_person} />
        <Field icon={MapPin} label="Matched address" value={enrichment.matched_address} />
        <Field icon={Phone} label="Possible phone" value={enrichment.possible_phone} />
        <Field icon={Mail} label="Possible email" value={enrichment.possible_email} />
      </div>

      <div className="px-5 pb-4">
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
          <FileText className="w-3 h-3" /> Match reasoning
        </div>
        <p className="text-sm text-foreground/85 leading-relaxed">{enrichment.match_reasoning}</p>
      </div>

      {enrichment.source_list?.length > 0 && (
        <div className="px-5 pb-4">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Sources</div>
          <div className="flex flex-wrap gap-1.5">
            {enrichment.source_list.map((s, i) => <SourceBadge key={i} source={s} />)}
          </div>
        </div>
      )}

      <div className="px-5 pb-4">
        <div className="rounded-md bg-secondary border border-border p-3 text-sm">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-1">Suggested next action</div>
          <div className="text-foreground/90">{enrichment.suggested_next_action}</div>
        </div>
      </div>

      <div className="px-5 pb-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="text-[11px] text-muted-foreground">
          Status: <span className="font-medium uppercase tracking-wider">{status.replace('_', ' ')}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAttach && status !== 'no_match' && (
            <Button size="sm" variant="outline" onClick={() => onAttach(enrichment)} disabled={busy}>
              <Link2 className="w-3.5 h-3.5 mr-1.5" /> Link to claim
            </Button>
          )}
          {onReject && status !== 'rejected' && status !== 'no_match' && (
            <Button size="sm" variant="outline" onClick={() => onReject(enrichment)} disabled={busy}>
              <XCircle className="w-3.5 h-3.5 mr-1.5" /> Reject
            </Button>
          )}
          {onApprove && status !== 'approved' && status !== 'no_match' && (
            <Button size="sm" onClick={() => onApprove(enrichment)} disabled={busy}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Approve match
            </Button>
          )}
          <RouterLink to={`/enrichment/${enrichment.id}`}>
            <Button size="sm" variant="ghost">
              Audit trail <ExternalLink className="w-3 h-3 ml-1" />
            </Button>
          </RouterLink>
        </div>
      </div>
    </Card>
  );
}