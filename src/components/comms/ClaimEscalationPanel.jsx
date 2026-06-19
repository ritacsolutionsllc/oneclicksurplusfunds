import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import MobileSelect from '@/components/common/MobileSelect';
import { EscalationLevelBadge } from './CommsBadge';
import { AlertTriangle, Plus, CheckCircle2, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const TRIGGER_OPTIONS = [
  { value: 'no_claimant_response', label: 'No Claimant Response' },
  { value: 'no_county_acknowledgment', label: 'No County Acknowledgment' },
  { value: 'deficiency_unresolved', label: 'Deficiency Unresolved' },
  { value: 'deadline_approaching', label: 'Deadline Approaching' },
  { value: 'deadline_overdue', label: 'Deadline Overdue' },
  { value: 'no_payment_after_approval', label: 'No Payment After Approval' },
  { value: 'reconciliation_mismatch', label: 'Reconciliation Mismatch' },
  { value: 'county_contact_invalid', label: 'County Contact Invalid' },
  { value: 'repeated_submission_failure', label: 'Repeated Submission Failure' },
  { value: 'stale_no_activity', label: 'Stale — No Activity' },
  { value: 'other', label: 'Other' },
];

const LEVEL_OPTIONS = [
  { value: 'info', label: 'Info' },
  { value: 'warning', label: 'Warning' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'manager_review', label: 'Manager Review' },
];

export default function ClaimEscalationPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    trigger_type: 'other',
    level: 'warning',
    title: '',
    description: '',
  });

  const { data: escalations = [], isLoading } = useQuery({
    queryKey: ['claim_escalations', claim.id],
    queryFn: () => base44.entities.ClaimEscalation.filter({ claim_id: claim.id }, '-created_date', 20),
    enabled: !!claim.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.ClaimEscalation.create({
      ...data,
      claim_id: claim.id,
      county_name: claim.county_name,
      assigned_to: user?.email,
      status: 'open',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_escalations', claim.id] });
      setForm({ trigger_type: 'other', level: 'warning', title: '', description: '' });
      setShowForm(false);
      toast.success('Escalation logged');
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, note }) => base44.entities.ClaimEscalation.update(id, {
      status: 'resolved',
      resolved_at: new Date().toISOString(),
      resolved_by: user?.email,
      resolution_note: note,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_escalations', claim.id] });
      toast.success('Escalation resolved');
    },
  });

  const open = escalations.filter(e => e.status === 'open');
  const resolved = escalations.filter(e => e.status === 'resolved');
  const urgentOpen = open.filter(e => e.level === 'urgent' || e.level === 'manager_review');

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-critical" />
          Escalations
          {urgentOpen.length > 0 && (
            <span className="text-xs bg-critical-soft text-critical px-2 py-0.5 rounded-full flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {urgentOpen.length} urgent
            </span>
          )}
        </h3>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add
        </Button>
      </div>

      {open.length === 0 && !showForm && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-success-soft border border-success-soft text-success text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          No open escalations.
        </div>
      )}

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Trigger Type</Label>
              <div className="mt-1">
                <MobileSelect value={form.trigger_type} onValueChange={v => setForm(f => ({ ...f, trigger_type: v }))} label="Trigger" options={TRIGGER_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Level</Label>
              <div className="mt-1">
                <MobileSelect value={form.level} onValueChange={v => setForm(f => ({ ...f, level: v }))} label="Level" options={LEVEL_OPTIONS} />
              </div>
            </div>
          </div>
          <div>
            <Label className="text-xs">Title</Label>
            <Input className="mt-1" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Short summary of the issue…" />
          </div>
          <div>
            <Label className="text-xs">Description</Label>
            <Textarea className="mt-1" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What happened and what action is needed…" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.title.trim()}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {open.map(e => (
          <EscalationCard key={e.id} escalation={e} onResolve={(note) => resolveMutation.mutate({ id: e.id, note })} />
        ))}
        {resolved.length > 0 && (
          <div className="text-xs text-muted-foreground pl-1 pt-1">
            {resolved.length} resolved escalation{resolved.length > 1 ? 's' : ''} hidden
          </div>
        )}
      </div>
    </Card>
  );
}

function EscalationCard({ escalation: e, onResolve }) {
  const [resolveNote, setResolveNote] = useState('');
  const [showResolveForm, setShowResolveForm] = useState(false);
  const triggerLabel = {
    no_claimant_response: 'No Claimant Response',
    no_county_acknowledgment: 'No County Acknowledgment',
    deficiency_unresolved: 'Deficiency Unresolved',
    deadline_approaching: 'Deadline Approaching',
    deadline_overdue: 'Deadline Overdue',
    no_payment_after_approval: 'No Payment After Approval',
    reconciliation_mismatch: 'Reconciliation Mismatch',
    county_contact_invalid: 'County Contact Invalid',
    repeated_submission_failure: 'Repeated Submission Failure',
    stale_no_activity: 'Stale — No Activity',
    other: 'Other',
  }[e.trigger_type] || e.trigger_type;

  return (
    <div className={`border rounded-lg p-4 ${
      e.level === 'urgent' || e.level === 'manager_review' ? 'border-critical-soft bg-critical-soft/10' :
      e.level === 'warning' ? 'border-warning-soft bg-warning-soft/10' : 'border-border'
    }`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <EscalationLevelBadge level={e.level} />
            <span className="text-sm font-semibold">{e.title || triggerLabel}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">{triggerLabel} · {format(new Date(e.created_date), 'MMM d, yyyy')}</div>
          {e.description && <div className="text-sm mt-2">{e.description}</div>}
        </div>
        <Button size="sm" variant="ghost" className="text-xs h-7 shrink-0" onClick={() => setShowResolveForm(v => !v)}>
          Resolve
        </Button>
      </div>
      {showResolveForm && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <Textarea rows={2} value={resolveNote} onChange={e => setResolveNote(e.target.value)} placeholder="Note what was done to resolve this…" className="text-sm" />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => onResolve(resolveNote)}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Resolved
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowResolveForm(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}