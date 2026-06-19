// Submission Ops Pack — shared enums, labels, colors, and helpers

export const SUBMISSION_METHOD_LABELS = {
  mail: 'Mail',
  certified_mail: 'Certified Mail',
  certified_mail_return_receipt: 'Certified Mail + Return Receipt',
  priority_mail: 'Priority Mail',
  overnight: 'Overnight',
  email: 'Email',
  portal: 'Portal',
  in_person: 'In Person',
  attorney_filed: 'Attorney Filed',
  court_filed: 'Court Filed',
  other: 'Other',
};

export const DELIVERY_STATUS_LABELS = {
  not_sent: 'Not Sent',
  prepared: 'Prepared',
  mailed: 'Mailed',
  accepted_by_carrier: 'Accepted by Carrier',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  delivery_attempted: 'Delivery Attempted',
  returned_to_sender: 'Returned to Sender',
  lost: 'Lost',
  exception: 'Exception',
  unknown: 'Unknown',
};

export const DELIVERY_STATUS_COLORS = {
  not_sent: 'bg-muted text-muted-foreground',
  prepared: 'bg-muted text-muted-foreground',
  mailed: 'bg-info-soft text-info',
  accepted_by_carrier: 'bg-info-soft text-info',
  in_transit: 'bg-info-soft text-info',
  out_for_delivery: 'bg-warning-soft text-warning',
  delivered: 'bg-success-soft text-success',
  delivery_attempted: 'bg-warning-soft text-warning',
  returned_to_sender: 'bg-critical-soft text-critical',
  lost: 'bg-critical-soft text-critical',
  exception: 'bg-critical-soft text-critical',
  unknown: 'bg-muted text-muted-foreground',
};

export const PACKAGE_STATUS_LABELS = {
  draft: 'Draft',
  ready_to_send: 'Ready to Send',
  sent: 'Sent',
  delivered: 'Delivered',
  acknowledged: 'Acknowledged',
  followup_needed: 'Follow-Up Needed',
  resubmission_needed: 'Resubmission Needed',
  completed: 'Completed',
  failed: 'Failed',
};

export const PACKAGE_STATUS_COLORS = {
  draft: 'bg-muted text-muted-foreground',
  ready_to_send: 'bg-info-soft text-info',
  sent: 'bg-info-soft text-info',
  delivered: 'bg-success-soft text-success',
  acknowledged: 'bg-success-soft text-success',
  followup_needed: 'bg-warning-soft text-warning',
  resubmission_needed: 'bg-critical-soft text-critical',
  completed: 'bg-success-soft text-success',
  failed: 'bg-critical-soft text-critical',
};

export const RECEIPT_STATUS_LABELS = {
  none: 'None',
  proof_of_mailing_saved: 'Proof of Mailing Saved',
  return_receipt_requested: 'Return Receipt Requested',
  return_receipt_received: 'Return Receipt Received',
  electronic_receipt_received: 'Electronic Receipt Received',
  missing_receipt: 'Missing Receipt',
  disputed: 'Disputed',
};

export const RECEIPT_STATUS_COLORS = {
  none: 'bg-muted text-muted-foreground',
  proof_of_mailing_saved: 'bg-success-soft text-success',
  return_receipt_requested: 'bg-info-soft text-info',
  return_receipt_received: 'bg-success-soft text-success',
  electronic_receipt_received: 'bg-success-soft text-success',
  missing_receipt: 'bg-warning-soft text-warning',
  disputed: 'bg-critical-soft text-critical',
};

export const ACK_STATUS_LABELS = {
  none: 'None',
  pending: 'Pending',
  county_confirmed_received: 'County Confirmed Receipt',
  county_reviewing: 'County Reviewing',
  county_requested_resubmission: 'Resubmission Requested',
  county_rejected_delivery: 'County Rejected Delivery',
  county_unresponsive: 'County Unresponsive',
};

export const ACK_STATUS_COLORS = {
  none: 'bg-muted text-muted-foreground',
  pending: 'bg-warning-soft text-warning',
  county_confirmed_received: 'bg-success-soft text-success',
  county_reviewing: 'bg-info-soft text-info',
  county_requested_resubmission: 'bg-critical-soft text-critical',
  county_rejected_delivery: 'bg-critical-soft text-critical',
  county_unresponsive: 'bg-critical-soft text-critical',
};

