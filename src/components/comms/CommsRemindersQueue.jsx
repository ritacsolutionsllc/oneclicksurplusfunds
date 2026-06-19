import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import MobileSelect from '@/components/common/MobileSelect';
import { ReminderStatusBadge } from './CommsBadge';
import { Bell, CheckCircle2, Clock, Filter } from 'lucide-react';
import { format, isToday, isPast, parseISO } from 'date-fns';
import { toast } from 'sonner';

const TYPE_LABELS = {
  claimant_intake: 'Claimant Intake', missing_docs: 'Missing Docs', signature: 'Signature',
  county_acknowledgment: 'County Acknowledgment', deficiency_cure: 'Deficiency Cure',
  status_check: 'Status Check', award_followup: 'Award Follow-up',
  payment_followup: 'Payment Follow-up', stale_review: 'Stale Review',
  escalation_review: 'Escalation Review', reconciliation_review: 'Reconciliation Review', general: 'General',
};

function getReminderStatus(r) {
  if (r.status === 'completed' || r.status === 'cancelled') return r.status;
  if (!r.due_date) return 'scheduled';
  const d = parseISO(r.due_date);
  if (isToday(d)) return 'due_today';
  if (isPast(d)) return 'overdue';
  return 'scheduled';
}

export default function CommsRemindersQueue() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('active');

  const { data: reminders = [], isLoading } = useQuery({
    queryKey: ['all_reminders_queue'],
    queryFn: () => base44.entities.ClaimReminder.list('due_date', 200),
  });

  const completeMutation = useMutation({
    mutationFn: (id) => base44.entities.ClaimReminder.update(id, {
      status: 'completed',
      completed_at: new Date().toISOString(),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['all_reminders_queue'] });
      qc.invalidateQueries({ queryKey: ['all_reminders'] });
      toast.success('Reminder completed');
    },
  });

  const filtered = reminders.filter(r => {
    const s = getReminderStatus(r);
    if (statusFilter === 'active') return !['completed', 'cancelled'].includes(s);
    if (statusFilter === 'overdue') return s === 'overdue';
    if (statusFilter === 'due_today') return s === 'due_today';
    if (statusFilter === 'completed') return s === 'completed';
    return true;
  });

  const overdueCount = reminders.filter(r => getReminderStatus(r) === 'overdue').length;
  const dueTodayCount = reminders.filter(r => getReminderStatus(r) === 'due_today').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <MobileSelect
          value={statusFilter}
          onValueChange={setStatusFilter}
          label="Filter"
          triggerClassName="w-40"
          options={[
            { value: 'active', label: 'Active' },
            { value: 'overdue', label: `Overdue (${overdueCount})` },
            { value: 'due_today', label: `Due Today (${dueTodayCount})` },
            { value: 'completed', label: 'Completed' },
            { value: 'all', label: 'All' },
          ]}
        />
        <span className="text-sm text-muted-foreground">{filtered.length} reminders</span>
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground text-sm italic">No reminders in this view.</div>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border">
            {filtered.map(r => {
              const status = getReminderStatus(r);
              return (
                <div key={r.id} className={`flex items-center justify-between gap-3 px-5 py-3 ${
                  status === 'overdue' ? 'bg-critical-soft/10' :
                  status === 'due_today' ? 'bg-warning-soft/10' : ''
                }`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <Clock className={`w-4 h-4 shrink-0 ${
                      status === 'overdue' ? 'text-critical' :
                      status === 'due_today' ? 'text-warning' : 'text-muted-foreground'
                    }`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link to={`/workspace/${r.claim_id}`} className="text-sm font-medium hover:underline">
                          {TYPE_LABELS[r.reminder_type] || r.reminder_type}
                        </Link>
                        <ReminderStatusBadge status={status} />
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {r.county_name && <span>{r.county_name} · </span>}
                        {r.due_date ? format(parseISO(r.due_date), 'MMM d, yyyy') : 'No date'}
                        {r.notes && <span> — {r.notes.slice(0, 50)}</span>}
                      </div>
                    </div>
                  </div>
                  {status !== 'completed' && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 shrink-0" onClick={() => completeMutation.mutate(r.id)}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}