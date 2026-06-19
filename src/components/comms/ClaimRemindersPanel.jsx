import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { ReminderStatusBadge } from './CommsBadge';
import { Bell, Plus, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { format, isToday, isPast, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const TYPE_OPTIONS = [
  { value: 'claimant_intake', label: 'Claimant Intake' },
  { value: 'missing_docs', label: 'Missing Documents' },
  { value: 'signature', label: 'Signature' },
  { value: 'county_acknowledgment', label: 'County Acknowledgment' },
  { value: 'deficiency_cure', label: 'Deficiency Cure' },
  { value: 'status_check', label: 'Status Check' },
  { value: 'award_followup', label: 'Award Follow-up' },
  { value: 'payment_followup', label: 'Payment Follow-up' },
  { value: 'stale_review', label: 'Stale Claim Review' },
  { value: 'escalation_review', label: 'Escalation Review' },
  { value: 'reconciliation_review', label: 'Reconciliation Review' },
  { value: 'general', label: 'General' },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

function getReminderStatus(reminder) {
  if (reminder.status === 'completed' || reminder.status === 'cancelled') return reminder.status;
  if (!reminder.due_date) return reminder.status;
  const d = parseISO(reminder.due_date);
  if (isToday(d)) return 'due_today';
  if (isPast(d)) return 'overdue';
  return 'scheduled';
}

export default function ClaimRemindersPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    reminder_type: 'general',
    due_date: '',
    priority: 'medium',
    notes: '',
  });

  const { data: reminders = [], isLoading } = useQuery({
    queryKey: ['claim_reminders', claim.id],
    queryFn: () => base44.entities.ClaimReminder.filter({ claim_id: claim.id }, 'due_date', 50),
    enabled: !!claim.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.ClaimReminder.create({
      ...data,
      claim_id: claim.id,
      county_name: claim.county_name,
      county_slug: claim.county_slug,
      assigned_to: user?.email,
      status: 'scheduled',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_reminders', claim.id] });
      setForm({ reminder_type: 'general', due_date: '', priority: 'medium', notes: '' });
      setShowForm(false);
      toast.success('Reminder created');
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id) => base44.entities.ClaimReminder.update(id, {
      status: 'completed',
      completed_at: new Date().toISOString(),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claim_reminders', claim.id] }),
  });

  const active = reminders.filter(r => !['completed', 'cancelled'].includes(r.status));
  const done = reminders.filter(r => r.status === 'completed');
  const overdueCount = active.filter(r => getReminderStatus(r) === 'overdue').length;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg flex items-center gap-2">
          <Bell className="w-4 h-4 text-warning" />
          Reminders & Follow-ups
          {overdueCount > 0 && (
            <span className="text-xs bg-critical-soft text-critical px-2 py-0.5 rounded-full flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {overdueCount} overdue
            </span>
          )}
        </h3>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Reminder
        </Button>
      </div>

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Type</Label>
              <div className="mt-1">
                <MobileSelect value={form.reminder_type} onValueChange={v => setForm(f => ({ ...f, reminder_type: v }))} label="Type" options={TYPE_OPTIONS} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Due Date</Label>
              <Input type="date" className="mt-1" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Priority</Label>
              <div className="mt-1">
                <MobileSelect value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))} label="Priority" options={PRIORITY_OPTIONS} />
              </div>
            </div>
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea className="mt-1" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="What needs to happen by this date?" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.due_date}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-4 text-center text-muted-foreground text-sm">Loading…</div>
      ) : active.length === 0 && done.length === 0 ? (
        <div className="py-6 text-center text-muted-foreground text-sm italic">No reminders yet.</div>
      ) : (
        <div className="space-y-2">
          {active.map(r => {
            const status = getReminderStatus(r);
            const typeLabel = TYPE_OPTIONS.find(t => t.value === r.reminder_type)?.label || r.reminder_type;
            return (
              <div key={r.id} className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border ${
                status === 'overdue' ? 'border-critical-soft bg-critical-soft/10' :
                status === 'due_today' ? 'border-warning-soft bg-warning-soft/10' :
                'border-border bg-muted/5'
              }`}>
                <div className="flex items-center gap-3 min-w-0">
                  <Clock className={`w-4 h-4 shrink-0 ${
                    status === 'overdue' ? 'text-critical' :
                    status === 'due_today' ? 'text-warning' : 'text-muted-foreground'
                  }`} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{typeLabel}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.due_date ? format(parseISO(r.due_date), 'MMM d, yyyy') : 'No date'}
                      {r.notes && <span className="ml-2">— {r.notes.slice(0, 60)}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <ReminderStatusBadge status={status} />
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => completeMutation.mutate(r.id)}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
          {done.length > 0 && (
            <div className="text-xs text-muted-foreground pt-2 pl-1">
              {done.length} completed reminder{done.length > 1 ? 's' : ''} hidden
            </div>
          )}
        </div>
      )}
    </Card>
  );
}