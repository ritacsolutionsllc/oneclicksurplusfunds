import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { format } from 'date-fns';
import {
  Activity as ActivityIcon,
  ArrowRight,
  CheckCircle2,
  Phone,
  Mail,
  MessageSquare,
  FileText,
  PenLine,
  Search,
  StickyNote,
  AlertCircle,
} from 'lucide-react';
import { CLAIM_STAGE_LABEL, CLAIM_PRIORITY_LABEL } from '@/lib/claimStageLabels';

const TYPE_META = {
  note:                { icon: StickyNote,   color: 'text-muted-foreground', label: 'Note' },
  stage_change:        { icon: ArrowRight,   color: 'text-info',             label: 'Stage change' },
  priority_change:     { icon: AlertCircle,  color: 'text-warning',          label: 'Priority change' },
  task_created:        { icon: CheckCircle2, color: 'text-muted-foreground', label: 'Task created' },
  task_completed:      { icon: CheckCircle2, color: 'text-success',          label: 'Task completed' },
  call:                { icon: Phone,        color: 'text-info',             label: 'Call' },
  sms:                 { icon: MessageSquare,color: 'text-info',             label: 'SMS' },
  email:               { icon: Mail,         color: 'text-info',             label: 'Email' },
  document_upload:     { icon: FileText,     color: 'text-muted-foreground', label: 'Document' },
  document_generated:  { icon: FileText,     color: 'text-muted-foreground', label: 'Document' },
  agreement_created:   { icon: PenLine,      color: 'text-muted-foreground', label: 'Agreement' },
  agreement_sent:      { icon: PenLine,      color: 'text-info',             label: 'Agreement sent' },
  agreement_signed:    { icon: PenLine,      color: 'text-success',          label: 'Agreement signed' },
  osint_lookup:        { icon: Search,       color: 'text-muted-foreground', label: 'OSINT lookup' },
  system:              { icon: ActivityIcon, color: 'text-muted-foreground', label: 'System' },
};

function channelToType(channel) {
  if (channel === 'phone') return 'call';
  if (channel === 'sms') return 'sms';
  if (channel === 'email') return 'email';
  return 'note';
}

export default function ClaimActivityTimeline({ claim }) {
  const claimId = claim?.id;

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ['activities', claimId],
    queryFn: () => base44.entities.Activity.filter({ claim_id: claimId }, '-happened_at'),
    enabled: !!claimId,
  });

  const { data: contactLogs = [] } = useQuery({
    queryKey: ['contact_logs', claimId],
    queryFn: () => base44.entities.ContactLog.filter({ claim_id: claimId }, '-created_date'),
    enabled: !!claimId,
  });

  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements', claimId],
    queryFn: () => base44.entities.Agreement.filter({ claim_id: claimId }, '-created_date'),
    enabled: !!claimId,
  });

  // Roll the legacy timestamped notes, contact logs, and agreements into the
  // same unified timeline. New events go through the Activity entity directly.
  const events = useMemo(() => {
    const rows = [];

    activities.forEach((a) => {
      rows.push({
        id: 'a:' + a.id,
        ts: a.happened_at || a.created_date,
        type: a.activity_type,
        summary: a.summary || TYPE_META[a.activity_type]?.label || 'Activity',
        body: a.body,
        actor: a.actor_name || a.actor_email,
      });
    });

    (claim?.internal_notes || []).forEach((n, i) => {
      rows.push({
        id: 'n:' + (n.id || i),
        ts: n.created_at,
        type: n.type === 'note' ? 'note' : (n.type || 'note'),
        summary: n.type && n.type !== 'note' ? `${n.type[0].toUpperCase()}${n.type.slice(1)}` : 'Internal note',
        body: n.body,
        actor: n.author_name || n.author_email,
      });
    });

    contactLogs.forEach((l) => {
      rows.push({
        id: 'c:' + l.id,
        ts: l.created_date,
        type: channelToType(l.channel),
        summary: `${l.direction === 'inbound' ? 'Inbound' : 'Outbound'} ${l.channel} · ${l.status}`,
        body: l.notes,
        actor: null,
      });
    });

    agreements.forEach((g) => {
      if (g.signed_at) {
        rows.push({
          id: 'gs:' + g.id,
          ts: g.signed_at,
          type: 'agreement_signed',
          summary: `${(g.type || 'agreement').replace('_', ' ')} signed${g.signer_name ? ' by ' + g.signer_name : ''}`,
          body: null,
          actor: g.signer_name || g.signer_email,
        });
      }
      if (g.sent_at) {
        rows.push({
          id: 'gx:' + g.id,
          ts: g.sent_at,
          type: 'agreement_sent',
          summary: `${(g.type || 'agreement').replace('_', ' ')} sent${g.recipient_email ? ' to ' + g.recipient_email : ''}`,
          body: null,
          actor: null,
        });
      }
    });

    return rows
      .filter((r) => r.ts)
      .sort((a, b) => new Date(b.ts) - new Date(a.ts));
  }, [activities, contactLogs, agreements, claim?.internal_notes]);

  if (isLoading) {
    return <div className="text-muted-foreground text-sm">Loading timeline…</div>;
  }

  if (events.length === 0) {
    return (
      <Card className="p-10 text-center">
        <ActivityIcon className="w-7 h-7 mx-auto text-muted-foreground/50" />
        <h3 className="font-display text-xl mt-3">No activity yet</h3>
        <p className="text-muted-foreground text-sm mt-2 max-w-md mx-auto">
          Stage changes, contact logs, agreements, and notes will appear here automatically as you work the claim.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3 bg-muted/30 border-b border-border text-sm font-medium">
        Timeline ({events.length})
      </div>
      <div className="divide-y divide-border">
        {events.map((e) => (
          <TimelineRow key={e.id} event={e} />
        ))}
      </div>
    </Card>
  );
}

function TimelineRow({ event }) {
  const meta = TYPE_META[event.type] || TYPE_META.note;
  const Icon = meta.icon;
  const date = event.ts ? new Date(event.ts) : null;

  return (
    <div className="px-5 py-4 flex gap-3">
      <div className={`flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center ${meta.color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-medium text-sm">{event.summary}</div>
          <div className="text-xs text-muted-foreground">
            {date ? format(date, 'MMM d, yyyy h:mm a') : ''}
          </div>
        </div>
        {event.body && (
          <div className="text-sm text-foreground/85 mt-1.5 whitespace-pre-wrap">{event.body}</div>
        )}
        {event.actor && (
          <div className="text-xs text-muted-foreground mt-1">by {event.actor}</div>
        )}
      </div>
    </div>
  );
}

export { CLAIM_STAGE_LABEL, CLAIM_PRIORITY_LABEL };