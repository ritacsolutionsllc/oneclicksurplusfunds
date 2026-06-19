import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Send, CheckCircle2, FileWarning, Users, TrendingUp, XCircle } from 'lucide-react';
import { getDeadlineRisk, sortByDeadlineUrgency } from '@/lib/deadlineEngine';
import { CLAIM_STAGE_LABEL } from '@/lib/claimStageLabels';
import { formatCurrency } from '@/lib/plan';
import { format } from 'date-fns';
import DeadlineBadge from './DeadlineBadge';

function StatCard({ icon: Icon, label, value, color, to }) {
  const inner = (
    <Card className="p-5 hover:border-primary/30 transition-colors">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-display font-bold">{value}</div>
          <div className="text-xs text-muted-foreground mt-1">{label}</div>
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </Card>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

export default function CrmOpsDashboard() {
  const { data: claims = [] } = useQuery({
    queryKey: ['claims'],
    queryFn: () => base44.entities.Claim.list('-updated_date', 200),
  });

  const { data: deficiencies = [] } = useQuery({
    queryKey: ['all_deficiencies'],
    queryFn: () => base44.entities.ClaimDeficiency.filter({ resolved: false }, '-created_date', 50),
  });

  const activeClaims = claims.filter(c => !['paid', 'closed', 'expired'].includes(c.claim_stage));
  const dueSoon = activeClaims.filter(c => {
    if (!c.deadline_date) return false;
    const { daysLeft } = getDeadlineRisk(c.deadline_date);
    return daysLeft !== null && daysLeft <= 30 && daysLeft >= 0;
  });
  const overdue = activeClaims.filter(c => {
    if (!c.deadline_date) return false;
    const { daysLeft } = getDeadlineRisk(c.deadline_date);
    return daysLeft !== null && daysLeft < 0;
  });
  const missingDocs = activeClaims.filter(c => (c.missing_docs_count || 0) > 0);
  const awaitingCounty = claims.filter(c => ['submitted_to_county', 'county_review'].includes(c.claim_stage));
  const deficiencyOpen = deficiencies.length;
  const approvedPending = claims.filter(c => ['approved', 'payment_pending'].includes(c.claim_stage));
  const paid = claims.filter(c => c.claim_stage === 'paid');
  const denied = claims.filter(c => c.claim_stage === 'denied');

  const stageGroups = {};
  for (const c of activeClaims) {
    const s = c.claim_stage || 'new_intake';
    stageGroups[s] = (stageGroups[s] || 0) + 1;
  }

  const urgentClaims = sortByDeadlineUrgency(activeClaims.filter(c => c.deadline_date)).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={TrendingUp} label="Active Claims" value={activeClaims.length} color="bg-info-soft text-info" />
        <StatCard icon={AlertTriangle} label="Overdue Deadlines" value={overdue.length} color="bg-critical-soft text-critical" />
        <StatCard icon={Clock} label="Due in 30 Days" value={dueSoon.length} color="bg-warning-soft text-warning" />
        <StatCard icon={FileWarning} label="Missing Docs" value={missingDocs.length} color="bg-warning-soft text-warning" />
        <StatCard icon={Send} label="Awaiting County" value={awaitingCounty.length} color="bg-new-soft text-status-new" />
        <StatCard icon={AlertTriangle} label="Open Deficiencies" value={deficiencyOpen} color="bg-critical-soft text-critical" />
        <StatCard icon={CheckCircle2} label="Approved / Payout" value={approvedPending.length} color="bg-success-soft text-success" />
        <StatCard icon={XCircle} label="Denied" value={denied.length} color="bg-muted text-muted-foreground" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Deadline risk queue */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-border bg-muted/20 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning" />
            <span className="font-semibold text-sm">Deadline Risk Queue</span>
          </div>
          {urgentClaims.length === 0 ? (
            <div className="px-5 py-8 text-center text-muted-foreground text-sm italic">No upcoming deadlines.</div>
          ) : (
            <div className="divide-y divide-border">
              {urgentClaims.map(c => (
                <Link key={c.id} to={`/workspace/${c.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/20 gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{c.owner_name}</div>
                    <div className="text-xs text-muted-foreground">{c.county_name}, {c.state}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-muted-foreground hidden sm:block">{CLAIM_STAGE_LABEL[c.claim_stage] || c.claim_stage}</span>
                    <DeadlineBadge deadlineDate={c.deadline_date} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Pipeline by stage */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-border bg-muted/20 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-info" />
            <span className="font-semibold text-sm">Active Pipeline by Stage</span>
          </div>
          <div className="divide-y divide-border">
            {Object.entries(stageGroups).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([stage, count]) => (
              <div key={stage} className="flex items-center justify-between px-5 py-2.5">
                <span className="text-sm">{CLAIM_STAGE_LABEL[stage] || stage}</span>
                <span className="font-semibold text-sm">{count}</span>
              </div>
            ))}
            {Object.keys(stageGroups).length === 0 && (
              <div className="px-5 py-8 text-center text-muted-foreground text-sm italic">No active claims.</div>
            )}
          </div>
        </Card>

        {/* Open deficiencies */}
        {deficiencies.length > 0 && (
          <Card className="overflow-hidden lg:col-span-2">
            <div className="px-5 py-3 border-b border-border bg-critical-soft/40 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-critical" />
              <span className="font-semibold text-sm text-critical">Open Deficiencies</span>
            </div>
            <div className="divide-y divide-border">
              {deficiencies.slice(0, 6).map(d => (
                <Link key={d.id} to={`/workspace/${d.claim_id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/20 gap-3">
                  <div>
                    <span className="text-sm font-medium capitalize">{d.deficiency_type.replace(/_/g, ' ')}</span>
                    {d.county_message && <div className="text-xs text-muted-foreground truncate max-w-xs">{d.county_message.slice(0, 80)}…</div>}
                  </div>
                  <div className="text-xs text-muted-foreground flex-shrink-0">
                    {d.cure_deadline ? `Cure by ${format(new Date(d.cure_deadline), 'MMM d')}` : 'No deadline set'}
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}