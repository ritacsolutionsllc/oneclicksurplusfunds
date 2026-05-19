import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/lib/plan';
import { DollarSign, Briefcase, Phone, FileCheck, Send, CheckCircle2 } from 'lucide-react';

const STATUS_CARDS = [
  { id: 'open', title: 'New', icon: Briefcase, color: 'text-muted-foreground' },
  { id: 'in_progress', title: 'Contacted', icon: Phone, color: 'text-blue-600' },
  { id: 'submitted', title: 'Signed', icon: FileCheck, color: 'text-purple-600' },
  { id: 'paid', title: 'Paid', icon: CheckCircle2, color: 'text-green-600' },
];

export default function WorkspaceSummary({ claims }) {
  const stats = useMemo(() => {
    const recovered = claims
      .filter((c) => c.status === 'paid')
      .reduce((sum, c) => sum + (c.paid_amount || c.amount || 0), 0);

    const counts = {};
    for (const c of claims) {
      counts[c.status] = (counts[c.status] || 0) + 1;
    }

    return { recovered, counts };
  }, [claims]);

  return (
    <section>
      <h2 className="font-display text-2xl mb-5">Summary</h2>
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
    </section>
  );
}