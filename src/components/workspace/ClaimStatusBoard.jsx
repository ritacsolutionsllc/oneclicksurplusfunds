import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { formatCurrency } from '@/lib/plan';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Calendar, AlertTriangle, Flame, CheckCircle2, Layers, Columns3 } from 'lucide-react';
import { trackEvent, EVENTS } from '@/lib/analytics';
import {
  CLAIM_STAGES,
  CLAIM_PHASES,
  STAGE_TONES,
  groupClaimsByStage,
  groupClaimsByPhase,
} from '@/lib/claimStages';

const URGENCY_STYLES = {
  overdue:  { ring: 'ring-1 ring-[hsl(var(--status-critical)/0.5)]', text: 'text-critical', icon: Flame,        label: (d) => `${Math.abs(d)}d overdue` },
  critical: { ring: 'ring-1 ring-[hsl(var(--status-critical)/0.4)]', text: 'text-critical', icon: AlertTriangle, label: (d) => `${d}d left` },
  warning:  { ring: '',                                              text: 'text-warning',  icon: AlertTriangle, label: (d) => `${d}d left` },
  none:     { ring: '',                                              text: 'text-muted-foreground', icon: Calendar, label: (d) => (d !== null ? `${d}d` : '') },
};

// Two lenses on the same claims: the 4-phase pipeline (research → contact →
// submission → recovered) and the detailed 6-stage journey.
const VIEWS = {
  phases: { label: 'Phases', icon: Layers, columns: CLAIM_PHASES, group: groupClaimsByPhase, grid: 'lg:grid-cols-4' },
  stages: { label: 'Stages', icon: Columns3, columns: CLAIM_STAGES, group: groupClaimsByStage, grid: 'lg:grid-cols-3 xl:grid-cols-6' },
};

const VIEW_STORAGE_KEY = 'claim-board-view';

function readStoredView() {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    return VIEWS[saved] ? saved : 'phases';
  } catch {
    return 'phases';
  }
}

