import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import MobileSelect from '@/components/common/MobileSelect';
import { EscalationLevelBadge } from './CommsBadge';
import { ShieldAlert, Plus, Edit2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { ESCALATION_RULE_SEEDS } from '@/lib/commsEnums';

const TRIGGER_OPTIONS = [
  { value: 'no_claimant_response', label: 'No Claimant Response' },
  { value: 'no_county_ack', label: 'No County Acknowledgment' },
  { value: 'deficiency_due_soon', label: 'Deficiency Deadline Near' },
  { value: 'payment_missing_after_approval', label: 'Payment Missing After Approval' },
  { value: 'stale_claim_no_activity', label: 'Claim Stale — No Activity' },
  { value: 'docs_incomplete_threshold', label: 'Docs Incomplete Past Threshold' },
  { value: 'submission_unacknowledged', label: 'Submission Unacknowledged' },
  { value: 'other', label: 'Other' },
];

const LEVEL_OPTIONS = [
  { value: 'info', label: 'Info' },
  { value: 'warning', label: 'Warning' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'manager_review', label: 'Manager Review' },
];

const BLANK = {
  name: '', trigger_key: 'no_claimant_response', threshold_days: 5,
  escalation_level: 'warning', create_reminder: true, create_draft_message: false,
  notify_owner: true, notify_admin: false, active: true, notes: '',
};

export default function EscalationRulesManager() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [seeding, setSeeding] = useState(false);

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['escalation_rules'],
    queryFn: () => base44.entities.EscalationRule.list('-created_date', 50),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editingId
      ? base44.entities.EscalationRule.update(editingId, data)
      : base44.entities.EscalationRule.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['escalation_rules'] });
      setForm(BLANK); setEditingId(null); setShowForm(false);
      toast.success(editingId ? 'Rule updated' : 'Rule created');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }) => base44.entities.EscalationRule.update(id, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['escalation_rules'] }),
  });

  const seedRules = async () => {
    setSeeding(true);
    try {
      for (const seed of ESCALATION_RULE_SEEDS) {
        await base44.entities.EscalationRule.create(seed);
      }
      qc.invalidateQueries({ queryKey: ['escalation_rules'] });
      toast.success(`${ESCALATION_RULE_SEEDS.length} escalation rules loaded`);
    } catch {
      toast.error('Could not seed rules');
    } finally {
      setSeeding(false);
    }
  };

  const startEdit = (r) => {
    setForm({ name: r.name, trigger_key: r.trigger_key, threshold_days: r.threshold_days,
      escalation_level: r.escalation_level, create_reminder: r.create_reminder,
      create_draft_message: r.create_draft_message, notify_owner: r.notify_owner,
      notify_admin: r.notify_admin, active: r.active, notes: r.notes || '' });
    setEditingId(r.id); setShowForm(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-display text-lg flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-critical" /> Escalation Rules
        </h3>
        <div className="flex gap-2">
          {rules.length === 0 && (
            <Button variant="outline" size="sm" onClick={seedRules} disabled={seeding}>
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> {seeding ? 'Loading…' : 'Load Starter Rules'}
            </Button>
          )}
          <Button size="sm" onClick={() => { setEditingId(null); setForm(BLANK); setShowForm(v => !v); }}>
            <Plus className="w-3.5 h-3.5 mr-1" /> New Rule
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-5 space-y-3 border-primary/20">
          <h4 className="text-sm font-semibold">{editingId ? 'Edit Rule' : 'New Rule'}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <Label className="text-xs">Rule Name</Label>
              <Input className="mt-1" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="No Claimant Response" />
            </div>
            <div>
              <Label className="text-xs">Trigger</Label>
              <div className="mt-1">
                <MobileSelect value={form.trigger_key} onValueChange={v => setForm(f => ({ ...f, trigger_key: v }))} label="Trigger" options={TRIGGER_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Threshold (days)</Label>
              <Input type="number" className="mt-1" value={form.threshold_days} onChange={e => setForm(f => ({ ...f, threshold_days: parseInt(e.target.value) || 0 }))} />
            </div>
            <div>
              <Label className="text-xs">Escalation Level</Label>
              <div className="mt-1">
                <MobileSelect value={form.escalation_level} onValueChange={v => setForm(f => ({ ...f, escalation_level: v }))} label="Level" options={LEVEL_OPTIONS} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ['create_reminder', 'Create Reminder'],
              ['create_draft_message', 'Create Draft Message'],
              ['notify_owner', 'Notify Owner'],
              ['notify_admin', 'Notify Admin'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                <Switch checked={form[key]} onCheckedChange={v => setForm(f => ({ ...f, [key]: v }))} />
                {label}
              </label>
            ))}
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending || !form.name}>
              {editingId ? 'Update' : 'Create'} Rule
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</Button>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>
      ) : rules.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground text-sm italic">No escalation rules defined. Load starters to begin.</div>
      ) : (
        <div className="space-y-2">
          {rules.map(r => (
            <Card key={r.id} className={`p-4 ${!r.active ? 'opacity-50' : ''}`}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <Switch checked={r.active} onCheckedChange={v => toggleMutation.mutate({ id: r.id, active: v })} />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{r.name}</span>
                      <EscalationLevelBadge level={r.escalation_level} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Trigger: <span className="capitalize">{r.trigger_key?.replace(/_/g, ' ')}</span>
                      {' · '}{r.threshold_days}d threshold
                      {r.create_reminder && ' · Creates reminder'}
                      {r.create_draft_message && ' · Creates draft message'}
                      {r.notify_admin && ' · Notifies admin'}
                    </div>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => startEdit(r)}>
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}