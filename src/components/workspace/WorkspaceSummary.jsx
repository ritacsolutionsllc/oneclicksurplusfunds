import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/lib/plan';
import { getClaimProgress } from '@/lib/claimProgress';
import { DollarSign, Briefcase, Phone, FileCheck, CheckCircle2, FileSignature } from 'lucide-react';

const STATUS_CARDS = [
  { id: 'open', title: 'New', icon: Briefcase, color: 'text-muted-foreground' },
  { id: 'in_progress', title: 'Contacted', icon: Phone, color: 'text-blue-600' },
  { id: 'submitted', title: 'Signed', icon: FileCheck, color: 'text-purple-600' },
  { id: 'paid', title: 'Paid', icon: CheckCircle2, color: 'text-green-600' },
];

export default function WorkspaceSummary({ claims }) {
  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements', 'all'],
    queryFn: () => base44.entities.Agreement.list('-created_date', 500),
  });

  const stats = useMemo(() => {
    const recovered = claims
      .filter((c) => c.status === 'paid')
      .reduce((sum, c) => sum + (c.paid_amount || c.amount || 0), 0);

    const counts = {};
    for (const c of claims) {
      counts[c.status] = (counts[c.status] || 0) + 1;
    }

    // Progress: average percent across non-paid claims, plus signed count
    const inFlight = claims.filter((c) => c.status !== 'paid' && c.status !== 'closed' && c.status !== 'rejected');
    let totalPercent = 0;
    let signedCount = 0;
    for (const c of inFlight) {
      const claimAgreements = agreements.filter((a) => a.claim_id === c.id);
      const { percent } = getClaimProgress(c, claimAgreements);
      totalPercent += percent;
      if (claimAgreements.some((a) => a.status === 'signed')) signedCount++;
    }
    const avgPercent = inFlight.length ? Math.round(totalPercent / inFlight.length) : 0;

    return { recovered, counts, avgPercent, signedCount, inFlightCount: inFlight.length };
  }, [claims, agreements]);

  return (
    <section className="space-y-5">
      <h2 className="font-display text-2xl">Summary</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-5 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary-foreground/80">
            <DollarSign className="w-3.5 h-3.5" /> Total recovered
          </div>
          <div className="font-display text-3xl mt-2 leading-none">
            {formatCurrency(stats.recovered)}
          </div>
          <div className="text-xs text-primary-foreground/70 mt-2">
            {stats.counts.paid || 0} paid {stats.counts.paid === 1 ? 'claim' : 'claims'}
          </div>
        </Card>

        {STATUS_CARDS.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.id} className="p-5">
              <div className={`flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground`}>
                <Icon className={`w-3.5 h-3.5 ${s.color}`} /> {s.title}
              </div>
              <div className="font-display text-3xl mt-2 leading-none">
                {stats.counts[s.id] || 0}
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                {(stats.counts[s.id] || 0) === 1 ? 'claim' : 'claims'}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Signing & documentation progress */}
      <Card className="p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
              <FileSignature className="w-3.5 h-3.5 text-accent" /> Signing & documentation
            </div>
            <div className="mt-2">
              <span className="font-display text-3xl leading-none">{stats.avgPercent}%</span>
              <span className="text-sm text-muted-foreground ml-2">
                avg progress across {stats.inFlightCount} active {stats.inFlightCount === 1 ? 'claim' : 'claims'}
              </span>
            </div>
            <div className="text-xs text-muted-foreground mt-2">
              {stats.signedCount} {stats.signedCount === 1 ? 'agreement' : 'agreements'} signed
            </div>
          </div>
          <div className="flex-1 min-w-[200px] max-w-md">
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${stats.avgPercent}%` }}
              />
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}