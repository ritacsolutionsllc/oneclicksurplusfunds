import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/plan';
import { buildCountyStats } from '@/lib/reportingMetrics';
import { Search, TrendingUp, Map, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

const SORTS = {
  success: (a, b) => (b.success_rate ?? -1) - (a.success_rate ?? -1),
  recovered: (a, b) => b.recovered_amount - a.recovered_amount,
  volume: (a, b) => b.total - a.total,
  pipeline: (a, b) => b.pipeline_amount - a.pipeline_amount,
};

function SuccessBar({ rate }) {
  if (rate == null) return <span className="text-xs text-muted-foreground italic">No data</span>;
  const color = rate >= 70 ? 'bg-success' : rate >= 40 ? 'bg-warning' : 'bg-critical';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden max-w-[80px]">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${rate}%` }} />
      </div>
      <span className={cn('text-xs font-semibold tabular-nums', rate >= 70 ? 'text-success' : rate >= 40 ? 'text-warning' : 'text-critical')}>
        {rate}%
      </span>
    </div>
  );
}

export default function CountyPerformanceView({ claims }) {
  const [q, setQ] = useState('');
  const [sortKey, setSortKey] = useState('recovered');

  const allRows = useMemo(() => buildCountyStats(claims), [claims]);

  const filtered = useMemo(() => {
    const qLow = q.trim().toLowerCase();
    const rows = qLow ? allRows.filter(r => `${r.county_name} ${r.state}`.toLowerCase().includes(qLow)) : allRows;
    return [...rows].sort(SORTS[sortKey]);
  }, [allRows, q, sortKey]);

  // Top 10 by recovered for bar chart
  const chartData = useMemo(() =>
    [...allRows].sort(SORTS.recovered).slice(0, 10).map(r => ({
      name: r.county_name.length > 12 ? r.county_name.slice(0, 12) + '…' : r.county_name,
      recovered: r.recovered_amount,
      pipeline: r.pipeline_amount,
      rate: r.success_rate ?? 0,
    })),
  [allRows]);

  const topCounty = filtered[0];

  if (allRows.length === 0) {
    return (
      <Card className="p-16 text-center">
        <Map className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
        <h3 className="font-display text-xl">No county data yet</h3>
        <p className="text-sm text-muted-foreground mt-1">County stats will appear as you log and resolve claims.</p>
      </Card>
    );
  }

  const cols = [
    { key: 'success', label: 'Success Rate' },
    { key: 'recovered', label: 'Recovered' },
    { key: 'volume', label: 'Total Claims' },
    { key: 'pipeline', label: 'Pipeline' },
  ];

  return (
    <div className="space-y-6">
      {/* Summary stat chips */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatChip label="Counties tracked" value={allRows.length} icon={Map} tone="info" />
        <StatChip label="Best success rate" value={topCounty?.success_rate != null ? `${topCounty.success_rate}%` : '—'} sub={topCounty?.county_name} icon={Trophy} tone="success" />
        <StatChip label="Most recovered" value={formatCurrency(allRows.reduce((s, r) => s + r.recovered_amount, 0))} icon={TrendingUp} tone="success" />
        <StatChip label="Total in pipeline" value={formatCurrency(allRows.reduce((s, r) => s + r.pipeline_amount, 0))} icon={TrendingUp} tone="info" />
      </div>

      {/* Bar chart — top 10 by recovered */}
      {chartData.some(d => d.recovered > 0 || d.pipeline > 0) && (
        <Card className="p-5">
          <h3 className="font-display text-lg mb-4">Top 10 counties — recovered vs pipeline</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barGap={2}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => v >= 1000 ? `$${(v/1000).toFixed(0)}k` : `$${v}`} tick={{ fontSize: 11 }} width={52} />
              <Tooltip
                formatter={(v, name) => [formatCurrency(v), name === 'recovered' ? 'Recovered' : 'Pipeline']}
                contentStyle={{ fontSize: 12 }}
              />
              <Bar dataKey="recovered" fill="hsl(var(--status-success))" radius={[4,4,0,0]} name="recovered" />
              <Bar dataKey="pipeline" fill="hsl(var(--status-info) / 0.5)" radius={[4,4,0,0]} name="pipeline" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Full sortable table */}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <h3 className="font-display text-xl flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent" /> County performance breakdown
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            {cols.map(c => (
              <button
                key={c.key}
                onClick={() => setSortKey(c.key)}
                className={cn(
                  'text-xs px-3 py-1.5 rounded-full border transition-colors',
                  sortKey === c.key ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:text-foreground'
                )}
              >
                {c.label}
              </button>
            ))}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input aria-label="Search counties" value={q} onChange={e => setQ(e.target.value)} placeholder="Search county…" className="pl-8 h-8 w-36 text-xs" />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No counties match that search.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <th className="text-left py-2 pr-4 font-medium">County</th>
                  <th className="text-left py-2 px-3 font-medium min-w-[120px]">Success Rate</th>
                  <th className="text-right py-2 px-3 font-medium">Recovered</th>
                  <th className="text-right py-2 px-3 font-medium">Pipeline</th>
                  <th className="text-right py-2 px-3 font-medium">Paid</th>
                  <th className="text-right py-2 px-3 font-medium">In Progress</th>
                  <th className="text-right py-2 px-3 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={r.key} className={cn('border-b border-border/60 hover:bg-muted/40 transition-colors', i === 0 && sortKey === 'recovered' && 'bg-success-soft/30')}>
                    <td className="py-3 pr-4">
                      <div className="font-medium">{r.county_name}</div>
                      {r.state && <div className="text-xs text-muted-foreground">{r.state}</div>}
                    </td>
                    <td className="py-3 px-3"><SuccessBar rate={r.success_rate} /></td>
                    <td className="py-3 px-3 text-right font-medium text-success">
                      {r.recovered_amount > 0 ? formatCurrency(r.recovered_amount) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-muted-foreground">
                      {r.pipeline_amount > 0 ? formatCurrency(r.pipeline_amount) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right">{r.paid}</td>
                    <td className="py-3 px-3 text-right text-muted-foreground">{r.in_progress}</td>
                    <td className="py-3 px-3 text-right font-medium">{r.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function StatChip({ label, value, sub, icon: Icon, tone }) { // eslint-disable-line no-unused-vars
  const toneMap = {
    success: 'text-success bg-success-soft',
    info: 'text-info bg-info-soft',
  };
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', toneMap[tone])}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="font-display text-xl leading-tight truncate">{value}</div>
        {sub && <div className="text-xs text-muted-foreground truncate">{sub}</div>}
      </div>
    </Card>
  );
}