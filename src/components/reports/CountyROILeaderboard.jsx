import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Trophy, Award, Medal } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';

export default function CountyROILeaderboard({ rows }) {
  // Only show counties with at least 2 paid claims for statistical meaning.
  const ranked = useMemo(() => {
    return [...rows]
      .filter((r) => r.paid >= 1)
      .sort((a, b) => {
        // ROI = recovered_amount, tiebreak success_rate
        if (b.recovered_amount !== a.recovered_amount) return b.recovered_amount - a.recovered_amount;
        return (b.success_rate ?? 0) - (a.success_rate ?? 0);
      })
      .slice(0, 5);
  }, [rows]);

  if (ranked.length === 0) {
    return (
      <Card className="p-5">
        <h2 className="font-display text-xl flex items-center gap-2 mb-2">
          <Trophy className="w-5 h-5 text-accent" />
          Your top counties
        </h2>
        <p className="text-sm text-muted-foreground">
          Once you have paid claims, your most profitable counties will rank here.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <h2 className="font-display text-xl flex items-center gap-2 mb-1">
        <Trophy className="w-5 h-5 text-accent" />
        Your top counties
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Where your time pays off best. Ranked by recovered funds.
      </p>

      <div className="space-y-2">
        {ranked.map((r, i) => (
          <LeaderRow key={r.key} rank={i + 1} row={r} />
        ))}
      </div>
    </Card>
  );
}

function LeaderRow({ rank, row }) {
  const Icon = rank === 1 ? Trophy : rank === 2 ? Award : rank === 3 ? Medal : null;
  const tone =
    rank === 1 ? 'bg-pro-soft text-pro' :
    rank === 2 ? 'bg-info-soft text-info' :
    rank === 3 ? 'bg-success-soft text-success' :
                 'bg-muted text-muted-foreground';

  return (
    <div className="flex items-center gap-3 py-2.5 px-3 rounded-lg border border-border hover:bg-muted/40 transition-colors">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${tone}`}>
        {Icon ? <Icon className="w-4 h-4" /> : rank}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{row.county_name}{row.state ? `, ${row.state}` : ''}</div>
        <div className="text-xs text-muted-foreground">
          {row.paid} paid · {row.success_rate != null ? `${row.success_rate}% success` : 'rate pending'}
        </div>
      </div>
      <div className="text-right">
        <div className="font-display text-lg text-success">{formatCurrency(row.recovered_amount)}</div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">recovered</div>
      </div>
    </div>
  );
}