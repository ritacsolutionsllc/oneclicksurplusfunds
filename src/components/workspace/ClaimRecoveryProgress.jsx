import React from 'react';
import { CheckCircle2, Circle, Clock, AlertTriangle, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { currentStage } from '@/lib/claimStageLabels';

const STAGES = [
  { key: 'new_intake',             label: 'Intake',        desc: 'Claim created' },
  { key: 'claimant_qualified',     label: 'Qualified',     desc: 'Claimant verified' },
  { key: 'requirements_generated', label: 'Requirements',  desc: 'Docs checklist ready' },
  { key: 'docs_in_progress',       label: 'Documents',     desc: 'Gathering paperwork' },
  { key: 'packet_generated',       label: 'Packet',        desc: 'Packet assembled' },
  { key: 'ready_to_submit',        label: 'Ready',         desc: 'Ready to submit' },
  { key: 'submitted_to_county',    label: 'Submitted',     desc: 'Filed with county' },
  { key: 'county_review',          label: 'Under Review',  desc: 'County reviewing' },
  { key: 'approved',               label: 'Approved',      desc: 'County approved' },
  { key: 'paid',                   label: 'Paid',          desc: 'Funds received' },
];

const STAGE_ORDER = STAGES.map((s) => s.key);

// Stages without their own step count as the step they belong to.
const STEP_FOR_STAGE = {
  county_selected: 'claimant_qualified',
  docs_ready: 'docs_in_progress',
  sent_for_signature: 'packet_generated',
  county_info_requested: 'county_review',
  payment_pending: 'approved',
  closed: 'paid',
};

function getStageIndex(claim) {
  const stage = currentStage(claim);
  const idx = STAGE_ORDER.indexOf(STEP_FOR_STAGE[stage] || stage);
  return idx >= 0 ? idx : 0;
}

export default function ClaimRecoveryProgress({ claim, compact = false }) {
  const currentIdx = getStageIndex(claim);
  const pct = Math.round(((currentIdx + 1) / STAGES.length) * 100);
  const hasDeficiency = claim.deficiency_status && claim.deficiency_status !== 'none';
  const isExpired = claim.claim_stage === 'expired';

  if (compact) {
    // Slim inline bar for list/kanban views
    return (
      <div className="w-full">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-muted-foreground">{STAGES[currentIdx]?.label}</span>
          <span className="text-[10px] text-muted-foreground font-medium">{pct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              hasDeficiency ? 'bg-[hsl(var(--status-critical))]' :
              pct === 100 ? 'bg-[hsl(var(--status-success))]' :
              'bg-primary'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="font-display text-xl">Recovery Progress</h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            {STAGES[currentIdx]?.label} — {STAGES[currentIdx]?.desc}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasDeficiency && (
            <span className="flex items-center gap-1 text-xs font-medium text-critical bg-critical-soft border border-critical-soft px-2.5 py-1 rounded-full">
              <AlertTriangle className="w-3 h-3" /> Deficiency
            </span>
          )}
          <span className="font-display text-2xl text-primary">{pct}%</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 rounded-full bg-muted overflow-hidden mb-6">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            hasDeficiency ? 'bg-[hsl(var(--status-critical))]' :
            pct === 100 ? 'bg-[hsl(var(--status-success))]' :
            'bg-gradient-to-r from-primary to-[hsl(var(--status-new))]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Step checklist */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {STAGES.map((stage, idx) => {
          const done = idx < currentIdx;
          const active = idx === currentIdx;
          const upcoming = idx > currentIdx;
          return (
            <div
              key={stage.key}
              className={`rounded-lg p-2.5 text-center border transition-all ${
                done    ? 'border-[hsl(var(--status-success)/0.4)] bg-success-soft' :
                active  ? 'border-primary bg-primary/10' :
                          'border-border bg-muted/30'
              }`}
            >
              <div className="flex justify-center mb-1">
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-success" />
                ) : active ? (
                  <Clock className="w-4 h-4 text-primary animate-pulse-soft" />
                ) : (
                  <Circle className="w-4 h-4 text-muted-foreground/40" />
                )}
              </div>
              <div className={`text-[10px] font-medium leading-tight ${
                done ? 'text-success' : active ? 'text-primary' : 'text-muted-foreground/60'
              }`}>
                {stage.label}
              </div>
            </div>
          );
        })}
      </div>

      {claim.next_action && (
        <div className="mt-4 pt-4 border-t border-border flex items-center gap-2 text-sm text-muted-foreground">
          <ChevronRight className="w-4 h-4 text-primary flex-shrink-0" />
          <span><span className="font-medium text-foreground">Next: </span>{claim.next_action}</span>
        </div>
      )}
    </Card>
  );
}