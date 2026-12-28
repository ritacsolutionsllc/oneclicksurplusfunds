import { stageUpdate } from '@/lib/claimStageLabels';
import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { toast } from 'sonner';
import { DollarSign, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { logActivity } from '@/lib/activityLogger';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatCurrency } from '@/lib/plan';

const OUTCOMES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved_full', label: 'Approved — Full Amount' },
  { value: 'approved_partial', label: 'Approved — Partial' },
  { value: 'denied', label: 'Denied' },
  { value: 'contested', label: 'Contested' },
  { value: 'pending_legal', label: 'Pending Legal Review' },
  { value: 'paid', label: 'Paid' },
  { value: 'abandoned', label: 'Abandoned' },
  { value: 'expired', label: 'Expired' },
];

const PAYMENT_METHODS = [
  { value: 'check', label: 'Check' },
  { value: 'wire', label: 'Wire Transfer' },
  { value: 'ach', label: 'ACH' },
  { value: 'warrant', label: 'County Warrant' },
  { value: 'other', label: 'Other' },
];

const OUTCOME_ICONS = {
  approved_full: { icon: CheckCircle2, color: 'text-success' },
  approved_partial: { icon: CheckCircle2, color: 'text-info' },
  paid: { icon: DollarSign, color: 'text-success' },
  denied: { icon: XCircle, color: 'text-critical' },
  pending: { icon: Clock, color: 'text-muted-foreground' },
};

export default function ClaimOutcomePanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();

  const updateMutation = useMutation({
    mutationFn: (data) => base44.entities.Claim.update(claim.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim', claim.id] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      toast.success('Outcome updated');
    },
    onError: () => toast.error('Could not save. Please try again.'),
  });

  const save = (field, value) => {
    if ((claim[field] ?? '') === (value ?? '')) return;
    updateMutation.mutate({ [field]: value });
    logActivity({
      claim_id: claim.id,
      activity_type: 'system',
      summary: `Outcome field updated: ${field}`,
      meta: { field, value },
      actor_email: user?.email,
    });
  };

  const OutcomeIcon = OUTCOME_ICONS[claim.outcome]?.icon || Clock;
  const outcomeColor = OUTCOME_ICONS[claim.outcome]?.color || 'text-muted-foreground';

  return (
    <div className="space-y-5">
      <h3 className="font-display text-xl">Outcome & Payout</h3>

      {/* Outcome banner */}
      <Card className="p-5">
        <div className="flex items-center gap-3 mb-4">
          <OutcomeIcon className={`w-6 h-6 ${outcomeColor}`} />
          <div>
            <div className="font-semibold">{OUTCOMES.find(o => o.value === claim.outcome)?.label || 'Pending'}</div>
            {claim.approved_amount && (
              <div className="text-sm text-muted-foreground">Approved: {formatCurrency(claim.approved_amount)}</div>
            )}
            {claim.amount_received && (
              <div className="text-sm text-success font-semibold">Received: {formatCurrency(claim.amount_received)}</div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Outcome</Label>
            <div className="mt-1.5">
              <MobileSelect
                value={claim.outcome || 'pending'}
                onValueChange={v => save('outcome', v)}
                label="Outcome"
                options={OUTCOMES}
              />
            </div>
          </div>
          <div>
            <Label>Approved Amount</Label>
            <Input
              type="number"
              step="0.01"
              className="mt-1.5"
              defaultValue={claim.approved_amount || ''}
              onBlur={e => save('approved_amount', e.target.value ? parseFloat(e.target.value) : null)}
              placeholder="0.00"
            />
          </div>
          <div>
            <Label>Award Letter Date</Label>
            <Input
              type="date"
              className="mt-1.5"
              defaultValue={claim.award_letter_date || ''}
              onBlur={e => save('award_letter_date', e.target.value || null)}
            />
          </div>
          <div>
            <Label>Expected Disbursement Date</Label>
            <Input
              type="date"
              className="mt-1.5"
              defaultValue={claim.expected_disbursement_date || ''}
              onBlur={e => save('expected_disbursement_date', e.target.value || null)}
            />
          </div>
          <div>
            <Label>Payment Method</Label>
            <div className="mt-1.5">
              <MobileSelect
                value={claim.payment_method || ''}
                onValueChange={v => save('payment_method', v)}
                label="Payment method"
                options={PAYMENT_METHODS}
              />
            </div>
          </div>
          <div>
            <Label>Paid Date</Label>
            <Input
              type="date"
              className="mt-1.5"
              defaultValue={claim.paid_date || ''}
              onBlur={e => save('paid_date', e.target.value || null)}
            />
          </div>
          <div>
            <Label>Amount Received</Label>
            <Input
              type="number"
              step="0.01"
              className="mt-1.5"
              defaultValue={claim.amount_received || ''}
              onBlur={e => save('amount_received', e.target.value ? parseFloat(e.target.value) : null)}
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="mt-4">
          <Label>Payout Notes</Label>
          <Textarea
            className="mt-1.5"
            rows={3}
            defaultValue={claim.payout_notes || ''}
            onBlur={e => save('payout_notes', e.target.value)}
            placeholder="Notes on payout process, waiting periods, payment instructions…"
          />
        </div>

        {/* Quick actions */}
        <div className="mt-5 pt-4 border-t border-border flex flex-wrap gap-2">
          <Button size="sm" variant="outline"
            onClick={() => { updateMutation.mutate({ outcome: 'approved_full', ...stageUpdate('approved') }); }}>
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-success" /> Mark Approved
          </Button>
          <Button size="sm" variant="outline"
            onClick={() => { updateMutation.mutate({ outcome: 'paid', ...stageUpdate('paid'), paid_date: new Date().toISOString().slice(0, 10) }); }}>
            <DollarSign className="w-3.5 h-3.5 mr-1.5 text-success" /> Mark Paid
          </Button>
          <Button size="sm" variant="outline"
            onClick={() => { updateMutation.mutate({ outcome: 'denied', ...stageUpdate('denied') }); }}>
            <XCircle className="w-3.5 h-3.5 mr-1.5 text-critical" /> Mark Denied
          </Button>
        </div>
      </Card>
    </div>
  );
}