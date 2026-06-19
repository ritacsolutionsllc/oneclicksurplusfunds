import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { subWeeks, startOfWeek, endOfWeek, isWithinInterval, parseISO, format } from 'date-fns';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, CartesianGrid,
} from 'recharts';
import { TrendingUp, ArrowRight } from 'lucide-react';

// Build 8-week rolling window of stage movements and conversion rate
function buildWeeklyData(claims) {
  const now = new Date();
  const weeks = [];

  for (let i = 7; i >= 0; i--) {
    const anchor = subWeeks(now, i);
    const start = startOfWeek(anchor, { weekStartsOn: 1 });
    const end = endOfWeek(anchor, { weekStartsOn: 1 });
    const label = format(start, 'MMM d');

    const inInterval = (dateStr) => {
      if (!dateStr) return false;
      try { return isWithinInterval(parseISO(dateStr), { start, end }); } catch { return false; }
    };

    const opened = claims.filter(c => inInterval(c.created_date)).length;
    const submitted = claims.filter(c => inInterval(c.filed_date)).length;
    const paid = claims.filter(c => inInterval(c.paid_date)).length;
    // Conversion rate: paid / opened (this week) — show as %
    const convRate = opened > 0 ? Math.round((paid / opened) * 100) : 0;

    weeks.push({ label, opened, submitted, paid, convRate });
  }
  return weeks;
}

// Funnel totals: all-time lead → claim → submitted → paid
function funnelStats(claims) {
  const total = claims.length;
  const submitted = claims.filter(c => ['submitted', 'county_review', 'county_info_requested', 'approved', 'payment_pending', 'paid'].includes(c.claim_stage) || c.status === 'submitted').length;
  const paid = claims.filter(c => c.status === 'paid' || c.claim_stage === 'paid').length;
  return { total, submitted, paid };
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2.5 text-xs shadow-lg space-y-1">
      <div className="font-semibold text-foreground mb-1">Week of {label}</div>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">{p.name}</span>
          <span className="font-medium" style={{ color: p.color }}>{p.name === 'Conv. rate' ? `${p.value}%` : p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function WeeklyPipelineChart({ claims = [] }) {
  const weeklyData = useMemo(() => buildWeeklyData(claims), [claims]);
  const funnel = useMemo(() => funnelStats(claims), [claims]);

  const convRate = funnel.total > 0 ? ((funnel.paid / funnel.total) * 100).toFixed(1) : '0';
  const submitRate = funnel.total > 0 ? ((funnel.submitted / funnel.total) * 100).toFixed(1) : '0';

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="font-display text-xl">Weekly pipeline throughput</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Claims opened, submitted, and paid over the last 8 weeks.</p>
        </div>
        {/* All-time funnel summary pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-info-soft border border-info-soft text-xs">
            <span className="font-semibold text-info">{funnel.total}</span>
            <span className="text-muted-foreground">Total claims</span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning-soft border border-warning-soft text-xs">
            <span className="font-semibold text-warning">{funnel.submitted}</span>
            <span className="text-muted-foreground">Submitted ({submitRate}%)</span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-soft border border-success-soft text-xs">
            <span className="font-semibold text-success">{funnel.paid}</span>
            <span className="text-muted-foreground">Paid ({convRate}%)</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={weeklyData} margin={{ top: 0, right: 16, left: -20, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
          <Bar dataKey="opened" name="Opened" fill="hsl(var(--status-info))" radius={[3, 3, 0, 0]} />
          <Bar dataKey="submitted" name="Submitted" fill="hsl(var(--status-warning))" radius={[3, 3, 0, 0]} />
          <Bar dataKey="paid" name="Paid" fill="hsl(var(--status-success))" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      {/* Conversion rate line — overlaid as a separate small chart */}
      <div className="mt-5 pt-4 border-t border-border">
        <p className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">Weekly conversion rate (paid / opened)</p>
        <ResponsiveContainer width="100%" height={60}>
          <LineChart data={weeklyData} margin={{ top: 4, right: 16, left: -20, bottom: 0 }}>
            <XAxis dataKey="label" hide />
            <YAxis domain={[0, 100]} hide />
            <Tooltip
              content={({ active, payload, label }) =>
                active && payload?.length
                  ? <div className="bg-card border border-border rounded px-2 py-1 text-xs">{label}: <strong>{payload[0].value}%</strong></div>
                  : null
              }
            />
            <Line
              type="monotone"
              dataKey="convRate"
              name="Conv. rate"
              stroke="hsl(var(--status-success))"
              strokeWidth={2}
              dot={{ r: 3, fill: 'hsl(var(--status-success))' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}