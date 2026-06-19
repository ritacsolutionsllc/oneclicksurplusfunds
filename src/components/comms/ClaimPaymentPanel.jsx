import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MobileSelect from '@/components/common/MobileSelect';
import { DollarSign, Plus, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { formatCurrency } from '@/lib/plan';

const METHOD_OPTIONS = [
  { value: 'county_warrant', label: 'County Warrant' },
  { value: 'check', label: 'Check' },
  { value: 'ach', label: 'ACH Transfer' },
  { value: 'wire', label: 'Wire Transfer' },
  { value: 'other', label: 'Other' },
  { value: 'unknown', label: 'Unknown' },
];

const RECONCILIATION_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'matched', label: 'Matched' },
  { value: 'partial_match', label: 'Partial Match' },
  { value: 'mismatch', label: 'Mismatch' },
  { value: 'missing_payment', label: 'Missing Payment' },
  { value: 'resolved', label: 'Resolved' },
];

const RECONCILIATION_COLORS = {
  pending: 'bg-muted text-muted-foreground',
  matched: 'bg-success-soft text-success',
  partial_match: 'bg-warning-soft text-warning',
  mismatch: 'bg-critical-soft text-critical',
  missing_payment: 'bg-critical-soft text-critical',
  resolved: 'bg-success-soft text-success',
};

export default function ClaimPaymentPanel({ claim }) {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    approved_amount: '',
    payment_expected_date: '',
    payment_received_date: '',
    amount_received: '',
    payment_method: 'unknown',
    payment_reference: '',
    reconciliation_status: 'pending',
    discrepancy_notes: '',
    internal_notes: '',
  });

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['claim_payments', claim.id],
    queryFn: () => base44.entities.ClaimPayment.filter({ claim_id: claim.id }, '-created_date', 20),
    enabled: !!claim.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.ClaimPayment.create({
      ...data,
      claim_id: claim.id,
      county_name: claim.county_name,
      county_slug: claim.county_slug,
      approved_amount: data.approved_amount ? parseFloat(data.approved_amount) : null,
      amount_received: data.amount_received ? parseFloat(data.amount_received) : null,
      disbursement_status: data.amount_received ? 'received_unreconciled' : 'expected',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_payments', claim.id] });
      setForm({ approved_amount: '', payment_expected_date: '', payment_received_date: '', amount_received: '', payment_method: 'unknown', payment_reference: '', reconciliation_status: 'pending', discrepancy_notes: '', internal_notes: '' });
      setShowForm(false);
      toast.success('Payment record saved');
    },
  });

  const reconcileMutation = useMutation({
    mutationFn: ({ id, reconciliation_status, discrepancy_amount, discrepancy_notes }) =>
      base44.entities.ClaimPayment.update(id, {
        reconciliation_status,
        discrepancy_amount: discrepancy_amount || null,
        discrepancy_notes: discrepancy_notes || null,
        reviewed_by: user?.email,
        reviewed_at: new Date().toISOString(),
        disbursement_status: reconciliation_status === 'matched' ? 'reconciled' : reconciliation_status === 'mismatch' ? 'issue_flagged' : 'received_unreconciled',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claim_payments', claim.id] });
      toast.success('Reconciliation updated');
    },
  });

  const hasMismatch = payments.some(p => ['mismatch', 'missing_payment'].includes(p.reconciliation_status));

  return (
    <div className="space-y-4">
      {hasMismatch && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-critical-soft border border-critical-soft text-critical text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Payment reconciliation mismatch detected — review required.</span>
        </div>
      )}

      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-success" />
            Payment Tracking
          </h3>
          <Button size="sm" onClick={() => setShowForm(v => !v)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Record
          </Button>
        </div>

        {showForm && (
          <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/10">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Approved Amount</Label>
                <Input type="number" step="0.01" className="mt-1" value={form.approved_amount} onChange={e => setForm(f => ({ ...f, approved_amount: e.target.value }))} placeholder="0.00" />
              </div>
              <div>
                <Label className="text-xs">Payment Expected Date</Label>
                <Input type="date" className="mt-1" value={form.payment_expected_date} onChange={e => setForm(f => ({ ...f, payment_expected_date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Payment Method</Label>
                <div className="mt-1">
                  <MobileSelect value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))} label="Method" options={METHOD_OPTIONS} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Amount Received</Label>
                <Input type="number" step="0.01" className="mt-1" value={form.amount_received} onChange={e => setForm(f => ({ ...f, amount_received: e.target.value }))} placeholder="0.00" />
              </div>
              <div>
                <Label className="text-xs">Payment Received Date</Label>
                <Input type="date" className="mt-1" value={form.payment_received_date} onChange={e => setForm(f => ({ ...f, payment_received_date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Reference Number</Label>
                <Input className="mt-1" value={form.payment_reference} onChange={e => setForm(f => ({ ...f, payment_reference: e.target.value }))} placeholder="Check #, ACH ref…" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Internal Notes</Label>
              <Textarea className="mt-1" rows={2} value={form.internal_notes} onChange={e => setForm(f => ({ ...f, internal_notes: e.target.value }))} placeholder="Bank destination, disbursement notes…" />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-4 text-center text-muted-foreground text-sm">Loading…</div>
        ) : payments.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground text-sm italic">No payment records yet.</div>
        ) : (
          <div className="space-y-3">
            {payments.map(p => {
              const hasDiscrepancy = p.approved_amount && p.amount_received && Math.abs(p.approved_amount - p.amount_received) > 0.01;
              return (
                <div key={p.id} className="border border-border rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {p.reconciliation_status === 'matched' ? (
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        ) : p.reconciliation_status === 'mismatch' || p.reconciliation_status === 'missing_payment' ? (
                          <AlertTriangle className="w-4 h-4 text-critical" />
                        ) : (
                          <Clock className="w-4 h-4 text-muted-foreground" />
                        )}
                        <span className="font-medium text-sm">
                          {p.approved_amount ? formatCurrency(p.approved_amount) : '—'} approved
                          {p.amount_received ? ` · ${formatCurrency(p.amount_received)} received` : ''}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        {p.payment_method && <div>Method: {p.payment_method.replace(/_/g, ' ')}</div>}
                        {p.payment_reference && <div>Ref: {p.payment_reference}</div>}
                        {p.payment_expected_date && <div>Expected: {format(new Date(p.payment_expected_date), 'MMM d, yyyy')}</div>}
                        {p.payment_received_date && <div>Received: {format(new Date(p.payment_received_date), 'MMM d, yyyy')}</div>}
                      </div>
                      {hasDiscrepancy && (
                        <div className="text-xs text-critical flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Discrepancy: {formatCurrency(Math.abs(p.approved_amount - p.amount_received))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${RECONCILIATION_COLORS[p.reconciliation_status] || 'bg-muted text-muted-foreground'}`}>
                        {p.reconciliation_status?.replace(/_/g, ' ')}
                      </span>
                      {p.reconciliation_status === 'pending' && p.amount_received && (
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => reconcileMutation.mutate({
                          id: p.id,
                          reconciliation_status: hasDiscrepancy ? 'mismatch' : 'matched',
                          discrepancy_amount: hasDiscrepancy ? Math.abs(p.approved_amount - p.amount_received) : null,
                        })}>
                          Reconcile
                        </Button>
                      )}
                    </div>
                  </div>
                  {p.internal_notes && <div className="text-xs text-muted-foreground mt-2 border-t border-border pt-2">{p.internal_notes}</div>}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}