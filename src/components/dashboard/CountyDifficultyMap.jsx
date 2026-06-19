import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Target, TrendingUp, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';

const TIERS = [
  { key: 'easy',   label: 'Easy',   min: 4, max: 5, color: '#22c55e', bg: 'bg-success-soft',   text: 'text-success',   border: 'border-success-soft',   desc: 'Simple mail-in process, generous deadlines, no court required.' },
  { key: 'medium', label: 'Medium', min: 2, max: 3, color: '#f59e0b', bg: 'bg-warning-soft',   text: 'text-warning',   border: 'border-warning-soft',   desc: 'Moderate complexity — may need notarization or specific forms.' },
  { key: 'hard',   label: 'Hard',   min: 1, max: 1, color: '#ef4444', bg: 'bg-critical-soft',  text: 'text-critical',  border: 'border-critical-soft',  desc: 'Court-supervised, complex process, or short deadlines.' },
];

function getTier(rating) {
  if (!rating && rating !== 0) return null;
  if (rating >= 4) return 'easy';
  if (rating >= 2) return 'medium';
  return 'hard';
}

export default function CountyDifficultyMap() {
  const [expanded, setExpanded] = useState(null);

  const { data: counties = [], isLoading } = useQuery({
    queryKey: ['counties_difficulty'],
    queryFn: () => base44.entities.County.list('rank', 500),
    staleTime: 5 * 60 * 1000,
  });

  const rated = useMemo(() => counties.filter(c => c.easy_rating), [counties]);

  const byTier = useMemo(() => {
    const m = { easy: [], medium: [], hard: [] };
    rated.forEach(c => {
      const t = getTier(c.easy_rating);
      if (t) m[t].push(c);
    });
    return m;
  }, [rated]);

  const stateChartData = useMemo(() => {
    const m = {};
    rated.forEach(c => {
      if (!c.state) return;
      if (!m[c.state]) m[c.state] = { state: c.state, easy: 0, medium: 0, hard: 0 };
      const t = getTier(c.easy_rating);
      if (t) m[c.state][t]++;
    });
    return Object.values(m).sort((a, b) => (b.easy - a.easy));
  }, [rated]);

  if (isLoading) {
    return <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">Loading county data…</div>;
  }

  if (rated.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground text-sm">
        No difficulty ratings set yet. Add <strong>easy_rating</strong> (1–5) to county records.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {TIERS.map(tier => {
          const list = byTier[tier.key] || [];
          return (
            <button
              key={tier.key}
              onClick={() => setExpanded(expanded === tier.key ? null : tier.key)}
              className={`text-left rounded-xl border p-4 transition-all hover-lift ${expanded === tier.key ? `${tier.bg} ${tier.border}` : 'bg-card border-border'}`}
            >
              <div className={`text-[10px] tracking-widest uppercase font-semibold mb-1 ${tier.text}`}>{tier.label}</div>
              <div className="font-display text-4xl text-foreground">{list.length}</div>
              <div className="text-xs text-muted-foreground mt-1">{tier.desc}</div>
              <div className={`text-xs font-medium mt-2 flex items-center gap-1 ${tier.text}`}>
                {expanded === tier.key ? <><ChevronUp className="w-3 h-3" /> Hide</>  : <><ChevronDown className="w-3 h-3" /> View counties</>}
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded county list */}
      {expanded && (
        <Card className="p-5 animate-fade-in">
          <div className="flex items-center gap-2 mb-4">
            {TIERS.find(t => t.key === expanded) && (
              <>
                <span className={`text-xs font-semibold uppercase tracking-widest ${TIERS.find(t => t.key === expanded).text}`}>
                  {TIERS.find(t => t.key === expanded).label} Counties
                </span>
                <span className="text-xs text-muted-foreground">({byTier[expanded]?.length})</span>
              </>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
            {(byTier[expanded] || []).sort((a, b) => (b.easy_rating - a.easy_rating)).map(c => (
              <div key={c.id} className="flex items-center gap-2 text-xs rounded-md bg-muted/40 px-2.5 py-1.5 border border-border">
                <span className="font-medium truncate">{c.name}, {c.state}</span>
                <span className="text-muted-foreground ml-auto shrink-0">{'★'.repeat(c.easy_rating)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Bar chart by state */}
      {stateChartData.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart className="w-4 h-4 text-muted-foreground" />
            <h3 className="font-semibold text-sm">Difficulty by State</h3>
            <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
              {TIERS.map(t => (
                <span key={t.key} className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: t.color }} />
                  {t.label}
                </span>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stateChartData.slice(0, 20)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="state" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v, name) => [v, name.charAt(0).toUpperCase() + name.slice(1)]}
              />
              <Bar dataKey="easy"   stackId="a" fill="#22c55e" radius={[0,0,0,0]} />
              <Bar dataKey="medium" stackId="a" fill="#f59e0b" />
              <Bar dataKey="hard"   stackId="a" fill="#ef4444" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Top easy picks */}
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-4 h-4 text-success" />
          <h3 className="font-semibold text-sm">Highest-Rated Counties to Target</h3>
        </div>
        <div className="space-y-2">
          {rated
            .sort((a, b) => (b.easy_rating - a.easy_rating) || ((b.population || 0) - (a.population || 0)))
            .slice(0, 8)
            .map(c => (
              <div key={c.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{c.name}, {c.state}</div>
                  {c.pro_tip && <div className="text-xs text-muted-foreground truncate">{c.pro_tip}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {c.fee_cap && <Badge variant="outline" className="text-[10px]">Cap {c.fee_cap}%</Badge>}
                  {c.deadline_days && <Badge variant="outline" className="text-[10px]">{c.deadline_days}d window</Badge>}
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={`text-xs ${i < c.easy_rating ? 'text-amber-400' : 'text-muted-foreground/30'}`}>★</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}