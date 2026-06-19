import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { AckStatusBadge } from './SubmissionStatusBadge';
import { ACK_STATUS_LABELS } from '@/lib/submissionEnums';
import { Building2, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const ACK_OPTIONS = Object.entries(ACK_STATUS_LABELS).map(([value, label]) => ({ value, label }));
const METHOD_OPTIONS = [
  { value: 'phone', label: 'Phone' }, { value: 'email', label: 'Email' },
  { value: 'portal', label: 'Portal' }, { value: 'mail', label: 'Mail' },
  { value: 'in_person', label: 'In Person' }, { value: 'other', label: 'Other' },
];

export default function CountyAcknowledgmentCard({ packet }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    acknowledgment_status: 'county_confirmed_received',
    acknowledgment_date: new Date().toISOString().slice(0, 10),
    contact_name: '',
    contact_role: '',
    communication_method: 'phone',
    summary: '',
    next_action_date: '',
    notes: '',
  });

  const { data: acks = [] } = useQuery({
    queryKey: ['county_acks', packet?.id],
    queryFn: () => base44.entities.CountyAcknowledgment.filter({ submission_packet_id: packet.id }, '-created_date', 20),
    enabled: !!packet?.id,
  });

  const saveMutation = useMutation({
    mutationFn: (data) => base44.entities.CountyAcknowledgment.create({
      ...data,
      submission_packet_id: packet.id,
      claim_id: packet.claim_id,
      county_slug: packet.county_slug,
      county_name: packet.county_name,
      recorded_by: user?.email,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['county_acks', packet.id] });
      setShowForm(false);
      toast.success('Acknowledgment logged');
    },
  });

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" /> County Acknowledgment</h4>
        <Button size="sm" variant="outline" onClick={() => setShowForm(v => !v)}><Plus className="w-3.5 h-3.5 mr-1" /> Log Ack</Button>
      </div>

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Status</Label>
              <div className="mt-1">
                <MobileSelect value={form.acknowledgment_status} onValueChange={v => setForm(f => ({ ...f, acknowledgment_status: v }))} label="Status" options={ACK_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Date</Label>
              <Input type="date" className="mt-1" value={form.acknowledgment_date} onChange={e => setForm(f => ({ ...f, acknowledgment_date: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Contact Name</Label>
              <Input className="mt-1" value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Communication Method</Label>
              <div className="mt-1">
                <MobileSelect value={form.communication_method} onValueChange={v => setForm(f => ({ ...f, communication_method: v }))} label="Method" options={METHOD_OPTIONS} />
              </div>
            </div>
          </div>
          <div>
            <Label className="text-xs">Summary</Label>
            <Textarea rows={2} className="mt-1" value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} placeholder="What did the county confirm?" />
          </div>
          <div>
            <Label className="text-xs">Next Action Date</Label>
            <Input type="date" className="mt-1 w-48" value={form.next_action_date} onChange={e => setForm(f => ({ ...f, next_action_date: e.target.value }))} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>Save</Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {acks.length === 0 ? (
        <div className="py-3 text-center text-muted-foreground text-sm italic">No acknowledgments logged.</div>
      ) : (
        <div className="space-y-2">
          {acks.map(a => (
            <div key={a.id} className="p-3 rounded-lg border border-border bg-card space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <AckStatusBadge status={a.acknowledgment_status} />
                {a.acknowledgment_date && <span className="text-xs text-muted-foreground">{format(new Date(a.acknowledgment_date), 'MMM d, yyyy')}</span>}
              </div>
              {a.summary && <div className="text-sm">{a.summary}</div>}
              {(a.contact_name || a.recorded_by) && (
                <div className="text-xs text-muted-foreground">
                  {a.contact_name && `Contact: ${a.contact_name}`}
                  {a.recorded_by && ` · Recorded by ${a.recorded_by}`}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}