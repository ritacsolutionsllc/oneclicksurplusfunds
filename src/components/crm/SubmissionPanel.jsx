import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Plus, Send, Package, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const METHODS = [
  { value: 'certified_mail', label: 'Certified Mail' },
  { value: 'mail', label: 'Regular Mail' },
  { value: 'overnight', label: 'Overnight' },
  { value: 'email', label: 'Email' },
  { value: 'portal', label: 'Online Portal' },
  { value: 'in_person', label: 'In Person' },
  { value: 'attorney_filed', label: 'Attorney Filed' },
  { value: 'court_filing', label: 'Court Filing' },
  { value: 'other', label: 'Other' },
];

const DELIVERY_STATUSES = [
  { value: 'sent', label: 'Sent' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'returned', label: 'Returned' },
  { value: 'unknown', label: 'Unknown' },
];

const ACK_STATUSES = [
  { value: 'pending', label: 'Pending Ack' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'processing', label: 'Processing' },
  { value: 'decision_pending', label: 'Decision Pending' },
  { value: 'decided', label: 'Decided' },
];

const OUTCOMES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'partially_approved', label: 'Partially Approved' },
  { value: 'denied', label: 'Denied' },
  { value: 'deficiency', label: 'Deficiency' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

const BLANK = {
  submission_date: new Date().toISOString().slice(0, 10),
  submission_method: 'certified_mail',
  submission_destination: '',
  tracking_number: '',
  submitted_by: '',
  original_sent: false,
  notarized_included: false,
  delivery_status: 'sent',
  county_ack_status: 'pending',
  county_contact_person: '',
  county_contact_notes: '',
  next_followup_date: '',
  outcome: 'pending',
  notes: '',
};

export default function SubmissionPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [form, setForm] = useState({ ...BLANK, submitted_by: user?.email || '' });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ['submissions', claim.id],
    queryFn: () => base44.entities.Submission.filter({ claim_id: claim.id }, '-created_date'),
    enabled: !!claim.id,
  });

  const addMutation = useMutation({
    mutationFn: () => base44.entities.Submission.create({ ...form, claim_id: claim.id, county_name: claim.county_name, state: claim.state }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['submissions', claim.id] });
      logActivity({
        claim_id: claim.id,
        activity_type: 'system',
        summary: `Submission created — ${form.submission_method} on ${form.submission_date}`,
        meta: { submission_id: created?.id, method: form.submission_method },
        actor_email: user?.email,
        actor_name: user?.full_name,
      });
      toast.success('Submission recorded');
      setShowForm(false);
      setForm({ ...BLANK, submitted_by: user?.email || '' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Submission.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['submissions', claim.id] });
      toast.success('Submission updated');
    },
  });

  const OUTCOME_COLORS = {
    pending: 'bg-muted text-muted-foreground',
    approved: 'bg-success-soft text-success',
    partially_approved: 'bg-info-soft text-info',
    denied: 'bg-critical-soft text-critical',
    deficiency: 'bg-warning-soft text-warning',
    withdrawn: 'bg-muted text-muted-foreground',
  };

  if (isLoading) return <div className="py-6 text-muted-foreground text-sm">Loading submissions…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Submission History ({submissions.length})</h3>
        <Button size="sm" onClick={() => setShowForm(s => !s)}>
          <Plus className="w-3.5 h-3.5 mr-1.5" /> Record Submission
        </Button>
      </div>

      {showForm && (
        <Card className="p-5 space-y-4">
          <h4 className="font-semibold">New Submission</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Submission Date</Label>
              <Input type="date" className="mt-1.5" value={form.submission_date} onChange={e => set('submission_date', e.target.value)} />
            </div>
            <div>
              <Label>Method</Label>
              <div className="mt-1.5"><MobileSelect value={form.submission_method} onValueChange={v => set('submission_method', v)} label="Method" options={METHODS} /></div>
            </div>
            <div className="sm:col-span-2">
              <Label>Destination (address / email / URL)</Label>
              <Input className="mt-1.5" value={form.submission_destination} onChange={e => set('submission_destination', e.target.value)} />
            </div>
            <div>
              <Label>Tracking Number</Label>
              <Input className="mt-1.5" value={form.tracking_number} onChange={e => set('tracking_number', e.target.value)} />
            </div>
            <div>
              <Label>Submitted By</Label>
              <Input className="mt-1.5" value={form.submitted_by} onChange={e => set('submitted_by', e.target.value)} />
            </div>
            <div>
              <Label>Delivery Status</Label>
              <div className="mt-1.5"><MobileSelect value={form.delivery_status} onValueChange={v => set('delivery_status', v)} label="Delivery" options={DELIVERY_STATUSES} /></div>
            </div>
            <div>
              <Label>Next Follow-up Date</Label>
              <Input type="date" className="mt-1.5" value={form.next_followup_date} onChange={e => set('next_followup_date', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.original_sent} onChange={e => set('original_sent', e.target.checked)} />
                  Originals sent
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.notarized_included} onChange={e => set('notarized_included', e.target.checked)} />
                  Notarized docs included
                </label>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label>Notes</Label>
              <Textarea className="mt-1.5" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={() => addMutation.mutate()} disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Saving…' : 'Record Submission'}
            </Button>
          </div>
        </Card>
      )}

      {submissions.length === 0 && !showForm && (
        <div className="text-center py-10 text-muted-foreground text-sm italic">No submissions recorded yet.</div>
      )}

      <div className="space-y-3">
        {submissions.map(s => (
          <Card key={s.id} className="overflow-hidden">
            <div
              className="px-5 py-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-muted/20"
              onClick={() => setExpanded(expanded === s.id ? null : s.id)}
            >
              <div className="flex items-center gap-3 flex-wrap">
                <Send className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{METHODS.find(m => m.value === s.submission_method)?.label || s.submission_method}</span>
                    {s.submission_date && <span className="text-xs text-muted-foreground">{format(new Date(s.submission_date), 'MMM d, yyyy')}</span>}
                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${OUTCOME_COLORS[s.outcome] || 'bg-muted text-muted-foreground'}`}>
                      {s.outcome}
                    </span>
                  </div>
                  {s.tracking_number && (
                    <div className="text-xs text-muted-foreground mt-0.5">Tracking: {s.tracking_number}</div>
                  )}
                </div>
              </div>
              {expanded === s.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </div>

            {expanded === s.id && (
              <div className="px-5 pb-5 border-t border-border space-y-4 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>County Ack Status</Label>
                    <div className="mt-1.5">
                      <MobileSelect
                        value={s.county_ack_status || 'pending'}
                        onValueChange={v => updateMutation.mutate({ id: s.id, data: { county_ack_status: v } })}
                        label="Ack Status"
                        options={ACK_STATUSES}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Outcome</Label>
                    <div className="mt-1.5">
                      <MobileSelect
                        value={s.outcome || 'pending'}
                        onValueChange={v => updateMutation.mutate({ id: s.id, data: { outcome: v } })}
                        label="Outcome"
                        options={OUTCOMES}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Delivery Status</Label>
                    <div className="mt-1.5">
                      <MobileSelect
                        value={s.delivery_status || 'sent'}
                        onValueChange={v => updateMutation.mutate({ id: s.id, data: { delivery_status: v } })}
                        label="Delivery"
                        options={DELIVERY_STATUSES}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Next Follow-up</Label>
                    <Input
                      type="date"
                      className="mt-1.5"
                      defaultValue={s.next_followup_date || ''}
                      onBlur={e => e.target.value !== (s.next_followup_date || '') && updateMutation.mutate({ id: s.id, data: { next_followup_date: e.target.value } })}
                    />
                  </div>
                  <div>
                    <Label>County Contact</Label>
                    <Input
                      className="mt-1.5"
                      defaultValue={s.county_contact_person || ''}
                      onBlur={e => e.target.value !== (s.county_contact_person || '') && updateMutation.mutate({ id: s.id, data: { county_contact_person: e.target.value } })}
                    />
                  </div>
                  <div>
                    <Label>Destination</Label>
                    <Input className="mt-1.5" defaultValue={s.submission_destination || ''} onBlur={e => updateMutation.mutate({ id: s.id, data: { submission_destination: e.target.value } })} />
                  </div>
                </div>
                <div>
                  <Label>County Contact Notes</Label>
                  <Textarea className="mt-1.5" rows={2} defaultValue={s.county_contact_notes || ''} onBlur={e => e.target.value !== (s.county_contact_notes || '') && updateMutation.mutate({ id: s.id, data: { county_contact_notes: e.target.value } })} />
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  {s.original_sent && <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-success" /> Originals sent</span>}
                  {s.notarized_included && <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-success" /> Notarized included</span>}
                  {s.submitted_by && <span>By: {s.submitted_by}</span>}
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}