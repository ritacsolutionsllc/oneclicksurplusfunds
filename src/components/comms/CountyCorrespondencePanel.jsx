import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import MobileSelect from '@/components/common/MobileSelect';
import { Building2, Plus, ArrowDownLeft, ArrowUpRight, FileCheck } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const LOG_TYPE_OPTIONS = [
  { value: 'county_call', label: 'Phone Call' },
  { value: 'county_email', label: 'Email' },
  { value: 'voicemail', label: 'Voicemail' },
  { value: 'mailed_packet', label: 'Mailed Packet' },
  { value: 'mailed_followup', label: 'Mailed Follow-up' },
  { value: 'portal_check', label: 'Portal Check' },
  { value: 'in_person_visit', label: 'In-Person Visit' },
  { value: 'deficiency_notice_received', label: 'Deficiency Notice Received' },
  { value: 'award_letter_received', label: 'Award Letter Received' },
  { value: 'payment_confirmation_received', label: 'Payment Confirmation Received' },
  { value: 'returned_mail', label: 'Returned Mail' },
  { value: 'wrong_contact', label: 'Wrong Contact / Routing Issue' },
  { value: 'other', label: 'Other' },
];

const LOG_TYPE_LABELS = Object.fromEntries(LOG_TYPE_OPTIONS.map(o => [o.value, o.label]));

const INBOUND_TYPES = ['deficiency_notice_received', 'award_letter_received', 'payment_confirmation_received', 'returned_mail'];

export default function CountyCorrespondencePanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    log_type: 'county_call',
    direction: 'outbound',
    summary: '',
    next_action_date: '',
    next_action_note: '',
  });

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['county_correspondence', claim.id],
    queryFn: () => base44.entities.CountyCorrespondence.filter({ claim_id: claim.id }, '-occurred_at', 50),
    enabled: !!claim.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.CountyCorrespondence.create({
      ...data,
      claim_id: claim.id,
      county_name: claim.county_name,
      county_slug: claim.county_slug,
      staff_owner: user?.email,
      occurred_at: new Date().toISOString(),
      direction: INBOUND_TYPES.includes(data.log_type) ? 'inbound' : data.direction,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['county_correspondence', claim.id] });
      setForm({ log_type: 'county_call', direction: 'outbound', summary: '', next_action_date: '', next_action_note: '' });
      setShowForm(false);
      toast.success('Correspondence logged');
    },
  });

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          County Correspondence
          <span className="text-sm font-sans text-muted-foreground">({logs.length})</span>
        </h3>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Log
        </Button>
      </div>

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Type</Label>
              <div className="mt-1">
                <MobileSelect value={form.log_type} onValueChange={v => setForm(f => ({ ...f, log_type: v }))} label="Type" options={LOG_TYPE_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Direction</Label>
              <div className="mt-1">
                <MobileSelect value={form.direction} onValueChange={v => setForm(f => ({ ...f, direction: v }))} label="Direction" options={[
                  { value: 'outbound', label: 'Outbound (we contacted county)' },
                  { value: 'inbound', label: 'Inbound (county contacted us)' },
                ]} />
              </div>
            </div>
          </div>
          <div>
            <Label className="text-xs">Summary</Label>
            <Textarea className="mt-1" rows={3} value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} placeholder="What was discussed, confirmed, or received…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Next Action Date</Label>
              <Input type="date" className="mt-1" value={form.next_action_date} onChange={e => setForm(f => ({ ...f, next_action_date: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Next Action Note</Label>
              <Input className="mt-1" value={form.next_action_note} onChange={e => setForm(f => ({ ...f, next_action_note: e.target.value }))} placeholder="Follow up on…" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.summary.trim()}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-4 text-center text-muted-foreground text-sm">Loading…</div>
      ) : logs.length === 0 ? (
        <div className="py-6 text-center text-muted-foreground text-sm italic">No county correspondence logged yet.</div>
      ) : (
        <div className="space-y-2">
          {logs.map(l => (
            <div key={l.id} className="border border-border rounded-lg px-4 py-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  {l.direction === 'inbound' ? (
                    <ArrowDownLeft className="w-3.5 h-3.5 text-success shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-info shrink-0" />
                  )}
                  <span className="text-sm font-medium">{LOG_TYPE_LABELS[l.log_type] || l.log_type}</span>
                  {INBOUND_TYPES.includes(l.log_type) && (
                    <span className="text-[10px] bg-success-soft text-success px-1.5 py-0.5 rounded-full">Inbound</span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {l.occurred_at ? format(new Date(l.occurred_at), 'MMM d, yyyy h:mm a') : ''}
                </span>
              </div>
              {l.summary && <div className="text-sm mt-2 text-foreground/90">{l.summary}</div>}
              {l.next_action_date && (
                <div className="flex items-center gap-1 mt-2 text-xs text-warning">
                  <FileCheck className="w-3 h-3" />
                  Follow up by {format(new Date(l.next_action_date), 'MMM d, yyyy')}
                  {l.next_action_note && <span className="ml-1 text-muted-foreground">— {l.next_action_note}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}