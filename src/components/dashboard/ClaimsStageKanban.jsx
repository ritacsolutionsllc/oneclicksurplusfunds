import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/plan';
import { CLAIM_STAGES, columnMove, getClaimStageId } from '@/lib/claimStages';
import MoveClaimSelect from '@/components/workspace/MoveClaimSelect';
import { toast } from 'sonner';
import { trackEvent, EVENTS } from '@/lib/analytics';

// Same six columns and move rules as the workspace board.
export default function ClaimsStageKanban({ claims, agreements = [] }) {
  const qc = useQueryClient();
  const [localClaims, setLocalClaims] = useState(claims);
  useEffect(() => { setLocalClaims(claims); }, [claims]);

  const moveMutation = useMutation({
    mutationFn: ({ id, update }) => base44.entities.Claim.update(id, update),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claims'] }),
    onError: () => {
      toast.error('Could not update claim stage');
      setLocalClaims(claims);
    },
  });

  const grouped = useMemo(() => {
    const g = Object.fromEntries(CLAIM_STAGES.map((c) => [c.id, []]));
    for (const c of localClaims) g[getClaimStageId(c, agreements)].push(c);
    return g;
  }, [localClaims, agreements]);

  const moveClaim = (claimId, fromId, toId, method) => {
    if (fromId === toId) return;
    const column = CLAIM_STAGES.find((c) => c.id === toId);
    const update = columnMove(localClaims.find((c) => c.id === claimId), column);
    setLocalClaims((prev) => prev.map((c) => (c.id === claimId ? { ...c, ...update } : c)));
    moveMutation.mutate({ id: claimId, update });
    trackEvent(EVENTS.CLAIM_STATUS_CHANGED, {
      claim_id: claimId,
      from_status: fromId,
      to_status: toId,
      via: `dashboard_kanban_${method}`,
    });
    toast.success(`Moved to ${column.title}`);
  };

  const onDragEnd = ({ source, destination, draggableId }) => {
    if (destination) moveClaim(draggableId, source.droppableId, destination.droppableId, 'drag');
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1">
        {CLAIM_STAGES.map((col) => (
          <KanbanColumn key={col.id} column={col} claims={grouped[col.id]} onMove={moveClaim} />
        ))}
      </div>
    </DragDropContext>
  );
}

function KanbanColumn({ column, claims, onMove }) {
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
                    <MoveClaimSelect
                      claim={c}
                      columns={CLAIM_STAGES}
                      columnId={column.id}
                      onMove={(toId) => onMove(c.id, column.id, toId, 'menu')}
                    />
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