import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { CheckCircle2, AlertCircle, Clock, Upload, XCircle, FileText } from 'lucide-react';

const STATUS_CONFIG = {
  missing:     { label: 'Pending',     icon: Clock,        className: 'text-warning bg-warning-soft border-warning-soft' },
  in_progress: { label: 'In progress', icon: Upload,       className: 'text-info bg-info-soft border-info-soft' },
  ready:       { label: 'Received',    icon: CheckCircle2, className: 'text-success bg-success-soft border-success-soft' },
  submitted:   { label: 'Submitted',   icon: CheckCircle2, className: 'text-success bg-success-soft border-success-soft' },
  rejected:    { label: 'Rejected',    icon: XCircle,      className: 'text-critical bg-critical-soft border-critical-soft' },
};

// Docs that originate from the claimant (uploaded via sign page or marked as claimant-sourced)
const CLAIMANT_KINDS = ['id_proof', 'claim_form', 'heirship', 'poa', 'deed'];

export default function ClaimDocStatusTracker({ claim }) {
  const claimId = claim?.id;

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['claim_docs', claimId],
    queryFn: () => base44.entities.ClaimDocument.filter({ claim_id: claimId }, 'order'),
    enabled: !!claimId,
  });

  if (isLoading) return null;
  if (docs.length === 0) return null;

  // Split: claimant-sourced docs vs. preparer docs
  const claimantDocs = docs.filter(d =>
    d.source === 'claimant_upload' || CLAIMANT_KINDS.includes(d.kind)
  );
  const preparerDocs = docs.filter(d =>
    !claimantDocs.includes(d) && d.source !== 'claimant_upload'
  );

  const allRequired = docs.filter(d => d.required !== false);
  const pendingCount = allRequired.filter(d => !d.status || d.status === 'missing').length;
  const receivedCount = allRequired.filter(d => d.status === 'ready' || d.status === 'submitted').length;
  const rejectedCount = allRequired.filter(d => d.status === 'rejected').length;

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-sm">Document Status Tracker</h3>
        <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
          {pendingCount > 0 && <span className="text-warning font-medium">{pendingCount} pending</span>}
          {rejectedCount > 0 && <span className="text-critical font-medium">{rejectedCount} rejected</span>}
          <span className="text-success font-medium">{receivedCount} received</span>
        </div>
      </div>

      {/* Claimant docs */}
      {claimantDocs.length > 0 && (
        <div className="mb-4">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">From claimant</div>
          <div className="space-y-2">
            {claimantDocs.map(doc => (
              <DocStatusRow key={doc.id} doc={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Preparer / internal docs */}
      {preparerDocs.length > 0 && (
        <div>
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Filing packet</div>
          <div className="space-y-2">
            {preparerDocs.map(doc => (
              <DocStatusRow key={doc.id} doc={doc} />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function DocStatusRow({ doc }) {
  const cfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG.missing;
  const Icon = cfg.icon;

  return (
    <div className="flex items-center gap-3 text-sm">
      <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-medium min-w-[90px] justify-center ${cfg.className}`}>
        <Icon className="w-3 h-3" />
        {cfg.label}
      </div>
      <span className="flex-1 truncate text-foreground">{doc.name}</span>
      {doc.source === 'claimant_upload' && (
        <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">claimant</span>
      )}
      {doc.file_url && (
        <a
          href={doc.file_url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-primary hover:underline flex-shrink-0"
        >
          View
        </a>
      )}
    </div>
  );
}