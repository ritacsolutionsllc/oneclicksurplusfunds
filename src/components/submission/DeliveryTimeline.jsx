import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { MAILING_EVENT_TYPE_LABELS, MAILING_EVENT_COLORS } from '@/lib/submissionEnums';
import { format } from 'date-fns';
import { AlertTriangle } from 'lucide-react';

export default function DeliveryTimeline({ packetId }) {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['mailing_events', packetId],
    queryFn: () => base44.entities.MailingEvent.filter({ submission_packet_id: packetId }, 'event_datetime', 100),
    enabled: !!packetId,
  });

  if (isLoading) return <div className="py-4 text-center text-muted-foreground text-sm">Loading timeline…</div>;
  if (events.length === 0) return <div className="py-4 text-center text-muted-foreground text-sm italic">No tracking events yet.</div>;

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
      <div className="space-y-1">
        {events.map((ev) => {
          const colorClass = MAILING_EVENT_COLORS[ev.event_type] || 'bg-muted text-muted-foreground';
          return (
            <div key={ev.id} className="flex gap-4 pl-10 relative py-2">
              <div className={`absolute left-2 top-3 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold border-2 border-background ${colorClass}`}>
                {ev.exception_flag ? <AlertTriangle className="w-2.5 h-2.5" /> : null}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-semibold ${colorClass}`}>
                    {MAILING_EVENT_TYPE_LABELS[ev.event_type] || ev.event_type}
                  </span>
                  {ev.exception_flag && (
                    <span className="text-[10px] font-semibold text-critical bg-critical-soft px-1.5 py-0.5 rounded-full">Exception</span>
                  )}
                </div>
                {ev.normalized_summary && (
                  <div className="text-sm mt-0.5">{ev.normalized_summary}</div>
                )}
                {ev.raw_tracking_text && ev.raw_tracking_text !== ev.normalized_summary && (
                  <div className="text-xs text-muted-foreground italic mt-0.5">Raw: {ev.raw_tracking_text}</div>
                )}
                <div className="text-xs text-muted-foreground mt-0.5">
                  {ev.event_datetime ? format(new Date(ev.event_datetime), 'MMM d, yyyy h:mm a') : ''}
                  {ev.source && ` · ${ev.source}`}
                </div>
                {ev.notes && <div className="text-xs text-muted-foreground mt-0.5 italic">{ev.notes}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}