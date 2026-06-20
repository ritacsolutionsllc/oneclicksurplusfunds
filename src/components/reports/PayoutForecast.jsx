import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { addDays, format, parseISO, differenceInDays } from 'date-fns';
import { CalendarClock, DollarSign, TrendingUp } from 'lucide-react';

// Days remaining in each stage before expected payout based on industry averages
const STAGE_DAYS_TO_PAYOUT = {
  new_intake:             160,
  claimant_qualified:     145,
  county_selected:        130,
  requirements_generated: 115,
  docs_in_progress:       100,
  docs_ready:              85,
  packet_generated:        75,
  sent_for_signature:      65,
  ready_to_submit:         55,
  submitted_to_county:     45,
  county_review:           35,
  county_info_requested:   50,
  approved:                20,
  payment_pending:          7,
  // terminal
  paid: 0, closed: 0, denied: 0, expired: 0,
};

function getDaysToClose(claim) {
  const stage = claim.claim_stage || claim.status || 'new_intake';
  return STAGE_DAYS_TO_PAYOUT[stage] ?? 120;
}

function getProjectedDate(claim) {
  const days = getDaysToClose(claim);
  if (days === 0) return null;
  return addDays(new Date(), days);
}

function groupByMonth(claims) {
  const buckets = {};
  claims.forEach(c => {
    const proj = getProjectedDate(c);
    if (!proj) return;
    const key = format(proj, 'yyyy-MM');
    if (!buckets[key]) buckets[key] = { month: key, label: format(proj, 'MMM yy'), amount: 0, count: 0 };
    buckets[key].amount += Number(c.amount) || 0;
    buckets[key].count += 1;
  });
  // Sort and keep next 12 months
  return Object.values(buckets)
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(0, 12);
}

const ACTIVE_STAGES = new Set([
  'new_intake','claimant_qualified','county_selected','requirements_generated',
  'docs_in_progress','docs_ready','packet_generated','sent_for_signature',
  'ready_to_submit','submitted_to_county','county_review','county_info_requested',
  'approved','payment_pending',
]);
function isActive(c) { return ACTIVE_STAGES.has(c.claim_stage) || ['open','in_progress','submitted'].includes(c.status); }

function fmt(n) {
  if (!n) return '$0';
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(0)}K`;
  return `$${Math.round(n).toLocaleString()}`;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg p-3 text-xs shadow-lg">
      <div className="font-semibold mb-1">{label}</div>
      <div className="text-success">{fmt(payload[0]?.value)} projected</div>
      <div className="text-muted-foreground">{payload[0]?.payload?.count} claim{payload[0]?.payload?.count !== 1 ? 's' : ''}</div>
    </div>
  );
};

export default function PayoutForecast({ claims }) {
  const active = useMemo(() => claims.filter(isActive), [claims]);
  const forecast = useMemo(() => groupByMonth(active), [active]);

  const totalForecast = useMemo(() => active.reduce((s, c) => s + (Number(c.amount) || 0), 0), [active]);
  const next30 = useMemo(() => active.filter(c => getDaysToClose(c) <= 30), [active]);
  const next90 = useMemo(() => active.filter(c => getDaysToClose(c) <= 90), [active]);
  const next30Value = next30.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const next90Value = next90.reduce((s, c) => s + (Number(c.amount) || 0), 0);

  // Per-claim timeline rows — soonest first
  const claimRows = useMemo(() => {
    return active
      .map(c => ({ ...c, projectedDate: getProjectedDate(c), daysLeft: getDaysToClose(c) }))
      .filter(c => c.projectedDate)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 20);
  }, [active]);

  const urgencyColor = (days) => {
    if (days <= 30) return 'text-success';
    if (days <= 60) return 'text-warning';
    return 'text-muted-foreground';
  };
  const urgencyBar = (days) => {
    if (days <= 30) return 'bg-success';
    if (days <= 90) return 'bg-warning';
    return 'bg-primary';
  };
  const maxDays = Math.max(...claimRows.map(c => c.daysLeft), 1);

  if (active.length === 0) {
    return (
      <Card className="p-10 text-center text-muted-foreground">
        <CalendarClock className="w-8 h-8 mx-auto mb-3 opacity-30" />
        <div className="font-medium">No active claims to forecast</div>
        <p className="text-sm mt-1">Add active claims to see projected payout timelines.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-[11px] uppercase tracking-widest text-muted-foreground">Total Pipeline</span>
          </div>
          <div className="font-display text-3xl text-primary">{fmt(totalForecast)}</div>
          <div className="text-xs text-muted-foreground mt-1">{active.length} active claims</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <CalendarClock className="w-4 h-4 text-success" />
            <span className="text-[11px] uppercase tracking-widest text-muted-foreground">Closing in 30 days</span>
          </div>
          <div className="font-display text-3xl text-success">{fmt(next30Value)}</div>
          <div className="text-xs text-muted-foreground mt-1">{next30.length} claim{next30.length !== 1 ? 's' : ''}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-warning" />
            <span className="text-[11px] uppercase tracking-widest text-muted-foreground">Closing in 90 days</span>
          </div>
          <div className="font-display text-3xl text-warning">{fmt(next90Value)}</div>
          <div className="text-xs text-muted-foreground mt-1">{next90.length} claim{next90.length !== 1 ? 's' : ''}</div>
        </Card>
      </div>

      {/* Monthly forecast chart */}
      {forecast.length > 0 && (
        <Card className="p-5">
          <div className="font-semibold mb-1">Projected Monthly Payouts</div>
          <p className="text-xs text-muted-foreground mb-4">
            Estimated payout timing based on each claim's current stage. Stage averages used where no hard deadline is set.
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={forecast} barSize={36}>
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={fmt} width={60} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                {forecast.map((entry, i) => (
                  <Cell key={i} fill={i === 0 ? 'hsl(152,65%,42%)' : i === 1 ? 'hsl(38,90%,55%)' : 'hsl(222,85%,62%)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Per-claim timeline */}
      <Card className="p-5">
        <div className="font-semibold mb-1">Claim-by-Claim Forecast</div>
        <p className="text-xs text-muted-foreground mb-4">
          Sorted by projected close date — soonest first. Estimates based on current stage velocity.
        </p>
        <div className="space-y-3">
          {claimRows.map(c => (
            <div key={c.id} className="flex items-center gap-3">
              <div className="w-44 min-w-[176px]">
                <div className="text-sm font-medium truncate">{c.owner_name || '—'}</div>
                <div className="text-[10px] text-muted-foreground truncate">{c.county_name}, {c.state}</div>
              </div>
              <div className="flex-1">
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${urgencyBar(c.daysLeft)}`}
                    style={{ width: `${Math.max(4, 100 - (c.daysLeft / maxDays) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="w-28 text-right">
                <div className={`text-xs font-semibold ${urgencyColor(c.daysLeft)}`}>
                  ~{c.daysLeft}d
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {format(c.projectedDate, 'MMM d, yyyy')}
                </div>
              </div>
              <div className="w-20 text-right text-xs font-medium text-muted-foreground">
                {c.amount ? fmt(c.amount) : '—'}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground mt-4 border-t border-border pt-3">
          ⚠ Projections are estimates based on stage averages. Actual timing varies by county processing speed.
        </p>
      </Card>
    </div>
  );
}