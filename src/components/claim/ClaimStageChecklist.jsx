import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { CLAIM_STAGE_LABEL, legacyStatusToStage } from '@/lib/claimStageLabels';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';

// Per-stage checklist + the suggested next stage to advance to.
const STAGE_PLAYBOOK = {
  intake: {
    next: 'researching',
    title: 'Intake checklist',
    blurb: 'Confirm the basics before spending research time.',
    items: [
      'Verify county, parcel, and owner of record',
      'Confirm the surplus amount from the official list',
      'Note the claim deadline and filing office',
    ],
  },
  researching: {
    next: 'outreach',
    title: 'Researching checklist',
    blurb: 'Build a complete picture of the rightful claimant.',
    items: [
      'Run OSINT for owner name, address, phone, email',
      'Identify heirs, lienholders, or estate representatives',
      'Document findings in research notes',
      'Pull a property record or assessor snapshot',
    ],
  },
  outreach: {
    next: 'packet_prep',
    title: 'Outreach checklist',
    blurb: 'Reach the claimant and secure agreement to proceed.',
    items: [
      'Send intro letter or make first call (log every attempt)',
      'Confirm identity and relationship to property',
      'Walk through fee structure and assignment',
      'Capture signed fee agreement / assignment',
    ],
  },
  packet_prep: {
    next: 'submitted',
    title: 'Packet prep checklist',
    blurb: 'Assemble a clean, county-ready packet.',
    items: [
      'Notarized claim form for the county',
      'Signed fee agreement and assignment',
      'Government ID + proof of identity',
      'Heirship / probate docs (if applicable)',
      'Cover letter with parcel and case number',
    ],
  },
  submitted: {
    next: 'awaiting_response',
    title: 'Submitted checklist',
    blurb: 'Track the filing and confirm receipt.',
    items: [
      'Save filing receipt / certified mail tracking',
      'Confirm county received and logged the packet',
      'Diary follow-up date in tasks',
    ],
  },
  awaiting_response: {
    next: 'approved',
    title: 'Awaiting response checklist',
    blurb: 'Keep the file warm with the county.',
    items: [
      'Follow up with the county every 2–3 weeks',
      'Respond to deficiency letters within 48 hours',
      'Update claimant on progress',
    ],
  },
  approved: {
    next: 'paid',
    title: 'Approved checklist',
    blurb: 'Move from approval to funds in hand.',
    items: [
      'Confirm payout timing and method with the county',
      'Send wire / mailing instructions',
      'Notify claimant of approval and timeline',
    ],
  },
  paid: {
    next: null,
    title: 'Paid — wrap-up checklist',
    blurb: 'Close the loop cleanly.',
    items: [
      'Reconcile fee split and claimant disbursement',
      'Send claimant their funds + receipt',
      'Archive packet, agreements, and county correspondence',
      'Log paid amount on the claim',
    ],
  },
  closed_lost: {
    next: null,
    title: 'Closed — debrief checklist',
    blurb: 'Capture lessons for the next claim.',
    items: [
      'Document why the claim closed lost',
      'Note any county-specific rules learned',
      'Archive correspondence and packet drafts',
    ],
  },
};

export default function ClaimStageChecklist({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const stage = claim?.claim_stage || legacyStatusToStage(claim?.status);
  const plan = STAGE_PLAYBOOK[stage] || STAGE_PLAYBOOK.intake;

  const advance = useMutation({
    mutationFn: (next) => base44.entities.Claim.update(claim.id, { claim_stage: next }),
    onSuccess: (_res, next) => {
      qc.invalidateQueries({ queryKey: ['claim', claim.id] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      qc.invalidateQueries({ queryKey: ['activities', claim.id] });
      logActivity({
        claim_id: claim.id,
        activity_type: 'stage_change',
        summary: `Stage: ${CLAIM_STAGE_LABEL[stage] || stage} → ${CLAIM_STAGE_LABEL[next] || next}`,
        meta: { from: stage, to: next, via: 'checklist_advance' },
        actor_email: user?.email,
        actor_name: user?.full_name,
      });
      toast.success(`Moved to ${CLAIM_STAGE_LABEL[next] || next}`);
    },
  });

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">
            Stage playbook · {CLAIM_STAGE_LABEL[stage] || stage}
          </div>
          <h3 className="font-display text-xl mt-1.5">{plan.title}</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-xl">{plan.blurb}</p>
        </div>
        {plan.next && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => advance.mutate(plan.next)}
            disabled={advance.isPending}
          >
            Move to {CLAIM_STAGE_LABEL[plan.next]} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        )}
      </div>

      <ul className="mt-4 space-y-2.5">
        {plan.items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 text-foreground/90">
            {stage === 'paid' || stage === 'closed_lost' ? (
              <CheckCircle2 className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-muted-foreground/40 mt-0.5 flex-shrink-0" />
            )}
            <span className="text-sm">{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}