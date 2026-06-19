import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { format, startOfMonth, subMonths, isSameMonth } from 'date-fns';
import { TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';

const WINDOWS = [
  { label: '6 mo', months: 6 },
  { label: '12 mo', months: 12 },
  { label: 'All time', months: 0 },
];

function buildMonthlyData(claims, windowMonths) {
  const now = new Date();
  const paidClaims = claims.filter(c => c.status === 'paid' && c.updated_date);

  // Determine date range
  const earliest = paidClaims.length
    ? new Date(Math.min(...paidClaims.map(c => new Date(c.updated_date))))
    : subMonths(now, 6);

  const startDate = windowMonths > 0 ? subMonths(now, windowMonths - 1) : earliest;

  // Build month buckets
  const months = [];
  let cursor = startOfMonth(startDate);
  while (cursor <= now) {
    months.push(cursor);
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  if (months.length === 0) months.push(startOfMonth(now));

  return months.map(monthDate => {
    const monthClaims = paidClaims.filter(c => isSameMonth(new Date(c.updated_date), monthDate));
    const recovery = monthClaims.reduce((sum, c) => sum + (c.paid_amount || c.amount || 0), 0);
    // Estimate fee: use fee_percent if available, else 30% default assumption
    const fees = monthClaims.reduce((sum, c) => {
      const pct = c.fee_percent ? c.fee_percent / 100 : 0.30;
      return sum + (c.paid_amount || c.amount || 0) * pct;
    }, 0);

    return {
      month: format(monthDate, 'MMM yy'),
      recovery: Math.round(recovery),
      fees: Math.round(fees),
      count: monthClaims.length,
    };
  });
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg text-sm space-y-1.5">
      <div className="font-medium text-foreground mb-2">{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: p.color }} />
            {p.name}
          </span>
          <span className="font-semibold text-foreground">{formatCurrency(p.value)}</span>
        </div>
      ))}
      {payload[0]?.payload?.count > 0 && (
        <div className="text-[10px] text-muted-foreground pt-1 border-t border-border">
          {payload[0].payload.count} claim{payload[0].payload.count !== 1 ? 's' : ''} closed
        </div>
      )}
    </div>
  );
};

export default function RecoveryVsFeesChart({ claims }) {
  const [window, setWindow] = useState(6);

  const data = useMemo(() => buildMonthlyData(claims, window), [claims, window]);

  const totals = useMemo(() => ({
    recovery: data.reduce((s, d) => s + d.recovery, 0),
    fees: data.reduce((s, d) => s + d.fees, 0),
    claims: data.reduce((s, d) => s + d.count, 0),
  }), [data]);

  const hasData = totals.claims > 0;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-2xl flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Recovery vs. Fees Earned
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Monthly surplus recovered compared to your estimated fees — track if your strategy is paying off.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
          {WINDOWS.map(w => (
            <button
              key={w.months}
              onClick={() => setWindow(w.months)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                window === w.months
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Total recovered</div>
          <div className="font-display text-2xl mt-1">{formatCurrency(totals.recovery)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Fees earned</div>
          <div className="font-display text-2xl mt-1 text-success">{formatCurrency(totals.fees)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Claims closed</div>
          <div className="font-display text-2xl mt-1">{totals.claims}</div>
        </Card>
      </div>

      <Card className="p-5">
        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground text-sm gap-2">
            <TrendingUp className="w-8 h-8 opacity-30" />
            <span>No paid claims in this window yet — close your first claim to see the chart.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={v => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                iconType="square"
                iconSize={10}
                wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
              />
              <Bar
                dataKey="recovery"
                name="Surplus Recovered"
                fill="hsl(var(--primary))"
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
              />
              <Line
                dataKey="fees"
                name="Fees Earned"
                stroke="hsl(var(--status-success))"
                strokeWidth={2.5}
                dot={{ r: 4, fill: 'hsl(var(--status-success))' }}
                type="monotone"
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
        {hasData && (
          <p className="text-[11px] text-muted-foreground mt-3 text-center">
            Fee estimates use the <code className="text-foreground">fee_percent</code> on each claim, or 30% as a default if not set.
          </p>
        )}
      </Card>
    </section>
  );
}