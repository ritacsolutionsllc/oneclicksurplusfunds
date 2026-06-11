import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { formatCurrency, ACTIVE_CLAIM_STATUSES } from '@/lib/plan';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { subDays, isAfter, format, startOfWeek } from 'date-fns';
import { DollarSign, Activity, Percent } from 'lucide-react';

// 30-day business performance: recovered $, active claims, conversion rate, weekly chart.
export default function ThirtyDayMetrics({ claims }) {
  const m = useMemo(() => {
    const cutoff = subDays(new Date(), 30);

    const paidIn30 = claims.filter((c) => c.paid_date && isAfter(new Date(c.paid_date), cutoff));
    const recovered = paidIn30.reduce((s, c) => s + (c.paid_amount || c.amount || 0), 0);

    const active = claims.filter((c) =>
      ACTIVE_CLAIM_STATUSES.includes(c.status) ||
      ['intake', 'researching', 'outreach', 'packet_prep', 'submitted', 'awaiting_response', 'approved'].includes(c.claim_stage)
    );

    const createdIn30 = claims.filter((c) => c.created_date && isAfter(new Date(c.created_date), cutoff));
    const wonIn30 = paidIn30.length;
    const conversionRate = createdIn30.length > 0
      ? Math.round((wonIn30 / createdIn30.length) * 100)
      : null;

    // Weekly buckets for the chart (last ~5 weeks)
    const weeks = {};
    for (let i = 4; i >= 0; i--) {
      const wk = startOfWeek(subDays(new Date(), i * 7));
      weeks[format(wk, 'MMM d')] = { week: format(wk, 'MMM d'), recovered: 0, newClaims: 0 };
    }
    claims.forEach((c) => {
      if (c.paid_date) {
        const key = format(startOfWeek(new Date(c.paid_date)), 'MMM d');
        if (weeks[key]) weeks[key].recovered += c.paid_amount || c.amount || 0;
      }
      if (c.created_date) {
        const key = format(startOfWeek(new Date(c.created_date)), 'MMM d');
        if (weeks[key]) weeks[key].newClaims += 1;
      }
    });

    return { recovered, paidCount: paidIn30.length, activeCount: active.length, conversionRate, chartData: Object.values(weeks) };
  }, [claims]);

  return (
    <div>
      <h2 className="font-display text-2xl mb-5">Last 30 days</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <MetricTile
          icon={DollarSign}
          label="Recovered"
          value={formatCurrency(m.recovered)}
          sub={`${m.paidCount} claim${m.paidCount === 1 ? '' : 's'} paid`}
          accent="text-success bg-success-soft"
        />
        <MetricTile
          icon={Activity}
          label="Active claims"
          value={m.activeCount}
          sub="currently in pipeline"
          accent="text-info bg-info-soft"
        />
        <MetricTile
          icon={Percent}
          label="Conversion rate"
          value={m.conversionRate != null ? `${m.conversionRate}%` : '—'}
          sub="new claims → paid (30d)"
          accent="text-status-new bg-new-soft"
        />
      </div>

      <Card className="p-5">
        <div className="text-sm font-medium mb-4">Weekly recovered & new claims</div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={m.chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={48} />
              <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={28} />
              <Tooltip
                formatter={(value, name) => name === 'Recovered' ? [formatCurrency(value), name] : [value, name]}
                contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12 }}
              />
              <Bar yAxisId="left" dataKey="recovered" name="Recovered" fill="hsl(var(--status-success))" radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Bar yAxisId="right" dataKey="newClaims" name="New claims" fill="hsl(var(--status-info))" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

function MetricTile({ icon: Icon, label, value, sub, accent }) {
  return (
    <Card className="p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${accent}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
        <div className="font-display text-2xl mt-0.5">{value}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
      </div>
    </Card>
  );
}