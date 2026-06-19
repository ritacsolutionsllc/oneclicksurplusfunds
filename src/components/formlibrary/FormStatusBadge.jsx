import React from 'react';
import { Badge } from '@/components/ui/badge';
import {
  FORM_STATUS_LABELS, FORM_STATUS_COLORS,
  VERIFICATION_STATUS_LABELS, VERIFICATION_STATUS_COLORS,
  CONFIDENCE_LABELS, CONFIDENCE_COLORS,
  SYNC_STATUS_LABELS, SYNC_STATUS_COLORS,
} from '@/lib/formLibraryEnums';

export function FormStatusBadge({ status }) {
  if (!status) return null;
  return (
    <Badge className={`text-[10px] ${FORM_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {FORM_STATUS_LABELS[status] || status}
    </Badge>
  );
}

export function VerificationBadge({ status }) {
  if (!status) return null;
  return (
    <Badge className={`text-[10px] ${VERIFICATION_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {VERIFICATION_STATUS_LABELS[status] || status}
    </Badge>
  );
}

export function ConfidenceBadge({ level }) {
  if (!level) return null;
  return (
    <Badge className={`text-[10px] ${CONFIDENCE_COLORS[level] || 'bg-muted text-muted-foreground'}`}>
      {CONFIDENCE_LABELS[level] || level}
    </Badge>
  );
}

export function SyncStatusBadge({ status }) {
  if (!status) return null;
  return (
    <Badge className={`text-[10px] ${SYNC_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {SYNC_STATUS_LABELS[status] || status}
    </Badge>
  );
}