export const PROOF_TYPE_LABELS = {
  usps_acceptance_receipt: 'USPS Acceptance Receipt',
  ps_3800_certified_mail: 'PS 3800 Certified Mail',
  ps_3811_return_receipt: 'PS 3811 Return Receipt',
  electronic_return_receipt: 'Electronic Return Receipt',
  proof_of_delivery: 'Proof of Delivery',
  mailing_label: 'Mailing Label',
  tracking_screenshot: 'Tracking Screenshot',
  county_delivery_email: 'County Delivery Email',
  signed_green_card: 'Signed Green Card',
  returned_envelope: 'Returned Envelope',
  other: 'Other',
};

export const RESUBMISSION_REASON_LABELS = {
  missing_document: 'Missing Document',
  wrong_form_version: 'Wrong Form Version',
  wrong_recipient: 'Wrong Recipient / Department',
  delivery_failed: 'Delivery Failed',
  county_requested_correction: 'County Requested Correction',
  signature_or_notary_issue: 'Signature / Notary Issue',
  parcel_or_claimant_mismatch: 'Parcel or Claimant Mismatch',
  incomplete_packet: 'Incomplete Packet',
  unknown: 'Unknown',
  other: 'Other',
};

export const MAILING_EVENT_TYPE_LABELS = {
  prepared: 'Packet Prepared',
  mailed: 'Mailed',
  acceptance_scan: 'USPS Acceptance Scan',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivery_attempted: 'Delivery Attempted',
  delivered: 'Delivered',
  returned_to_sender: 'Returned to Sender',
  lost: 'Lost / Missing',
  exception: 'Exception Flagged',
  receipt_requested: 'Return Receipt Requested',
  receipt_received: 'Return Receipt Received',
  county_ack: 'County Acknowledged',
  resubmission_triggered: 'Resubmission Triggered',
  note: 'Note Added',
};

export const MAILING_EVENT_COLORS = {
  prepared: 'bg-muted text-muted-foreground',
  mailed: 'bg-info-soft text-info',
  acceptance_scan: 'bg-info-soft text-info',
  in_transit: 'bg-info-soft text-info',
  out_for_delivery: 'bg-warning-soft text-warning',
  delivery_attempted: 'bg-warning-soft text-warning',
  delivered: 'bg-success-soft text-success',
  returned_to_sender: 'bg-critical-soft text-critical',
  lost: 'bg-critical-soft text-critical',
  exception: 'bg-critical-soft text-critical',
  receipt_requested: 'bg-info-soft text-info',
  receipt_received: 'bg-success-soft text-success',
  county_ack: 'bg-success-soft text-success',
  resubmission_triggered: 'bg-critical-soft text-critical',
  note: 'bg-muted text-muted-foreground',
};

// Normalize raw USPS tracking text to delivery_status enum
export function normalizeTrackingText(raw = '') {
  const t = raw.toLowerCase();
  if (t.includes('accepted') || t.includes('acceptance')) return 'accepted_by_carrier';
  if (t.includes('out for delivery')) return 'out_for_delivery';
  if (t.includes('delivery attempt') || t.includes('attempted')) return 'delivery_attempted';
  if (t.includes('delivered')) return 'delivered';
  if (t.includes('return to sender') || t.includes('returned')) return 'returned_to_sender';
  if (t.includes('in transit') || t.includes('moving through network')) return 'in_transit';
  if (t.includes('delayed') || t.includes('exception')) return 'exception';
  if (t.includes('mailed') || t.includes('shipped')) return 'mailed';
  return 'unknown';
}

export const CERTIFIED_MAIL_METHODS = ['certified_mail', 'certified_mail_return_receipt'];

export function isCertifiedMail(method) {
  return CERTIFIED_MAIL_METHODS.includes(method);
}

export const EXCEPTION_STATUSES = ['delivery_attempted','returned_to_sender','lost','exception'];

export function isException(deliveryStatus) {
  return EXCEPTION_STATUSES.includes(deliveryStatus);
}