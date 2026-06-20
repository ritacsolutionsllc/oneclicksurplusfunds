import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { differenceInDays, parseISO } from 'date-fns';
import { Timer, TrendingDown, TrendingUp, Minus } from 'lucide-react';

const STAGES = [
  { key: 'lead_to_docs',    label: 'Lead → Docs Ready',      from: 'created_date',  to: 'filed_date' },
  { key: 'docs_to_submit',  label: 'Docs → Submitted',       from: 'filed_date',    to: 'filed_date' },
  { key: 'submit_to_paid',  label: 'Submitted → Paid',       from: 'filed_date',    to: 'paid_date' },
  { key: 'total',           label: 'Total: Lead → Payout',   from: 'created_date',  to: 'paid_date' },
];

function safeDiff(from, to) {
  if (!from || !to) return null;
  try {
    const d = differenceInDays(parseISO(to), parseISO(from));
    return d >= 0 ? d : null;
  } catch { return null; }
}

function avg(arr) {
  const valid = arr.filter(n => n != null);
  if (!valid.length) return null;
  return Math.round(valid.reduce((s, n) => s + n, 0) / valid.length);
}

const COLORS = {
  lead_to_docs:   'hsl(222,85%,62%)',
  docs_to_submit: 'hsl(38,90%,55%)',
  submit_to_paid: 'hsl(152,65%,42%)',
  total:          'hsl(268,75%,62%)',
};

function TrendIcon({ value, benchmark }) {
  if (value == null || benchmark == null) return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
  if (value <= benchmark * 0.85) return <TrendingDown className="w-3.5 h-3.5 text-success" />;
  if (value >= benchmark * 1.15) return <TrendingUp className="w-3.5 h-3.5 text-critical" />;
  return <Minus className="w-3.5 h-3.5 text-warning" />;
}

const BENCHMARKS = { lead_to_docs: 30, docs_to_submit: 14, submit_to_paid: 90, total: 120 };

export default function RecoverySpeedChart({ claims }) {
  const paidClaims = useMemo(() => claims.filter(c => c.paid_date), [claims]);

  const stageSummaries = useMemo(() => {
    return STAGES.map(({ key, label, from, to }) => {
      const diffs = paidClaims.map(c => safeDiff(c[from], c[to]));
      const mean = avg(diffs);
      return { key, label, days: mean, count: diffs.filter(d => d != null).length };
    });
  }, [paidClaims]);

  // Per-claim scatter data for the total pipeline chart
  const claimRows = useMemo(() => {
    return paidClaims
      .map(c => ({
        name: c.owner_name || c.county_name || 'Claim',
        days: safeDiff(c.created_date, c.paid_date),
        amount: c.amount_received || c.amount || 0,
      }))
      .filter(r => r.days != null)
      .sort((a, b) => a.days - b.days)
      .slice(0, 30);
  }, [paidClaims]);

  const avgTotal = stageSummaries.find(s => s.key === 'total')?.days;

  if (paidClaims.length === 0) {
    return (
      <Card className="p-10 text-center text-muted-foreground">
        <Timer className="w-8 h-8 mx-auto mb-3 opacity-30" />
        <div className="font-medium">No paid claims yet</div>
        <p className="text-sm mt-1">Recovery speed analytics will appear once you have closed, paid claims.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stage summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stageSummaries.map(({ key, label, days, count }) => (
          <Card key={key} className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{label}</div>
              <TrendIcon value={days} benchmark={BENCHMARKS[key]} />
            </div>
            <div className="font-display text-3xl" style={{ color: COLORS[key] }}>
              {days != null ? `${days}d` : '—'}
            </div>
            <div className="text-xs text-muted-foreground mt-1">avg · {count} claims</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">benchmark ~{BENCHMARKS[key]}d</div>
          </Card>
        ))}
      </div>

      {/* Stage avg bar chart */}
      <Card className="p-5">
        <div className="font-semibold mb-1">Average days per stage</div>
        <p className="text-xs text-muted-foreground mb-4">Based on {paidClaims.length} paid claim{paidClaims.length !== 1 ? 's' : ''}. Dashed lines show benchmarks.</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={stageSummaries.filter(s => s.key !== 'total')} barSize={48} layout="vertical">
            <XAxis type="number" tick={{ fontSize: 11 }} unit="d" />
            <YAxis type="category" dataKey="label" tick={{ fontSize: 11 }} width={140} />
            <Tooltip
              formatter={(v) => [`${v} days`, 'Avg']}
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
            />
            <Bar dataKey="days" radius={[0, 6, 6, 0]}>
              {stageSummaries.filter(s => s.key !== 'total').map(s => (
                <Cell key={s.key} fill={COLORS[s.key]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Per-claim timeline bars */}
      {claimRows.length > 0 && (
        <Card className="p-5">
          <div className="font-semibold mb-1">Lead-to-payout per claim</div>
          <p className="text-xs text-muted-foreground mb-4">Each bar = one paid claim. Sorted fastest → slowest (up to 30 most recent).</p>
          <ResponsiveContainer width="100%" height={Math.max(200, claimRows.length * 24)}>
            <BarChart data={claimRows} barSize={16} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} unit="d" />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={130} />
              <Tooltip
                formatter={(v) => [`${v} days`, 'Lead → Payout']}
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
              />
              {avgTotal != null && <ReferenceLine x={avgTotal} stroke="hsl(268,75%,62%)" strokeDasharray="4 3" label={{ value: `avg ${avgTotal}d`, fontSize: 10, fill: 'hsl(268,75%,62%)' }} />}
              <Bar dataKey="days" fill="hsl(222,85%,62%)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}