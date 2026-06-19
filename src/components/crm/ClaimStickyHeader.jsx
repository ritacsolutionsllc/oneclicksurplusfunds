import React from 'react';
import { format } from 'date-fns';
import { MapPin, User, Calendar, AlertTriangle, Send, ClipboardCheck, UserCheck } from 'lucide-react';
import DeadlineBadge, { FollowUpBadge, StageBadge } from './DeadlineBadge';
import { CLAIM_STAGE_LABEL, getStageGroup, STAGE_GROUP_COLORS } from '@/lib/claimStageLabels';
import { formatCurrency } from '@/lib/plan';

export default function ClaimStickyHeader({ claim }) {
  const stage = claim.claim_stage || 'new_intake';
  const group = getStageGroup(stage);
  const groupColors = STAGE_GROUP_COLORS[group];

  return (
    <div className="rounded-xl border border-border bg-card/80 backdrop-blur px-5 py-4 flex flex-wrap gap-4 items-center justify-between">
      {/* Stage */}
      <div className="flex items-center gap-2">
        <StageBadge stage={group} label={CLAIM_STAGE_LABEL[stage] || stage} />
      </div>

      {/* County */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
        <span>{claim.county_name}{claim.state ? `, ${claim.state}` : ''}</span>
      </div>

      {/* Role */}
      {claim.claimant_role && (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <User className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="capitalize">{claim.claimant_role.replace(/_/g, ' ')}</span>
        </div>
      )}

      {/* Packet readiness */}
      {claim.packet_readiness && claim.packet_readiness !== 'not_started' && (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <ClipboardCheck className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="capitalize">{claim.packet_readiness.replace(/_/g, ' ')}</span>
        </div>
      )}

      {/* Submission status */}
      {claim.submission_status && claim.submission_status !== 'not_submitted' && (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Send className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="capitalize">{claim.submission_status.replace(/_/g, ' ')}</span>
        </div>
      )}

      {/* Assigned */}
      {claim.assigned_to && (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <UserCheck className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{claim.assigned_to}</span>
        </div>
      )}

      {/* Deadline */}
      {claim.deadline_date && (
        <DeadlineBadge deadlineDate={claim.deadline_date} />
      )}

      {/* Follow-up */}
      {claim.next_followup_date && (
        <FollowUpBadge followUpDate={claim.next_followup_date} />
      )}

      {/* Missing docs warning */}
      {(claim.missing_docs_count || 0) > 0 && (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border bg-warning-soft text-warning border-warning-soft">
          <AlertTriangle className="w-3 h-3" />
          {claim.missing_docs_count} doc{claim.missing_docs_count !== 1 ? 's' : ''} missing
        </span>
      )}

      {/* Deficiency alert */}
      {claim.deficiency_status && claim.deficiency_status !== 'none' && (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border bg-critical-soft text-critical border-critical-soft">
          <AlertTriangle className="w-3 h-3" />
          Deficiency: {claim.deficiency_status.replace(/_/g, ' ')}
        </span>
      )}

      {/* Amount */}
      {claim.amount > 0 && (
        <div className="font-display text-xl ml-auto">{formatCurrency(claim.amount)}</div>
      )}
    </div>
  );
}