export default function ClaimStatusBoard({ claims, agreements = [] }) {
  const qc = useQueryClient();
  const [view, setView] = useState(readStoredView);
  const [localClaims, setLocalClaims] = useState(claims);

  React.useEffect(() => { setLocalClaims(claims); }, [claims]);

  const active = VIEWS[view];

  const switchView = (next) => {
    setView(next);
    try { localStorage.setItem(VIEW_STORAGE_KEY, next); } catch { /* storage unavailable */ }
  };

  const updateStatus = useMutation({
    mutationFn: ({ id, status, extras = {} }) =>
      base44.entities.Claim.update(id, { status, ...extras }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['claims'] }),
    onError: () => {
      toast.error('Could not update claim');
      setLocalClaims(claims);
    },
  });

  const grouped = useMemo(
    () => active.group(localClaims, agreements),
    [active, localClaims, agreements]
  );

  const columnTotals = useMemo(() => {
    const totals = {};
    for (const column of active.columns) {
      const items = grouped[column.id] || [];
      totals[column.id] = {
        count: items.length,
        amount: items.reduce((s, i) => s + (i.claim.amount || 0), 0),
      };
    }
    return totals;
  }, [active, grouped]);

  const moveClaim = (claimId, fromColumnId, toColumnId, method) => {
    if (fromColumnId === toColumnId) return;
    const destColumn = active.columns.find((c) => c.id === toColumnId);
    if (!destColumn) return;
    const sourceColumn = active.columns.find((c) => c.id === fromColumnId);
    const newStatus = destColumn.targetStatus;

    // Stamp the milestone dates the status alone can't express.
    const claim = localClaims.find((c) => c.id === claimId);
    const extras = {};
    const reachesSubmission = ['filed', 'submission'].includes(destColumn.id);
    if (reachesSubmission && !claim?.filed_date) {
      extras.filed_date = new Date().toISOString().slice(0, 10);
    }
    if (destColumn.id === 'recovered') {
      extras.paid_date = new Date().toISOString().slice(0, 10);
    }

    setLocalClaims((prev) => prev.map((c) =>
      c.id === claimId ? { ...c, status: newStatus, ...extras } : c
    ));
    updateStatus.mutate({ id: claimId, status: newStatus, extras });

    trackEvent(EVENTS.CLAIM_STATUS_CHANGED, {
      claim_id: claimId,
      from_status: sourceColumn?.targetStatus,
      to_status: newStatus,
      via: `claim_board_${method}_${view}`,
    });
    toast.success(
      destColumn.id === 'recovered'
        ? `Recovered. Moved to ${destColumn.title}`
        : `Moved to ${destColumn.title}`
    );
  };

  const onDragEnd = ({ source, destination, draggableId }) => {
    if (destination) moveClaim(draggableId, source.droppableId, destination.droppableId, 'drag');
  };

  return (
    <div>
      {/* Lens switch */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-border bg-card">
          {Object.entries(VIEWS).map(([key, v]) => {
            const Icon = v.icon;
            const isActive = view === key;
            return (
              <button
                key={key}
                onClick={() => switchView(key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-pressed={isActive}
              >
                <Icon className="w-3.5 h-3.5" />
                {v.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground hidden sm:block">
          {view === 'phases'
            ? 'Research → Contact → Submission → Recovered'
            : 'The full six-stage journey'}
        </p>
      </div>

      {/* Journey ribbon — visual summary of the active lens */}
      <div className="mb-6 hidden md:flex items-stretch rounded-xl border border-border bg-card overflow-hidden">
        {active.columns.map((column, idx) => {
          const tone = STAGE_TONES[column.tone];
          const totals = columnTotals[column.id];
          return (
            <div key={column.id} className="flex-1 relative group">
              <div className={`h-1 ${tone.bar}`} />
              <div className="px-3 py-2.5">
                <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                  Step {idx + 1}
                </div>
                <div className="font-display text-sm mt-0.5 leading-tight truncate">{column.title}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                  {totals.count} · {totals.amount > 0 ? formatCurrency(totals.amount) : '—'}
                </div>
              </div>
              {idx < active.columns.length - 1 && (
                <div className="absolute right-0 top-0 bottom-0 w-px bg-border" />
              )}
            </div>
          );
        })}
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${active.grid} gap-4`}>
          {active.columns.map((column) => (
            <BoardColumn
              key={column.id}
              column={column}
              items={grouped[column.id] || []}
              total={columnTotals[column.id]}
              showSubStage={view === 'phases'}
              columns={active.columns}
              onMove={moveClaim}
            />
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}

function BoardColumn({ column, items, total, showSubStage, columns, onMove }) {
  const tone = STAGE_TONES[column.tone];
  return (
    <div className="bg-muted/30 rounded-xl border border-border flex flex-col min-h-[320px] overflow-hidden">
      <div className={`h-1 ${tone.bar}`} />
      <div className="px-3 py-3 border-b border-border bg-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2 h-2 rounded-full ${tone.dot} ${items.some((i) => i.urgency === 'overdue' || i.urgency === 'critical') ? 'animate-pulse-soft' : ''}`} />
            <div className="font-display text-sm truncate">{column.title}</div>
          </div>
          <span className={`text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded-full ${tone.pill}`}>
            {items.length}
          </span>
        </div>
        <div className="text-[10px] text-muted-foreground mt-1 tabular-nums">
          {total.amount > 0 ? formatCurrency(total.amount) : column.description}
        </div>
      </div>

      <Droppable droppableId={column.id}>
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
                    stage={column}
                    showSubStage={showSubStage}
                    columns={columns}
                    onMove={onMove}
                  />
                )}
              </Draggable>
            ))}
            {provided.placeholder}
            {items.length === 0 && !snapshot.isDraggingOver && (
              <div className="text-[11px] text-muted-foreground/60 italic text-center py-8 px-2">
                Drop a claim here when it reaches {column.short.toLowerCase()}.
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}

function ClaimCard({ provided, isDragging, item, stage, showSubStage, columns, onMove }) {
  const { claim, daysLeft, urgency, progress, stageTitle } = item;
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

        {/* In phase view, keep the detailed sub-stage visible so nothing is lost by rolling up. */}
        {showSubStage && stageTitle && !isRecovered && (
          <div className="mt-1.5">
            <span className="text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
              {stageTitle}
            </span>
          </div>
        )}

        {/* Progress bar — journey completion across all six stages */}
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
      {/* Same move as dragging, for keyboard, screen reader, and touch users */}
      <select
        aria-label={`Move ${claim.owner_name || 'claim'} to`}
        value={stage.id}
        onChange={(e) => onMove(claim.id, stage.id, e.target.value, 'menu')}
        className="mt-2 w-full h-8 rounded-md border border-border bg-card px-2 text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {columns.map((c) => (
          <option key={c.id} value={c.id}>{c.id === stage.id ? `In ${c.title}` : `Move to ${c.title}`}</option>
        ))}
      </select>
    </div>
  );
}