import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { History, Plus, User, Cpu, Globe } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const CATEGORY_OPTIONS = [
  { value: 'claim', label: 'Claim' }, { value: 'claimant', label: 'Claimant' },
  { value: 'document', label: 'Document' }, { value: 'packet', label: 'Packet' },
  { value: 'communication', label: 'Communication' }, { value: 'reminder', label: 'Reminder' },
  { value: 'submission', label: 'Submission' }, { value: 'deficiency', label: 'Deficiency' },
  { value: 'county_contact', label: 'County Contact' }, { value: 'payment', label: 'Payment' },
  { value: 'reconciliation', label: 'Reconciliation' }, { value: 'escalation', label: 'Escalation' },
  { value: 'override', label: 'Override' },
];

const ACTOR_ICONS = { user: User, automation: Cpu, system: Globe };
const CATEGORY_COLORS = {
  claim: 'bg-info-soft text-info', claimant: 'bg-new-soft text-status-new',
  document: 'bg-muted text-muted-foreground', packet: 'bg-muted text-muted-foreground',
  communication: 'bg-info-soft text-info', payment: 'bg-success-soft text-success',
  reconciliation: 'bg-warning-soft text-warning', escalation: 'bg-critical-soft text-critical',
  override: 'bg-critical-soft text-critical', submission: 'bg-new-soft text-status-new',
  deficiency: 'bg-warning-soft text-warning', reminder: 'bg-muted text-muted-foreground',
  county_contact: 'bg-muted text-muted-foreground',
};

export function logAuditEvent({ claim_id, claimant_id, audit_category, event_action, old_value, new_value, note, actor_email }) {
  return base44.entities.AuditEvent.create({
    claim_id,
    claimant_id,
    audit_category,
    event_action,
    old_value_json: old_value ? JSON.stringify(old_value) : null,
    new_value_json: new_value ? JSON.stringify(new_value) : null,
    note,
    actor_type: 'user',
    actor_user: actor_email,
  });
}

export default function ClaimAuditTrail({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ audit_category: 'claim', event_action: '', note: '' });

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['audit_events', claim.id],
    queryFn: () => base44.entities.AuditEvent.filter({ claim_id: claim.id }, '-created_date', 100),
    enabled: !!claim.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.AuditEvent.create({
      ...data,
      claim_id: claim.id,
      actor_type: 'user',
      actor_user: user?.email,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['audit_events', claim.id] });
      setForm({ audit_category: 'claim', event_action: '', note: '' });
      setShowForm(false);
      toast.success('Audit event logged');
    },
  });

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          Audit Trail
          <span className="text-sm font-sans text-muted-foreground">({events.length})</span>
        </h3>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Log Event
        </Button>
      </div>

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Category</Label>
              <div className="mt-1">
                <MobileSelect value={form.audit_category} onValueChange={v => setForm(f => ({ ...f, audit_category: v }))} label="Category" options={CATEGORY_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Action</Label>
              <input
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={form.event_action}
                onChange={e => setForm(f => ({ ...f, event_action: e.target.value }))}
                placeholder="e.g. status changed to submitted"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Note</Label>
            <Textarea className="mt-1" rows={2} value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="Optional context…" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.event_action.trim()}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-6 text-center text-muted-foreground text-sm">Loading…</div>
      ) : events.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground text-sm italic">No audit events yet.</div>
      ) : (
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-1">
            {events.map((e, i) => {
              const ActorIcon = ACTOR_ICONS[e.actor_type] || User;
              const catColor = CATEGORY_COLORS[e.audit_category] || 'bg-muted text-muted-foreground';
              return (
                <div key={e.id} className="flex gap-4 pl-10 relative py-2">
                  <div className="absolute left-2.5 top-3.5 w-3 h-3 rounded-full bg-border border-2 border-background" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-semibold ${catColor}`}>
                        {e.audit_category}
                      </span>
                      <span className="text-sm font-medium">{e.event_action}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                      <ActorIcon className="w-3 h-3" />
                      <span>{e.actor_user || e.actor_type}</span>
                      <span>·</span>
                      <span>{e.created_date ? format(new Date(e.created_date), 'MMM d, yyyy h:mm a') : ''}</span>
                    </div>
                    {e.note && <div className="text-xs text-muted-foreground mt-1 italic">{e.note}</div>}
                    {(e.old_value_json || e.new_value_json) && (
                      <div className="flex gap-3 mt-1 text-xs">
                        {e.old_value_json && <span className="text-critical line-through opacity-70">{e.old_value_json.slice(0, 60)}</span>}
                        {e.new_value_json && <span className="text-success">{e.new_value_json.slice(0, 60)}</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}