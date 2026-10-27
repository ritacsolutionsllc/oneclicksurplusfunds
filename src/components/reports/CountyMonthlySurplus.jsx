import React, { useMemo, useState } from 'react';
import { subMonths, format } from 'date-fns';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/plan';

const isPaid = (c) => c.status === 'paid' || c.claim_stage === 'paid';

function build(claims) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => format(subMonths(now, 5 - i), 'yyyy-MM'));
  const map = {};
  const add = (c, key, metric, amt) => {
    if (!months.includes(key)) return;
    const name = c.county_name ? `${c.county_name}${c.state ? `, ${c.state}` : ''}` : 'Unknown county';
    map[name] = map[name] || { name, identified: {}, claimed: {} };
    map[name][metric][key] = (map[name][metric][key] || 0) + amt;
  };
  claims.forEach((c) => {
    add(c, (c.created_date || '').slice(0, 7), 'identified', Number(c.amount) || 0);
    if (isPaid(c)) {
      const paid = Number(c.amount_received ?? c.approved_amount ?? c.amount) || 0;
      add(c, (c.paid_date || c.updated_date || '').slice(0, 7), 'claimed', paid);
    }
  });
  return { months, rows: Object.values(map) };
}

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

export default function CountyMonthlySurplus({ claims }) {
  const [metric, setMetric] = useState('identified');
  const { months, rows } = useMemo(() => build(claims), [claims]);
  const sorted = [...rows].sort((a, b) => sum(b[metric]) - sum(a[metric]));
  const monthTotal = (m) => sorted.reduce((a, r) => a + (r[metric][m] || 0), 0);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-xl">Surplus by county and month</h2>
          <p className="text-sm text-muted-foreground">Last 6 months. Identified = estimated surplus on claims added; Claimed = amounts paid out.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={metric === 'identified' ? 'default' : 'outline'} onClick={() => setMetric('identified')}>Identified</Button>
          <Button size="sm" variant={metric === 'claimed' ? 'default' : 'outline'} onClick={() => setMetric('claimed')}>Claimed</Button>
        </div>
      </div>
      {sorted.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">No claims in the last 6 months yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b">
                <th className="py-2 pr-4">County</th>
                {months.map((m) => <th key={m} className="py-2 px-2 text-right">{format(new Date(`${m}-01T00:00:00`), 'MMM yy')}</th>)}
                <th className="py-2 pl-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.name} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-medium whitespace-nowrap">{r.name}</td>
                  {months.map((m) => <td key={m} className="py-2 px-2 text-right tabular-nums">{r[metric][m] ? formatCurrency(r[metric][m]) : '—'}</td>)}
                  <td className="py-2 pl-2 text-right font-semibold tabular-nums">{formatCurrency(sum(r[metric]))}</td>
                </tr>
              ))}
              <tr className="bg-muted/50 font-semibold">
                <td className="py-2 pr-4">All counties</td>
                {months.map((m) => <td key={m} className="py-2 px-2 text-right tabular-nums">{formatCurrency(monthTotal(m))}</td>)}
                <td className="py-2 pl-2 text-right tabular-nums">{formatCurrency(sorted.reduce((a, r) => a + sum(r[metric]), 0))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}