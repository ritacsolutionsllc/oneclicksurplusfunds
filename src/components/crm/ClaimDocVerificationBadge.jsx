import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, XCircle, CheckCircle, Clock } from 'lucide-react';
import {
  CRM_DOC_VERIFICATION_STATUS_LABELS,
  CRM_DOC_VERIFICATION_STATUS_COLORS,
  READINESS_IMPACT_COLORS,
} from '@/lib/monitorEnums';

export default function ClaimDocVerificationBadge({ snapshot, compact = false }) {
  if (!snapshot) return null;

  const status = snapshot.crm_document_verification_status || 'not_started';
  const impact = snapshot.readiness_impact || 'none';

  const Icon =
    status === 'verified_current' ? CheckCircle :
    status === 'blocked' || status === 'broken_source' ? XCircle :
    ['stale_review_needed', 'source_changed_review_needed', 'mapper_review_needed'].includes(status) ? AlertTriangle :
    Shield;

  if (compact) {
    return (
      <Badge className={`text-[10px] inline-flex items-center gap-1 ${CRM_DOC_VERIFICATION_STATUS_COLORS[status]}`}>
        <Icon className="w-3 h-3" />
        {CRM_DOC_VERIFICATION_STATUS_LABELS[status]}
      </Badge>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <Badge className={`text-[10px] inline-flex items-center gap-1 ${CRM_DOC_VERIFICATION_STATUS_COLORS[status]}`}>
        <Icon className="w-3 h-3" />
        {CRM_DOC_VERIFICATION_STATUS_LABELS[status]}
      </Badge>
      {snapshot.summary && (
        <div className="text-[10px] text-muted-foreground">{snapshot.summary}</div>
      )}
      {(snapshot.stale_source_count > 0 || snapshot.broken_source_count > 0 || snapshot.open_review_tasks_count > 0) && (
        <div className="flex gap-2 text-[10px] text-muted-foreground">
          {snapshot.broken_source_count > 0 && <span className="text-red-600">{snapshot.broken_source_count} broken</span>}
          {snapshot.stale_source_count > 0 && <span className="text-orange-600">{snapshot.stale_source_count} stale</span>}
          {snapshot.open_review_tasks_count > 0 && <span className="text-yellow-700">{snapshot.open_review_tasks_count} tasks open</span>}
        </div>
      )}
    </div>
  );
}