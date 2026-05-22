import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/plan';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Calendar, AlertTriangle, Flame, CheckCircle2 } from 'lucide-react';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { CLAIM_STAGES, STAGE_TONES, groupClaimsByStage } from '@/lib/claimStages';

const URGENCY_STYLES = {
  overdue:  { ring: 'ring-1 ring-[hsl(var(--status-critical)/0.5)]', text: 'text-critical', icon: Flame,        label: (d) => `${Math.abs(d)}d overdue` },
  critical: { ring: 'ring-1 ring-[hsl(var(--status-critical)/0.4)]', text: 'text-critical', icon: AlertTriangle, label: (d) => `${d}d left` },
  warning:  { ring: '',                                              text: 'text-warning',  icon: AlertTriangle, label: (d) => `${d}d left` },
  none:     { ring: '',                                              text: 'text-muted-foreground', icon: Calendar, label: (d) => (d !== null ? `${d}d` : '') },
};

export default function ClaimStatusBoard({ claims, agreements = [] }) {
  const qc = useQueryClient();
  const [localClaims, setLocalClaims] = useState(claims);

  React.useEffect(() => { setLocalClaims(claims); }, [claims]);

  const updateStatus = useMutation({
    mutationFn: ({ id, status, extras = {} }) =>
      base44.entities.Claim.update(id, { status, ...extras }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claims'] }),
    onError: () => {
      toast.error('Could not update claim');
      setLocalClaims(claims);
    },
  });

  const grouped = useMemo(() => groupClaimsByStage(localClaims, agreements), [localClaims, agreements]);

  const stageTotals = useMemo(() => {
    const totals = {};
    for (const stage of CLAIM_STAGES) {
      const items = grouped[stage.id] || [];
      totals[stage.id] = {
        count: items.length,
        amount: items.reduce((s, i) => s + (i.claim.amount || 0), 0),
      };
    }
    return totals;
  }, [grouped]);

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    const destStage = CLAIM_STAGES.find((s) => s.id === destination.droppableId);
    if (!destStage) return;
    const newStatus = destStage.targetStatus;
    const prevStatus = CLAIM_STAGES.find((s) => s.id === source.droppableId)?.targetStatus;

    const extras = {};
    if (destStage.id === 'filed' && !localClaims.find((c) => c.id === draggableId)?.filed_date) {
      extras.filed_date = new Date().toISOString().slice(0, 10);
    }
    if (destStage.id === 'recovered') {
      extras.paid_date = new Date().toISOString().slice(0, 10);
    }

    setLocalClaims((prev) => prev.map((c) =>
      c.id === draggableId ? { ...c, status: newStatus, ...extras } : c
    ));
    updateStatus.mutate({ id: draggableId, status: newStatus, extras });

    trackEvent(EVENTS.CLAIM_STATUS_CHANGED, {
      claim_id: draggableId,
      from_status: prevStatus,
      to_status: newStatus,
      via: 'status_board_drag',
    });
    toast.success(
      destStage.id === 'recovered'
        ? `🎉 Recovered! Moved to ${destStage.title}`
        : `Moved to ${destStage.title}`
    );
  };

  return (
    <div>
      {/* Journey ribbon — visual summary */}
      <div className="mb-6 hidden md:flex items-stretch rounded-xl border border-border bg-card overflow-hidden">
        {CLAIM_STAGES.map((stage, idx) => {
          const tone = STAGE_TONES[stage.tone];
          const totals = stageTotals[stage.id];
          return (
            <div key={stage.id} className="flex-1 relative group">
              <div className={`h-1 ${tone.bar}`} />
              <div className="px-3 py-2.5">
                <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                  Step {idx + 1}
                </div>
                <div className="font-display text-sm mt-0.5 leading-tight truncate">{stage.title}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                  {totals.count} · {totals.amount > 0 ? formatCurrency(totals.amount) : '—'}
                </div>
              </div>
              {idx < CLAIM_STAGES.length - 1 && (
                <div className="absolute right-0 top-0 bottom-0 w-px bg-border" />
              )}
            </div>
          );
        })}
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {CLAIM_STAGES.map((stage) => (
            <StageColumn
              key={stage.id}
              stage={stage}
              items={grouped[stage.id] || []}
              total={stageTotals[stage.id]}
            />
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}

function StageColumn({ stage, items, total }) {
  const tone = STAGE_TONES[stage.tone];
  return (
    <div className="bg-muted/30 rounded-xl border border-border flex flex-col min-h-[320px] overflow-hidden">
      <div className={`h-1 ${tone.bar}`} />
      <div className="px-3 py-3 border-b border-border bg-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2 h-2 rounded-full ${tone.dot} ${items.some((i) => i.urgency === 'overdue' || i.urgency === 'critical') ? 'animate-pulse-soft' : ''}`} />
            <div className="font-display text-sm truncate">{stage.title}</div>
          </div>
          <span className={`text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded-full ${tone.pill}`}>
            {items.length}
          </span>
        </div>
        <div className="text-[10px] text-muted-foreground mt-1 tabular-nums">
          {total.amount > 0 ? formatCurrency(total.amount) : stage.description}
        </div>
      </div>

      <Droppable droppableId={stage.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 p-2 space-y-2 transition-colors ${snapshot.isDraggingOver ? 'bg-primary/5' : ''}`}
          >
            {items.map((item, idx) => (
              <Draggable key={item.claim.id} draggableId={item.claim.id} index={idx}>
                {(prov, snap) => (
                  <ClaimCard
                    provided={prov}
                    isDragging={snap.isDragging}
                    item={item}
                    stage={stage}
                  />
                )}
              </Draggable>
            ))}
            {provided.placeholder}
            {items.length === 0 && !snapshot.isDraggingOver && (
              <div className="text-[11px] text-muted-foreground/60 italic text-center py-8 px-2">
                Drop a claim here when it reaches {stage.short.toLowerCase()}.
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}

function ClaimCard({ provided, isDragging, item, stage }) {
  const { claim, daysLeft, urgency, progress } = item;
  const u = URGENCY_STYLES[urgency];
  const tone = STAGE_TONES[stage.tone];
  const UrgencyIcon = u.icon;
  const isRecovered = stage.id === 'recovered';

  return (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      className={`bg-card rounded-lg border border-border p-2.5 shadow-sm hover-lift ${u.ring} ${isDragging ? 'shadow-xl rotate-1' : ''}`}
    >
      <Link to={`/workspace/${claim.id}`} className="block">
        <div className="flex items-start justify-between gap-2">
          <div className="font-medium text-sm leading-tight truncate flex-1">
            {claim.owner_name || '—'}
          </div>
          {isRecovered ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
          ) : claim.priority === 'high' && (
            <span className="text-[9px] tracking-widest uppercase px-1.5 py-0.5 rounded-full bg-critical-soft text-critical font-semibold">
              High
            </span>
          )}
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
          {[claim.county_name, claim.state].filter(Boolean).join(', ') || '—'}
        </div>

        {/* Progress bar — shows journey completion across all 6 steps */}
        {!isRecovered && (
          <div className="mt-2">
            <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full ${tone.bar} transition-all duration-500`}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <div className="text-[9px] text-muted-foreground mt-0.5 tabular-nums">
              {progress.completed}/{progress.total} steps · {progress.percent}%
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mt-2 gap-2">
          <div className="font-medium text-sm tabular-nums">
            {isRecovered
              ? formatCurrency(claim.paid_amount || claim.amount)
              : claim.amount ? formatCurrency(claim.amount) : '—'}
          </div>
          {(daysLeft !== null && !isRecovered) ? (
            <div className={`text-[10px] flex items-center gap-1 ${u.text} font-medium`}>
              <UrgencyIcon className="w-3 h-3" />
              {u.label(daysLeft)}
            </div>
          ) : claim.deadline_date && !isRecovered ? (
            <div className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {format(new Date(claim.deadline_date), 'MMM d')}
            </div>
          ) : null}
        </div>
      </Link>
    </div>
  );
}