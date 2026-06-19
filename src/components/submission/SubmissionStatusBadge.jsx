import React from 'react';
import {
  PACKAGE_STATUS_LABELS, PACKAGE_STATUS_COLORS,
  DELIVERY_STATUS_LABELS, DELIVERY_STATUS_COLORS,
  ACK_STATUS_LABELS, ACK_STATUS_COLORS,
  RECEIPT_STATUS_LABELS, RECEIPT_STATUS_COLORS,
} from '@/lib/submissionEnums';

export function PackageStatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${PACKAGE_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {PACKAGE_STATUS_LABELS[status] || status}
    </span>
  );
}

export function DeliveryStatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${DELIVERY_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {DELIVERY_STATUS_LABELS[status] || status}
    </span>
  );
}

export function AckStatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${ACK_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {ACK_STATUS_LABELS[status] || status}
    </span>
  );
}

export function ReceiptStatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${RECEIPT_STATUS_COLORS[status] || 'bg-muted text-muted-foreground'}`}>
      {RECEIPT_STATUS_LABELS[status] || status}
    </span>
  );
}