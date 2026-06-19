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
import { Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const DEFICIENCY_TYPES = [
  { value: 'info_requested', label: 'Info Requested' },
  { value: 'corrected_form', label: 'Corrected Form' },
  { value: 'supporting_docs', label: 'Supporting Docs' },
  { value: 'identity_issue', label: 'Identity Issue' },
  { value: 'probate_issue', label: 'Probate Issue' },
  { value: 'lien_issue', label: 'Lien Issue' },
  { value: 'assignment_issue', label: 'Assignment Issue' },
  { value: 'notary_issue', label: 'Notary / Signature Issue' },
  { value: 'mailing_issue', label: 'Mailing Issue' },
  { value: 'other', label: 'Other' },
];

const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'escalated', label: 'Escalated' },
];

const BLANK = {
  deficiency_type: 'info_requested',
  county_message: '',
  received_date: new Date().toISOString().slice(0, 10),
  cure_deadline: '',
  assigned_to: '',
  resolution_notes: '',
  resolved: false,
  status: 'open',
};

const TYPE_COLORS = {
  identity_issue: 'text-critical bg-critical-soft',
  probate_issue: 'text-warning bg-warning-soft',
  notary_issue: 'text-warning bg-warning-soft',
  info_requested: 'text-info bg-info-soft',
  resolved: 'text-success bg-success-soft',
};

export default function DeficiencyPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...BLANK, assigned_to: user?.email || '' });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const { data: deficiencies = [], isLoading } = useQuery({
    queryKey: ['deficiencies', claim.id],
    queryFn: () => base44.entities.ClaimDeficiency.filter({ claim_id: claim.id }, '-created_date'),
    enabled: !!claim.id,
  });

  const openCount = deficiencies.filter(d => !d.resolved && d.status !== 'resolved').length;

  const addMutation = useMutation({
    mutationFn: () => base44.entities.ClaimDeficiency.create({ ...form, claim_id: claim.id }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['deficiencies', claim.id] });
      logActivity({
        claim_id: claim.id,
        activity_type: 'system',
        summary: `Deficiency added: ${DEFICIENCY_TYPES.find(t => t.value === form.deficiency_type)?.label}`,
        meta: { deficiency_id: created?.id, type: form.deficiency_type },
        actor_email: user?.email,
      });
      toast.success('Deficiency recorded');
      setShowForm(false);
      setForm({ ...BLANK, assigned_to: user?.email || '' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ClaimDeficiency.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deficiencies', claim.id] });
      toast.success('Updated');
    },
  });

  const markResolved = (d) => {
    updateMutation.mutate({
      id: d.id,
      data: { resolved: true, status: 'resolved', resolved_date: new Date().toISOString().slice(0, 10) },
    });
    logActivity({
      claim_id: claim.id,
      activity_type: 'system',
      summary: `Deficiency resolved: ${DEFICIENCY_TYPES.find(t => t.value === d.deficiency_type)?.label}`,
      actor_email: user?.email,
    });
  };

  if (isLoading) return <div className="py-6 text-muted-foreground text-sm">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="font-display text-xl">Deficiencies</h3>
          {openCount > 0 && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-critical-soft text-critical border border-critical-soft font-semibold">
              {openCount} open
            </span>
          )}
        </div>
        <Button size="sm" onClick={() => setShowForm(s => !s)}>
          <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Deficiency
        </Button>
      </div>

      {showForm && (
        <Card className="p-5 space-y-4 border-warning-soft">
          <div className="flex items-center gap-2 text-warning text-sm font-semibold">
            <AlertTriangle className="w-4 h-4" /> Record County Deficiency
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Deficiency Type</Label>
              <div className="mt-1.5"><MobileSelect value={form.deficiency_type} onValueChange={v => set('deficiency_type', v)} label="Type" options={DEFICIENCY_TYPES} /></div>
            </div>
            <div>
              <Label>Status</Label>
              <div className="mt-1.5"><MobileSelect value={form.status} onValueChange={v => set('status', v)} label="Status" options={STATUSES} /></div>
            </div>
            <div>
              <Label>Received Date</Label>
              <Input type="date" className="mt-1.5" value={form.received_date} onChange={e => set('received_date', e.target.value)} />
            </div>
            <div>
              <Label>Cure Deadline</Label>
              <Input type="date" className="mt-1.5" value={form.cure_deadline} onChange={e => set('cure_deadline', e.target.value)} />
            </div>
            <div>
              <Label>Assigned To</Label>
              <Input className="mt-1.5" value={form.assigned_to} onChange={e => set('assigned_to', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label>County Message / Summary</Label>
              <Textarea className="mt-1.5" rows={3} value={form.county_message} onChange={e => set('county_message', e.target.value)} placeholder="Paste county letter text or summarize the request…" />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={() => addMutation.mutate()} disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Saving…' : 'Record Deficiency'}
            </Button>
          </div>
        </Card>
      )}

      {deficiencies.length === 0 && !showForm && (
        <div className="text-center py-8 text-muted-foreground text-sm italic">No deficiencies recorded.</div>
      )}

      <div className="space-y-3">
        {deficiencies.map(d => (
          <Card key={d.id} className={`p-4 border ${d.resolved ? 'border-border opacity-60' : 'border-warning-soft'}`}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${d.resolved ? 'text-muted-foreground' : 'text-warning'}`} />
                  <span className="font-semibold text-sm">
                    {DEFICIENCY_TYPES.find(t => t.value === d.deficiency_type)?.label || d.deficiency_type}
                  </span>
                  <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded ${d.resolved ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning'}`}>
                    {d.status}
                  </span>
                  {d.received_date && <span className="text-xs text-muted-foreground">Received {format(new Date(d.received_date), 'MMM d, yyyy')}</span>}
                  {d.cure_deadline && !d.resolved && (
                    <span className="text-xs text-critical font-semibold">Cure by {format(new Date(d.cure_deadline), 'MMM d, yyyy')}</span>
                  )}
                </div>
                {d.county_message && (
                  <div className="text-xs text-foreground/80 mt-2 bg-muted/30 rounded p-2 whitespace-pre-line">{d.county_message}</div>
                )}
                {d.resolution_notes && d.resolved && (
                  <div className="text-xs text-muted-foreground mt-2">Resolution: {d.resolution_notes}</div>
                )}
                {d.assigned_to && <div className="text-xs text-muted-foreground mt-1">Assigned: {d.assigned_to}</div>}
              </div>
              {!d.resolved && (
                <Button size="sm" variant="outline" onClick={() => markResolved(d)} disabled={updateMutation.isPending}>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Resolve
                </Button>
              )}
            </div>
            {!d.resolved && (
              <div className="mt-3">
                <Label className="text-xs">Resolution Notes</Label>
                <Textarea
                  className="mt-1 text-xs"
                  rows={2}
                  defaultValue={d.resolution_notes || ''}
                  onBlur={e => e.target.value !== (d.resolution_notes || '') && updateMutation.mutate({ id: d.id, data: { resolution_notes: e.target.value } })}
                  placeholder="Notes on how this was resolved…"
                />
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}