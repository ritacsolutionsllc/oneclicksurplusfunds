import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trophy, Search, ArrowUpDown } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';
import { cn } from '@/lib/utils';

const SORTS = {
  recovered: (a, b) => b.recovered_amount - a.recovered_amount,
  success: (a, b) => (b.success_rate ?? -1) - (a.success_rate ?? -1),
  volume: (a, b) => b.total - a.total,
};

export default function CountySuccessTable({ rows }) {
  const [q, setQ] = useState('');
  const [sortKey, setSortKey] = useState('recovered');

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    const list = qLower
      ? rows.filter((r) => `${r.county_name} ${r.state}`.toLowerCase().includes(qLower))
      : rows;
    return [...list].sort(SORTS[sortKey]);
  }, [rows, q, sortKey]);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h2 className="font-display text-xl flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent" />
            Success rate by county
          </h2>
          <p className="text-sm text-muted-foreground">
            Identify your most profitable areas. Rate = paid ÷ (paid + lost).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter county…" className="pl-8 h-9 w-44" />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-14 text-center text-sm text-muted-foreground">
          {rows.length === 0 ? 'No claims yet — county stats will appear as you log claims.' : 'No counties match that filter.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                <th className="text-left py-2 pr-3 font-medium">County</th>
                <SortTh label="Success rate" active={sortKey === 'success'} onClick={() => setSortKey('success')} />
                <SortTh label="Recovered" active={sortKey === 'recovered'} onClick={() => setSortKey('recovered')} />
                <th className="text-right py-2 px-3 font-medium">Paid</th>
                <th className="text-right py-2 px-3 font-medium">Lost</th>
                <th className="text-right py-2 px-3 font-medium">In&nbsp;progress</th>
                <SortTh label="Total claims" active={sortKey === 'volume'} onClick={() => setSortKey('volume')} />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.key} className="border-b border-border/60 hover:bg-muted/40 transition-colors">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium">{r.county_name}</div>
                    {r.state && <div className="text-xs text-muted-foreground">{r.state}</div>}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <SuccessPill rate={r.success_rate} decided={r.decided} />
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-success">
                    {r.recovered_amount > 0 ? formatCurrency(r.recovered_amount) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right">{r.paid}</td>
                  <td className="py-2.5 px-3 text-right text-muted-foreground">{r.closed_lost}</td>
                  <td className="py-2.5 px-3 text-right text-muted-foreground">{r.in_progress}</td>
                  <td className="py-2.5 px-3 text-right">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function SortTh({ label, active, onClick }) {
  return (
    <th className="text-right py-2 px-3 font-medium">
      <button
        onClick={onClick}
        className={cn(
          'inline-flex items-center gap-1 hover:text-foreground transition-colors',
          active && 'text-foreground'
        )}
      >
        {label}
        <ArrowUpDown className="w-3 h-3 opacity-60" />
      </button>
    </th>
  );
}

function SuccessPill({ rate, decided }) {
  if (rate == null) {
    return <span className="text-xs text-muted-foreground">No decided claims</span>;
  }
  const tone =
    rate >= 70 ? 'bg-success-soft text-success border-success-soft' :
    rate >= 40 ? 'bg-warning-soft text-warning border-warning-soft' :
                 'bg-critical-soft text-critical border-critical-soft';
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs font-medium', tone)}>
      {rate}%
      <span className="text-[10px] opacity-70">({decided})</span>
    </span>
  );
}