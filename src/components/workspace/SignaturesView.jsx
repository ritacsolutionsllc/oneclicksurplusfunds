import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PenLine, CheckCircle2, Clock, AlertTriangle, ExternalLink, FileText } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

const STATUS_CONFIG = {
  pending: { label: 'Awaiting signature', icon: Clock, className: 'bg-warning-soft text-warning border-warning-soft' },
  signed: { label: 'Signed', icon: CheckCircle2, className: 'bg-success-soft text-success border-success-soft' },
  sent: { label: 'Sent to claimant', icon: PenLine, className: 'bg-info-soft text-info border-info-soft' },
  expired: { label: 'Expired', icon: AlertTriangle, className: 'bg-critical-soft text-critical border-critical-soft' },
  voided: { label: 'Voided', icon: AlertTriangle, className: 'bg-muted text-muted-foreground border-border' },
};

export default function SignaturesView({ claims }) {
  const { data: agreements = [], isLoading } = useQuery({
    queryKey: ['agreements_all'],
    queryFn: () => base44.entities.Agreement.list('-created_date', 200),
  });

  // Build a claim lookup for quick access
  const claimById = React.useMemo(() => {
    const m = {};
    claims.forEach((c) => { m[c.id] = c; });
    return m;
  }, [claims]);

  const pending = agreements.filter((a) => ['pending', 'sent'].includes(a.status));
  const completed = agreements.filter((a) => ['signed'].includes(a.status));
  const other = agreements.filter((a) => !['pending', 'sent', 'signed'].includes(a.status));

  if (isLoading) {
    return <div className="text-muted-foreground text-sm py-8 text-center">Loading signatures…</div>;
  }

  if (agreements.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <PenLine className="w-10 h-10 text-muted-foreground/30 mb-4" />
        <div className="font-medium text-foreground">No signature requests yet</div>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
          Send fee agreements or documents for e-signature from any claim's detail page.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending */}
      {pending.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-warning" />
            <h3 className="font-semibold text-base">Waiting on claimant ({pending.length})</h3>
          </div>
          <Card className="overflow-hidden divide-y divide-border">
            {pending.map((a) => <AgreementRow key={a.id} agreement={a} claim={claimById[a.claim_id]} />)}
          </Card>
        </section>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-success" />
            <h3 className="font-semibold text-base">Completed ({completed.length})</h3>
          </div>
          <Card className="overflow-hidden divide-y divide-border">
            {completed.map((a) => <AgreementRow key={a.id} agreement={a} claim={claimById[a.claim_id]} />)}
          </Card>
        </section>
      )}

      {/* Other (voided, expired) */}
      {other.length > 0 && (
        <section>
          <h3 className="font-semibold text-base text-muted-foreground mb-3">Other ({other.length})</h3>
          <Card className="overflow-hidden divide-y divide-border">
            {other.map((a) => <AgreementRow key={a.id} agreement={a} claim={claimById[a.claim_id]} />)}
          </Card>
        </section>
      )}
    </div>
  );
}

function AgreementRow({ agreement: a, claim }) {
  const cfg = STATUS_CONFIG[a.status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  const daysSinceSent = a.sent_at ? differenceInDays(new Date(), new Date(a.sent_at)) : null;
  const isOverdue = a.status === 'sent' && daysSinceSent !== null && daysSinceSent > 7;

  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.className}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm truncate">{a.title || a.template_type || 'Fee Agreement'}</span>
          {isOverdue && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-critical-soft text-critical border border-critical-soft/50 font-medium">
              Overdue {daysSinceSent}d
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
          {claim && (
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3" />
              {claim.owner_name} — {claim.county_name}, {claim.state}
            </span>
          )}
          {a.sent_at && <span>Sent {format(new Date(a.sent_at), 'MMM d, yyyy')}</span>}
          {a.signed_at && <span>· Signed {format(new Date(a.signed_at), 'MMM d, yyyy')}</span>}
          {a.signer_email && <span>· {a.signer_email}</span>}
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <Badge variant="outline" className={`text-[10px] border ${cfg.className}`}>{cfg.label}</Badge>
        {claim && (
          <Link to={`/workspace/${claim.id}`}>
            <Button size="sm" variant="ghost">
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}