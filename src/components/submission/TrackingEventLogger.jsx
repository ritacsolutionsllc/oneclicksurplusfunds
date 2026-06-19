import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import MobileSelect from '@/components/common/MobileSelect';
import { normalizeTrackingText, MAILING_EVENT_TYPE_LABELS } from '@/lib/submissionEnums';
import { Plus, Radar } from 'lucide-react';
import { toast } from 'sonner';

const EVENT_OPTIONS = Object.entries(MAILING_EVENT_TYPE_LABELS).map(([value, label]) => ({ value, label }));

export default function TrackingEventLogger({ packet, onLogged }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    event_type: 'acceptance_scan',
    raw_tracking_text: '',
    notes: '',
    exception_flag: false,
    source: 'manual',
  });

  const logMutation = useMutation({
    mutationFn: (data) => base44.entities.MailingEvent.create({
      ...data,
      submission_packet_id: packet.id,
      claim_id: packet.claim_id,
      event_datetime: new Date().toISOString(),
      normalized_summary: data.raw_tracking_text ? normalizeTrackingText(data.raw_tracking_text) !== 'unknown'
        ? `${MAILING_EVENT_TYPE_LABELS[data.event_type]} — ${data.raw_tracking_text}`
        : MAILING_EVENT_TYPE_LABELS[data.event_type]
        : MAILING_EVENT_TYPE_LABELS[data.event_type],
      event_status: normalizeTrackingText(data.raw_tracking_text),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mailing_events', packet.id] });
      setForm({ event_type: 'acceptance_scan', raw_tracking_text: '', notes: '', exception_flag: false, source: 'manual' });
      setOpen(false);
      toast.success('Tracking event logged');
      onLogged?.();
    },
  });

  return (
    <div className="space-y-2">
      <Button size="sm" variant="outline" onClick={() => setOpen(v => !v)} className="w-full">
        <Radar className="w-3.5 h-3.5 mr-1.5" /> Log Tracking Event
      </Button>

      {open && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Event Type</Label>
              <div className="mt-1">
                <MobileSelect value={form.event_type} onValueChange={v => setForm(f => ({ ...f, event_type: v }))} label="Event Type" options={EVENT_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Raw Tracking Text (optional)</Label>
              <Input className="mt-1" value={form.raw_tracking_text} onChange={e => setForm(f => ({ ...f, raw_tracking_text: e.target.value }))} placeholder="e.g. Delivered Front Door" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea rows={2} className="mt-1" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Switch checked={form.exception_flag} onCheckedChange={v => setForm(f => ({ ...f, exception_flag: v }))} />
            Flag as Exception
          </label>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => logMutation.mutate(form)} disabled={logMutation.isPending}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Log Event
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}