import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { CheckCircle2, ListChecks } from 'lucide-react';

export default function ClaimTasksProgress({ claimId }) {
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', claimId],
    queryFn: () => base44.entities.Task.filter({ claim_id: claimId }, 'due_date', 100),
    enabled: !!claimId,
  });

  if (!tasks.length) return null;

  const completed = tasks.filter((t) => !!t.completed_at).length;
  const total = tasks.length;
  const remaining = total - completed;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <ListChecks className="w-3.5 h-3.5 text-primary" /> Task progress
        </div>
        <div className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{completed}</span> of {total} complete · {remaining} remaining
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
        <div className="font-display text-xl leading-none w-12 text-right">{percent}%</div>
      </div>
      {percent === 100 && (
        <div className="mt-2 text-xs text-success inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> All tasks complete — ready for the next stage.
        </div>
      )}
    </Card>
  );
}