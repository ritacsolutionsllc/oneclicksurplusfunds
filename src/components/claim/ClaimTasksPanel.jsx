import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import MobileSelect from '@/components/common/MobileSelect';
import { Plus, ListChecks, Trash2 } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import { toast } from 'sonner';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const TASK_TYPES = [
  { value: 'research', label: 'Research' },
  { value: 'contact', label: 'Contact' },
  { value: 'document', label: 'Document' },
  { value: 'filing', label: 'Filing' },
  { value: 'followup', label: 'Follow-up' },
  { value: 'other', label: 'Other' },
];

export default function ClaimTasksPanel({ claim }) {
  const claimId = claim?.id;
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [form, setForm] = useState({ title: '', type: 'other', due_date: '' });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', claimId],
    queryFn: () => base44.entities.Task.filter({ claim_id: claimId }, '-created_date'),
    enabled: !!claimId,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['tasks', claimId] });
    qc.invalidateQueries({ queryKey: ['activities', claimId] });
  };

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Task.create({ ...data, claim_id: claimId }),
    onSuccess: (created) => {
      invalidate();
      logActivity({
        claim_id: claimId,
        activity_type: 'task_created',
        summary: `Task created: ${created?.title || form.title}`,
        meta: { task_id: created?.id, type: form.type, due_date: form.due_date || null },
        actor_email: user?.email,
        actor_name: user?.full_name,
      });
      setForm({ title: '', type: 'other', due_date: '' });
      toast.success('Task added');
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ task, done }) => base44.entities.Task.update(task.id, {
      completed_at: done ? new Date().toISOString() : null,
    }),
    onMutate: async ({ task, done }) => {
      await qc.cancelQueries({ queryKey: ['tasks', claimId] });
      const previous = qc.getQueryData(['tasks', claimId]);
      qc.setQueryData(['tasks', claimId], (old = []) =>
        old.map((t) => (t.id === task.id ? { ...t, completed_at: done ? new Date().toISOString() : null } : t))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(['tasks', claimId], ctx.previous);
      toast.error('Could not update task');
    },
    onSuccess: (_res, vars) => {
      if (vars.done) {
        logActivity({
          claim_id: claimId,
          activity_type: 'task_completed',
          summary: `Task completed: ${vars.task.title}`,
          meta: { task_id: vars.task.id },
          actor_email: user?.email,
          actor_name: user?.full_name,
        });
      }
    },
    onSettled: () => invalidate(),
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId) => base44.entities.Task.delete(taskId),
    onSuccess: () => {
      invalidate();
      toast.success('Task deleted');
    },
  });

  const submit = () => {
    if (!form.title.trim()) {
      toast.error('Add a task title first');
      return;
    }
    createMutation.mutate({
      title: form.title.trim(),
      type: form.type,
      due_date: form.due_date || null,
    });
  };

  const open = tasks.filter((t) => !t.completed_at);
  const done = tasks.filter((t) => t.completed_at);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-display text-xl flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-muted-foreground" />
          Tasks
          <span className="text-sm text-muted-foreground font-sans font-normal">
            ({open.length} open{done.length ? ` · ${done.length} done` : ''})
          </span>
        </h3>
      </div>

      {/* Quick create */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-[1fr,140px,160px,auto] gap-2 items-end">
        <div>
          <Input
            placeholder="Add a task… (e.g. Mail packet to county)"
            aria-label="New task"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          />
        </div>
        <MobileSelect
          value={form.type}
          onValueChange={(v) => setForm({ ...form, type: v })}
          label="Task type"
          options={TASK_TYPES}
        />
        <Input
          type="date"
          aria-label="Task due date"
          value={form.due_date}
          onChange={(e) => setForm({ ...form, due_date: e.target.value })}
        />
        <Button onClick={submit} disabled={createMutation.isPending}>
          <Plus className="w-4 h-4 mr-1.5" /> Add
        </Button>
      </div>

      {/* List */}
      <div className="mt-5 space-y-1">
        {isLoading && <div className="text-sm text-muted-foreground">Loading tasks…</div>}
        {!isLoading && tasks.length === 0 && (
          <div className="text-sm text-muted-foreground italic py-4">No tasks yet. Add one above to start tracking.</div>
        )}

        {open.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            onToggle={(done) => completeMutation.mutate({ task: t, done })}
            onDelete={() => deleteMutation.mutate(t.id)}
          />
        ))}

        {done.length > 0 && (
          <div className="pt-3 mt-3 border-t border-border">
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-2">Completed</div>
            {done.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                onToggle={(done) => completeMutation.mutate({ task: t, done })}
                onDelete={() => deleteMutation.mutate(t.id)}
              />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

function TaskRow({ task, onToggle, onDelete }) {
  const completed = !!task.completed_at;
  const due = task.due_date ? new Date(task.due_date) : null;
  let dueClass = 'text-muted-foreground';
  if (due && !completed) {
    if (isPast(due) && !isToday(due)) dueClass = 'text-critical';
    else if (isToday(due)) dueClass = 'text-warning';
  }

  return (
    <div className="flex items-start gap-3 py-2 group">
      <Checkbox
        checked={completed}
        onCheckedChange={(v) => onToggle(!!v)}
        className="mt-1"
      />
      <div className="flex-1 min-w-0">
        <div className={`text-sm ${completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
          {task.title}
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {task.type && task.type !== 'other' && (
            <span className="text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              {task.type}
            </span>
          )}
          {due && (
            <span className={`text-xs ${dueClass}`}>
              Due {format(due, 'MMM d, yyyy')}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-critical p-1"
        aria-label="Delete task"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}