import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Zap, AlertTriangle, Clock, FileWarning, Flame, Check, Pencil } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import { toast } from 'sonner';
import { CLAIM_STAGE_LABEL, CLAIM_PRIORITY_LABEL, legacyStatusToStage } from '@/lib/claimStageLabels';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';

// Stage-aware suggestion when next_action is empty.
const STAGE_SUGGESTION = {
  intake: 'Pull official surplus list & verify the amount',
  researching: 'Run OSINT on the owner and document findings',
  outreach: 'Call or mail the claimant — log the attempt',
  packet_prep: 'Assemble the claim packet & fee agreement',
  submitted: 'Track filing receipt and confirm with the county',
  awaiting_response: 'Follow up with the county on packet status',
  approved: 'Confirm payout details and timeline',
  paid: 'Reconcile fees and close out the file',
  closed_lost: 'Archive the file with closure notes',
};

const PRIORITY_STYLE = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-info-soft text-info border border-info-soft',
  high: 'bg-warning-soft text-warning border border-warning-soft',
  urgent: 'bg-critical-soft text-critical border border-critical-soft',
};

export default function ClaimNextActionPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(claim?.next_action || '');

  const stage = claim?.claim_stage || legacyStatusToStage(claim?.status);
  const priority = claim?.priority || 'medium';
  const nextAction = claim?.next_action || STAGE_SUGGESTION[stage] || 'Set the next action for this claim';
  const hasOwnAction = !!claim?.next_action;

  // Deadline math
  const deadline = claim?.deadline_date ? new Date(claim.deadline_date) : null;
  const daysToDeadline = deadline ? differenceInDays(deadline, new Date()) : null;

  const missingDocs = claim?.missing_docs_count || 0;

  const updateMutation = useMutation({
    mutationFn: (data) => base44.entities.Claim.update(claim.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim', claim.id] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      qc.invalidateQueries({ queryKey: ['activities', claim.id] });
    },
  });

  const saveAction = () => {
    const value = draft.trim();
    updateMutation.mutate({ next_action: value });
    logActivity({
      claim_id: claim.id,
      activity_type: 'note',
      summary: value ? `Next action: ${value}` : 'Cleared next action',
      actor_email: user?.email,
      actor_name: user?.full_name,
    });
    setEditing(false);
    toast.success('Next action saved');
  };

  const markDone = () => {
    updateMutation.mutate({ next_action: '' });
    logActivity({
      claim_id: claim.id,
      activity_type: 'task_completed',
      summary: `Completed: ${nextAction}`,
      actor_email: user?.email,
      actor_name: user?.full_name,
    });
    setDraft('');
    toast.success('Marked as done');
  };

  // Risk signals
  const signals = [];
  if (daysToDeadline !== null) {
    if (daysToDeadline < 0) {
      signals.push({ icon: AlertTriangle, color: 'text-critical', label: `Deadline passed ${Math.abs(daysToDeadline)}d ago` });
    } else if (daysToDeadline <= 14) {
      signals.push({ icon: Flame, color: 'text-critical', label: `${daysToDeadline}d until deadline` });
    } else if (daysToDeadline <= 45) {
      signals.push({ icon: Clock, color: 'text-warning', label: `${daysToDeadline}d until deadline` });
    } else {
      signals.push({ icon: Clock, color: 'text-muted-foreground', label: `Due ${format(deadline, 'MMM d, yyyy')}` });
    }
  }
  if (missingDocs > 0) {
    signals.push({ icon: FileWarning, color: 'text-warning', label: `${missingDocs} missing doc${missingDocs === 1 ? '' : 's'}` });
  }

  return (
    <Card className="p-6 border-l-4 border-l-primary">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Zap className="w-4.5 h-4.5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">Next action</div>
            {editing ? (
              <div className="mt-2 flex items-center gap-2">
                <Input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveAction(); if (e.key === 'Escape') { setEditing(false); setDraft(claim?.next_action || ''); } }}
                  placeholder="e.g. Mail certified packet to county clerk"
                  className="max-w-lg"
                />
                <Button size="sm" onClick={saveAction}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setDraft(claim?.next_action || ''); }}>Cancel</Button>
              </div>
            ) : (
              <div className="mt-1">
                <div className={`text-lg font-medium ${hasOwnAction ? 'text-foreground' : 'text-muted-foreground italic'}`}>
                  {nextAction}
                </div>
                {!hasOwnAction && (
                  <div className="text-xs text-muted-foreground mt-1">Suggested based on stage — set your own to track it.</div>
                )}
              </div>
            )}
          </div>
        </div>

        {!editing && (
          <div className="flex items-center gap-2">
            {hasOwnAction && (
              <Button size="sm" variant="outline" onClick={markDone}>
                <Check className="w-3.5 h-3.5 mr-1.5" /> Done
              </Button>
            )}
            <Button size="sm" variant={hasOwnAction ? 'ghost' : 'default'} onClick={() => setEditing(true)}>
              <Pencil className="w-3.5 h-3.5 mr-1.5" /> {hasOwnAction ? 'Edit' : 'Set action'}
            </Button>
          </div>
        )}
      </div>

      {/* Chip row: stage + priority + signals */}
      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <span className="text-[10px] tracking-widest uppercase px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
          {CLAIM_STAGE_LABEL[stage] || stage}
        </span>
        <span className={`text-[10px] tracking-widest uppercase px-2 py-1 rounded-full ${PRIORITY_STYLE[priority]}`}>
          {CLAIM_PRIORITY_LABEL[priority] || priority} priority
        </span>
        {signals.map((s, i) => {
          const Icon = s.icon;
          return (
            <span key={i} className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-muted/60 ${s.color}`}>
              <Icon className="w-3.5 h-3.5" />
              {s.label}
            </span>
          );
        })}
      </div>
    </Card>
  );
}