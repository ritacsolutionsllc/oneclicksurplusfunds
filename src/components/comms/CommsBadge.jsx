import React from 'react';
import { cn } from '@/lib/utils';
import { Mail, MessageSquare, Phone, FileText, AlertCircle, Bell, CheckCircle2, Clock, XCircle, Eye } from 'lucide-react';

const CHANNEL_CONFIG = {
  email: { label: 'Email', icon: Mail, cls: 'bg-info-soft text-info border-info-soft' },
  sms: { label: 'SMS', icon: MessageSquare, cls: 'bg-new-soft text-status-new border-new-soft' },
  internal_note: { label: 'Note', icon: FileText, cls: 'bg-muted text-muted-foreground border-border' },
  call_log: { label: 'Call', icon: Phone, cls: 'bg-success-soft text-success border-success-soft' },
  voicemail: { label: 'Voicemail', icon: Phone, cls: 'bg-warning-soft text-warning border-warning-soft' },
  mail: { label: 'Mail', icon: FileText, cls: 'bg-muted text-muted-foreground border-border' },
  portal: { label: 'Portal', icon: FileText, cls: 'bg-new-soft text-status-new border-new-soft' },
};

const DELIVERY_CONFIG = {
  draft: { label: 'Draft', icon: FileText, cls: 'bg-muted text-muted-foreground' },
  queued: { label: 'Queued', icon: Clock, cls: 'bg-warning-soft text-warning' },
  sent: { label: 'Sent', icon: Mail, cls: 'bg-info-soft text-info' },
  delivered: { label: 'Delivered', icon: CheckCircle2, cls: 'bg-success-soft text-success' },
  failed: { label: 'Failed', icon: XCircle, cls: 'bg-critical-soft text-critical' },
  replied: { label: 'Replied', icon: MessageSquare, cls: 'bg-success-soft text-success' },
  needs_manual_review: { label: 'Needs Review', icon: Eye, cls: 'bg-warning-soft text-warning' },
  cancelled: { label: 'Cancelled', icon: XCircle, cls: 'bg-muted text-muted-foreground' },
};

const ESCALATION_CONFIG = {
  info: { label: 'Info', cls: 'bg-info-soft text-info' },
  warning: { label: 'Warning', cls: 'bg-warning-soft text-warning' },
  urgent: { label: 'Urgent', cls: 'bg-critical-soft text-critical' },
  manager_review: { label: 'Manager Review', cls: 'bg-new-soft text-status-new' },
};

const REMINDER_STATUS_CONFIG = {
  scheduled: { label: 'Scheduled', cls: 'bg-muted text-muted-foreground' },
  due_today: { label: 'Due Today', cls: 'bg-warning-soft text-warning' },
  overdue: { label: 'Overdue', cls: 'bg-critical-soft text-critical' },
  completed: { label: 'Done', cls: 'bg-success-soft text-success' },
  cancelled: { label: 'Cancelled', cls: 'bg-muted text-muted-foreground' },
  snoozed: { label: 'Snoozed', cls: 'bg-muted text-muted-foreground' },
  escalated: { label: 'Escalated', cls: 'bg-critical-soft text-critical' },
};

export function ChannelBadge({ channel, className }) {
  const cfg = CHANNEL_CONFIG[channel] || { label: channel, icon: Mail, cls: 'bg-muted text-muted-foreground' };
  const Icon = cfg.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border font-semibold', cfg.cls, className)}>
      <Icon className="w-2.5 h-2.5" />{cfg.label}
    </span>
  );
}

export function DeliveryBadge({ status, className }) {
  const cfg = DELIVERY_CONFIG[status] || { label: status, icon: Bell, cls: 'bg-muted text-muted-foreground' };
  const Icon = cfg.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold', cfg.cls, className)}>
      <Icon className="w-2.5 h-2.5" />{cfg.label}
    </span>
  );
}

export function EscalationLevelBadge({ level, className }) {
  const cfg = ESCALATION_CONFIG[level] || { label: level, cls: 'bg-muted text-muted-foreground' };
  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold', cfg.cls, className)}>
      <AlertCircle className="w-2.5 h-2.5" />{cfg.label}
    </span>
  );
}

export function ReminderStatusBadge({ status, className }) {
  const cfg = REMINDER_STATUS_CONFIG[status] || { label: status, cls: 'bg-muted text-muted-foreground' };
  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold', cfg.cls, className)}>
      <Bell className="w-2.5 h-2.5" />{cfg.label}
    </span>
  );
}