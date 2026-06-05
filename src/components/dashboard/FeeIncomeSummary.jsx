import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/lib/plan';
import { DollarSign, Wallet, Clock, CheckCircle2 } from 'lucide-react';

// Maps each claim status into a "bucket" for the finance summary.
const STATUS_BUCKETS = [
  { id: 'in_progress', label: 'In progress', statuses: ['open', 'in_progress'], icon: Clock, tone: 'text-warning', bar: 'bg-[hsl(var(--status-warning))]' },
  { id: 'submitted', label: 'Submitted', statuses: ['submitted'], icon: Wallet, tone: 'text-status-new', bar: 'bg-[hsl(var(--status-new))]' },
  { id: 'paid', label: 'Paid', statuses: ['paid'], icon: CheckCircle2, tone: 'text-success', bar: 'bg-[hsl(var(--status-success))]' },
];

// Estimate the fee income for a single agreement against its claim.
function agreementFee(agreement, claim) {
  if (agreement.fee_amount != null) return agreement.fee_amount;
  if (agreement.fee_percent != null && claim?.amount != null) {
    return (agreement.fee_percent / 100) * claim.amount;
  }
  return 0;
}

export default function FeeIncomeSummary({ claims = [], agreements = [] }) {
  const { buckets, total } = useMemo(() => {
    const claimById = {};
    claims.forEach((c) => { claimById[c.id] = c; });

    // Only count agreements that are active (not void) and tied to a claim.
    const active = agreements.filter((a) => a.status !== 'void' && a.claim_id && claimById[a.claim_id]);

    const totals = {};
    STATUS_BUCKETS.forEach((b) => { totals[b.id] = { fee: 0, count: 0 }; });

    for (const a of active) {
      const claim = claimById[a.claim_id];
      const bucket = STATUS_BUCKETS.find((b) => b.statuses.includes(claim.status));
      if (!bucket) continue;
      totals[bucket.id].fee += agreementFee(a, claim);
      totals[bucket.id].count += 1;
    }

    const grand = Object.values(totals).reduce((s, t) => s + t.fee, 0);
    return { buckets: totals, total: grand };
  }, [claims, agreements]);

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
        <div>
          <h2 className="font-display text-xl flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-success" /> Potential fee income
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Estimated fees from your active agreements, by claim status.
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] tracking-widest uppercase text-muted-foreground">Total potential</div>
          <div className="font-display text-3xl mt-0.5">{formatCurrency(total)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {STATUS_BUCKETS.map((b) => {
          const Icon = b.icon;
          const t = buckets[b.id];
          const pct = total > 0 ? Math.round((t.fee / total) * 100) : 0;
          return (
            <div key={b.id} className="rounded-xl border border-border p-4 bg-muted/20">
              <div className="flex items-center justify-between gap-2">
                <div className={`flex items-center gap-1.5 text-[11px] tracking-widest uppercase ${b.tone}`}>
                  <Icon className="w-3.5 h-3.5" /> {b.label}
                </div>
                <span className="text-[10px] text-muted-foreground tabular-nums">{t.count} agr.</span>
              </div>
              <div className="font-display text-2xl mt-2 tabular-nums">{formatCurrency(t.fee)}</div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden mt-3">
                <div className={`h-full ${b.bar}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="text-[10px] text-muted-foreground mt-1">{pct}% of total</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}