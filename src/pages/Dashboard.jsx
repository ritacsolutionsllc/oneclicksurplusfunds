import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, ACTIVE_CLAIM_STATUSES, PLAN_LABELS, formatCurrency } from '@/lib/plan';
import { computeOpsMetrics, statusBreakdown } from '@/lib/dashboardMetrics';
import PageHeader from '@/components/common/PageHeader';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Card } from '@/components/ui/card';
import { GraduationCap, Map, Search, Briefcase, ArrowRight } from 'lucide-react';
import OpsMetricsRow from '@/components/dashboard/OpsMetricsRow';
import PipelineBreakdown from '@/components/dashboard/PipelineBreakdown';
import RecentActivity from '@/components/dashboard/RecentActivity';
import ProInsightsPanel from '@/components/dashboard/ProInsightsPanel';
import SupportCard from '@/components/dashboard/SupportCard';

export default function Dashboard() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);

  const { data: claims = [] } = useQuery({
    queryKey: ['claims', user?.email],
    queryFn: () => base44.entities.Claim.list('-created_date', 100),
    enabled: !!user,
  });

  const { data: agreements = [] } = useQuery({
    queryKey: ['agreements', user?.email],
    queryFn: () => base44.entities.Agreement.list('-created_date', 100),
    enabled: !!user,
  });

  const { data: contactLogs = [] } = useQuery({
    queryKey: ['contact_logs', user?.email],
    queryFn: () => base44.entities.ContactLog.list('-created_date', 50),
    enabled: !!user,
  });

  const activeClaims = claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
  const paidClaims = claims.filter((c) => c.status === 'paid');
  const totalRecovered = paidClaims.reduce((sum, c) => sum + (c.paid_amount || 0), 0);
  const totalPipeline = activeClaims.reduce((sum, c) => sum + (c.amount || 0), 0);

  const opsMetrics = React.useMemo(() => computeOpsMetrics(claims, agreements), [claims, agreements]);
  const breakdown = React.useMemo(() => statusBreakdown(claims), [claims]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow={`Welcome, ${user?.full_name?.split(' ')[0] || 'Operator'}`}
        title="Run your surplus funds business."
        description="Learn the process, work county playbooks, track leads, and file claims — all in one workspace."
        actions={
          <div className="text-right">
            <div className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground">Current plan</div>
            <div className="font-display text-xl mt-0.5">{PLAN_LABELS[user?.plan] || 'Free'}</div>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-10">
        {/* Primary stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Active claims" value={activeClaims.length} sub={`of ${userIsPro ? 'unlimited' : '2 max'}`} />
          <StatCard label="Total pipeline" value={formatCurrency(totalPipeline)} sub="across active claims" />
          <StatCard label="Recovered" value={formatCurrency(totalRecovered)} sub={`${paidClaims.length} paid`} accent />
          <StatCard label="All claims" value={claims.length} sub="lifetime" />
        </div>

        {/* Operations metrics */}
        <OpsMetricsRow metrics={opsMetrics} />

        {/* Pipeline + Recent activity */}
        {claims.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <PipelineBreakdown breakdown={breakdown} total={claims.length} />
            <RecentActivity claims={claims} agreements={agreements} contactLogs={contactLogs} />
          </div>
        )}

        {/* Support / contact us */}
        <SupportCard userIsPro={userIsPro} />

        {/* Pro depth panel */}
        <ProInsightsPanel
          userIsPro={userIsPro}
          metrics={opsMetrics}
          totalRecovered={totalRecovered}
          totalPipeline={totalPipeline}
          paidCount={paidClaims.length}
          totalCount={claims.length}
        />

        {/* Quick actions */}
        <div>
          <h2 className="font-display text-2xl mb-5">Where to next</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickAction to="/learn" icon={GraduationCap} title="Learn" description="Master the process step-by-step" />
            <QuickAction to="/playbooks" icon={Map} title="Playbooks" description="County rules & deadlines" />
            <QuickAction to="/leads" icon={Search} title="Lead Finder" description="Browse surplus opportunities" />
            <QuickAction to="/workspace" icon={Briefcase} title="Workspace" description="Track your claims" />
          </div>
        </div>

        {/* Recent claims */}
        {claims.length > 0 && (
          <div>
            <div className="flex items-end justify-between mb-5">
              <h2 className="font-display text-2xl">Recent claims</h2>
              <Link to="/workspace" className="text-sm text-muted-foreground hover:text-foreground">
                View all <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
              </Link>
            </div>
            <Card className="overflow-hidden">
              <div className="divide-y divide-border">
                {claims.slice(0, 5).map((c) => (
                  <Link key={c.id} to={`/workspace/${c.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-muted/40 transition-colors">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{c.owner_name || 'Untitled claim'}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{c.county_name}, {c.state}</div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <div className="font-display text-lg">{formatCurrency(c.amount)}</div>
                        <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{c.status}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        )}

        {!userIsPro && <UpgradeCTA />}
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <Card className="p-5 relative overflow-hidden">
      {accent && <div className="absolute top-0 left-0 w-1 h-full bg-accent" />}
      <div className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
      <div className="font-display text-3xl mt-2 text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </Card>
  );
}

function QuickAction({ to, icon: Icon, title, description }) {
  return (
    <Link to={to}>
      <Card className="p-5 h-full hover:border-primary/40 hover:shadow-md transition-all group cursor-pointer">
        <Icon className="w-5 h-5 text-accent" />
        <div className="font-display text-lg mt-4 group-hover:text-primary transition-colors">{title}</div>
        <div className="text-sm text-muted-foreground mt-1">{description}</div>
        <div className="text-xs text-primary mt-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          Open <ArrowRight className="w-3 h-3" />
        </div>
      </Card>
    </Link>
  );
}