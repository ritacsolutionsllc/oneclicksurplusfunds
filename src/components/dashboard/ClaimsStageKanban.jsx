import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/plan';
import { legacyStatusToStage } from '@/lib/claimStageLabels';
import { toast } from 'sonner';
import { trackEvent, EVENTS } from '@/lib/analytics';

// Stage columns shown on the dashboard kanban. Dragging into a column
// updates the claim's claim_stage to the column's stage value.
const COLUMNS = [
  { id: 'intake', title: 'Intake', stages: ['intake'] },
  { id: 'researching', title: 'Research', stages: ['researching'] },
  { id: 'outreach', title: 'Outreach', stages: ['outreach'] },
  { id: 'packet_prep', title: 'Signing', stages: ['packet_prep'] },
  { id: 'submitted', title: 'Submitted', stages: ['submitted', 'awaiting_response', 'approved'] },
  { id: 'paid', title: 'Paid', stages: ['paid'] },
];

export default function ClaimsStageKanban({ claims }) {
  const qc = useQueryClient();
  const [localClaims, setLocalClaims] = useState(claims);
  useEffect(() => { setLocalClaims(claims); }, [claims]);

  const updateStage = useMutation({
    mutationFn: ({ id, stage }) => base44.entities.Claim.update(id, { claim_stage: stage }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claims'] }),
    onError: () => {
      toast.error('Could not update claim stage');
      setLocalClaims(claims);
    },
  });

  const grouped = useMemo(() => {
    const g = Object.fromEntries(COLUMNS.map((c) => [c.id, []]));
    for (const c of localClaims) {
      const stage = c.claim_stage || legacyStatusToStage(c.status);
      const col = COLUMNS.find((col) => col.stages.includes(stage));
      if (col) g[col.id].push(c);
    }
    return g;
  }, [localClaims]);

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    const newStage = destination.droppableId;
    setLocalClaims((prev) => prev.map((c) => (c.id === draggableId ? { ...c, claim_stage: newStage } : c)));
    updateStage.mutate({ id: draggableId, stage: newStage });
    trackEvent(EVENTS.CLAIM_STATUS_CHANGED, {
      claim_id: draggableId,
      from_status: source.droppableId,
      to_status: newStage,
      via: 'dashboard_kanban_drag',
    });
    toast.success(`Moved to ${COLUMNS.find((c) => c.id === newStage)?.title}`);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1">
        {COLUMNS.map((col) => (
          <KanbanColumn key={col.id} column={col} claims={grouped[col.id]} />
        ))}
      </div>
    </DragDropContext>
  );
}

function KanbanColumn({ column, claims }) {
  const total = claims.reduce((sum, c) => sum + (c.amount || 0), 0);
  return (
    <div className="bg-muted/30 rounded-xl border border-border flex flex-col min-h-[280px] w-64 flex-shrink-0">
      <div className="px-4 py-3 border-b border-border">
        <div className="font-display text-base">{column.title}</div>
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground mt-0.5">
          {claims.length} {claims.length === 1 ? 'claim' : 'claims'}
          {total > 0 && ` · ${formatCurrency(total)}`}
        </div>
      </div>
      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 p-3 space-y-2 transition-colors ${snapshot.isDraggingOver ? 'bg-primary/5' : ''}`}
          >
            {claims.map((c, idx) => (
              <Draggable key={c.id} draggableId={c.id} index={idx}>
                {(prov, snap) => (
                  <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    {...prov.dragHandleProps}
                    className={`bg-card rounded-lg border border-border p-3 shadow-sm hover:shadow-md transition-shadow ${snap.isDragging ? 'shadow-lg rotate-1' : ''}`}
                  >
                    <Link to={`/workspace/${c.id}`} className="block">
                      <div className="font-medium text-sm leading-tight truncate">{c.owner_name || '—'}</div>
                      <div className="text-xs text-muted-foreground mt-1 truncate">
                        {[c.county_name, c.state].filter(Boolean).join(', ') || '—'}
                      </div>
                      <div className="font-medium text-sm mt-2">{c.amount ? formatCurrency(c.amount) : '—'}</div>
                    </Link>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
            {claims.length === 0 && !snapshot.isDraggingOver && (
              <div className="text-xs text-muted-foreground/60 italic text-center py-6">Drop claims here</div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}