import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import MobileSelect from '@/components/common/MobileSelect';
import { DollarSign, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/plan';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const RECON_COLORS = {
  pending: 'bg-muted text-muted-foreground',
  matched: 'bg-success-soft text-success',
  partial_match: 'bg-warning-soft text-warning',
  mismatch: 'bg-critical-soft text-critical',
  missing_payment: 'bg-critical-soft text-critical',
  resolved: 'bg-success-soft text-success',
};

export default function CommsPaymentsQueue() {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const [filter, setFilter] = useState('needs_attention');

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['all_payments_queue'],
    queryFn: () => base44.entities.ClaimPayment.list('-created_date', 200),
  });

  const reconcileMutation = useMutation({
    mutationFn: ({ id, reconciliation_status }) => base44.entities.ClaimPayment.update(id, {
      reconciliation_status,
      reviewed_by: user?.email,
      reviewed_at: new Date().toISOString(),
      disbursement_status: reconciliation_status === 'matched' ? 'reconciled' : 'issue_flagged',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['all_payments_queue'] });
      qc.invalidateQueries({ queryKey: ['all_payments'] });
      toast.success('Reconciliation updated');
    },
  });

  const filtered = payments.filter(p => {
    if (filter === 'needs_attention') {
      return ['pending', 'mismatch', 'missing_payment', 'partial_match'].includes(p.reconciliation_status);
    }
    if (filter === 'mismatch') return ['mismatch', 'missing_payment'].includes(p.reconciliation_status);
    if (filter === 'pending') return p.reconciliation_status === 'pending';
    if (filter === 'matched') return p.reconciliation_status === 'matched';
    return true;
  });

  const mismatchCount = payments.filter(p => ['mismatch', 'missing_payment'].includes(p.reconciliation_status)).length;
  const pendingCount = payments.filter(p => p.reconciliation_status === 'pending' && p.amount_received).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <MobileSelect
          value={filter}
          onValueChange={setFilter}
          label="Filter"
          triggerClassName="w-48"
          options={[
            { value: 'needs_attention', label: 'Needs Attention' },
            { value: 'mismatch', label: `Mismatches (${mismatchCount})` },
            { value: 'pending', label: `Pending Recon (${pendingCount})` },
            { value: 'matched', label: 'Matched' },
            { value: 'all', label: 'All' },
          ]}
        />
        <span className="text-sm text-muted-foreground">{filtered.length} records</span>
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground text-sm italic">No payment records in this view.</div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-xs text-muted-foreground uppercase tracking-wider">
                  <th className="text-left px-4 py-3">County</th>
                  <th className="text-left px-4 py-3">Approved</th>
                  <th className="text-left px-4 py-3">Received</th>
                  <th className="text-left px-4 py-3">Expected By</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(p => {
                  const hasDiscrepancy = p.approved_amount && p.amount_received && Math.abs(p.approved_amount - p.amount_received) > 0.01;
                  return (
                    <tr key={p.id} className={`hover:bg-muted/20 ${
                      ['mismatch', 'missing_payment'].includes(p.reconciliation_status) ? 'bg-critical-soft/10' : ''
                    }`}>
                      <td className="px-4 py-3">
                        <Link to={`/workspace/${p.claim_id}`} className="font-medium hover:underline">
                          {p.county_name || '—'}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium">{p.approved_amount ? formatCurrency(p.approved_amount) : '—'}</td>
                      <td className="px-4 py-3">
                        {p.amount_received ? (
                          <span className={hasDiscrepancy ? 'text-critical font-medium' : 'text-success'}>
                            {formatCurrency(p.amount_received)}
                          </span>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {p.payment_expected_date ? format(new Date(p.payment_expected_date), 'MMM d, yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${RECON_COLORS[p.reconciliation_status] || 'bg-muted text-muted-foreground'}`}>
                          {p.reconciliation_status?.replace(/_/g, ' ')}
                        </span>
                        {hasDiscrepancy && (
                          <div className="flex items-center gap-1 text-xs text-critical mt-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            {formatCurrency(Math.abs(p.approved_amount - p.amount_received))} diff
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {p.reconciliation_status === 'pending' && p.amount_received && (
                          <div className="flex gap-1.5">
                            <Button size="sm" className="h-7 text-xs" onClick={() => reconcileMutation.mutate({ id: p.id, reconciliation_status: hasDiscrepancy ? 'mismatch' : 'matched' })}>
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Reconcile
                            </Button>
                          </div>
                        )}
                        {p.reconciliation_status === 'mismatch' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => reconcileMutation.mutate({ id: p.id, reconciliation_status: 'resolved' })}>
                            Resolve
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}