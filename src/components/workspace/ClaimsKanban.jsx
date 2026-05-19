import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/plan';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Calendar } from 'lucide-react';
import { trackEvent, EVENTS } from '@/lib/analytics';

export const KANBAN_COLUMNS = [
  { id: 'open', title: 'New' },
  { id: 'in_progress', title: 'Contacted' },
  { id: 'submitted', title: 'Signed' },
  { id: 'paid', title: 'Paid' },
];

const PRIORITY_COLORS = {
  high: 'bg-destructive/10 text-destructive',
  medium: 'bg-accent/30 text-accent-foreground',
  low: 'bg-muted text-muted-foreground',
};

export default function ClaimsKanban({ claims }) {
  const qc = useQueryClient();
  const [localClaims, setLocalClaims] = useState(claims);

  React.useEffect(() => { setLocalClaims(claims); }, [claims]);

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Claim.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claims'] }),
    onError: () => {
      toast.error('Could not update claim status');
      setLocalClaims(claims); // revert
    },
  });

  const grouped = useMemo(() => {
    const g = Object.fromEntries(KANBAN_COLUMNS.map((c) => [c.id, []]));
    for (const c of localClaims) {
      if (g[c.status]) g[c.status].push(c);
    }
    return g;
  }, [localClaims]);

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const newStatus = destination.droppableId;
    const prevStatus = source.droppableId;
    setLocalClaims((prev) => prev.map((c) => (c.id === draggableId ? { ...c, status: newStatus } : c)));
    updateStatus.mutate({ id: draggableId, status: newStatus });
    trackEvent(EVENTS.CLAIM_STATUS_CHANGED, {
      claim_id: draggableId,
      from_status: prevStatus,
      to_status: newStatus,
      via: 'kanban_drag',
    });
    toast.success(`Moved to ${KANBAN_COLUMNS.find((c) => c.id === newStatus)?.title}`);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KANBAN_COLUMNS.map((col) => (
          <KanbanColumn key={col.id} column={col} claims={grouped[col.id]} />
        ))}
      </div>
    </DragDropContext>
  );
}

function KanbanColumn({ column, claims }) {
  const total = claims.reduce((sum, c) => sum + (c.amount || 0), 0);
  return (
    <div className="bg-muted/30 rounded-xl border border-border flex flex-col min-h-[300px]">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div>
          <div className="font-display text-base">{column.title}</div>
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mt-0.5">
            {claims.length} {claims.length === 1 ? 'claim' : 'claims'}
            {total > 0 && ` · ${formatCurrency(total)}`}
          </div>
        </div>
      </div>
      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 p-3 space-y-2 transition-colors ${snapshot.isDraggingOver ? 'bg-accent/10' : ''}`}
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
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium text-sm leading-tight truncate flex-1">{c.owner_name || '—'}</div>
                        {c.priority && (
                          <span className={`text-[9px] tracking-widest uppercase px-1.5 py-0.5 rounded-full ${PRIORITY_COLORS[c.priority] || PRIORITY_COLORS.medium}`}>
                            {c.priority}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 truncate">
                        {[c.county_name, c.state].filter(Boolean).join(', ') || '—'}
                      </div>
                      <div className="flex items-center justify-between mt-2.5">
                        <div className="font-medium text-sm">{c.amount ? formatCurrency(c.amount) : '—'}</div>
                        {c.deadline_date && (
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(c.deadline_date), 'MMM d')}
                          </div>
                        )}
                      </div>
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