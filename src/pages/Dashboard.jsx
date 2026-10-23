import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro, isAgency, ACTIVE_CLAIM_STATUSES, PLAN_LABELS, formatCurrency, maxActiveClaims } from '@/lib/plan';
import { computeOpsMetrics, statusBreakdown } from '@/lib/dashboardMetrics';
import PageHeader from '@/components/common/PageHeader';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GraduationCap, Map, Search, Briefcase, ArrowRight, Activity, TrendingUp, DollarSign, Layers, Sparkles } from 'lucide-react';
import OpsMetricsRow from '@/components/dashboard/OpsMetricsRow';
import PipelineBreakdown from '@/components/dashboard/PipelineBreakdown';
import FeeIncomeSummary from '@/components/dashboard/FeeIncomeSummary';
import RecentActivity from '@/components/dashboard/RecentActivity';
import ProInsightsPanel from '@/components/dashboard/ProInsightsPanel';
import SupportCard from '@/components/dashboard/SupportCard';
import AnnouncementBanner from '@/components/dashboard/AnnouncementBanner';
import LifetimeOfferBanner from '@/components/dashboard/LifetimeOfferBanner';
import FirstRunGuide from '@/components/dashboard/FirstRunGuide';
import ActionQueues from '@/components/dashboard/ActionQueues';
import ConversionMetrics from '@/components/dashboard/ConversionMetrics';
import WeeklyPipelineChart from '@/components/dashboard/WeeklyPipelineChart';
import LeadConversionChart from '@/components/dashboard/LeadConversionChart';
import NewLeadsIntakeQueue from '@/components/dashboard/NewLeadsIntakeQueue';
import LiveActivityFeed from '@/components/dashboard/LiveActivityFeed';
import RecentlyUpdatedClaims from '@/components/dashboard/RecentlyUpdatedClaims';
import LeadsMap from '@/components/dashboard/LeadsMap';
import CountyHeatMap from '@/components/dashboard/CountyHeatMap';
import CountyDifficultyMap from '@/components/dashboard/CountyDifficultyMap';
import RecommendedNextCard from '@/components/dashboard/RecommendedNextCard';
import ClaimsStageKanban from '@/components/dashboard/ClaimsStageKanban';
import ThirtyDayMetrics from '@/components/dashboard/ThirtyDayMetrics';
import CountySurplusSummary from '@/components/dashboard/CountySurplusSummary';
import PullToRefresh from '@/components/common/PullToRefresh';
import ReferralDashboardCard from '@/components/referrals/ReferralDashboardCard';
import SuggestionRewardsCard from '@/components/referrals/SuggestionRewardsCard';
import TopCountiesFeed from '@/components/dashboard/TopCountiesFeed';
import { useQueryClient } from '@tanstack/react-query';

const STATUS_TONE = {
  open: { text: 'text-info', bg: 'bg-info-soft', dot: 'bg-[hsl(var(--status-info))]' },
  in_progress: { text: 'text-warning', bg: 'bg-warning-soft', dot: 'bg-[hsl(var(--status-warning))]' },
  submitted: { text: 'text-status-new', bg: 'bg-new-soft', dot: 'bg-[hsl(var(--status-new))]' },
  paid: { text: 'text-success', bg: 'bg-success-soft', dot: 'bg-[hsl(var(--status-success))]' },
  closed: { text: 'text-muted-foreground', bg: 'bg-muted', dot: 'bg-muted-foreground' },
  rejected: { text: 'text-critical', bg: 'bg-critical-soft', dot: 'bg-[hsl(var(--status-critical))]' },
};

export default function Dashboard() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan) || isAgency(user?.plan);
  const queryClient = useQueryClient();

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

  const { data: surplusLeads = [] } = useQuery({
    queryKey: ['surplus_leads_for_map', user?.email],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-surplus_amount', limit: 200 });
      return res.data.items || [];
    },
    enabled: !!user && userIsPro,
  });

  const activeClaims = claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status));
  const paidClaims = claims.filter((c) => c.status === 'paid');
  const claimLimit = maxActiveClaims(user?.plan);
  const planLabel = PLAN_LABELS[user?.plan] || 'Free';
  const isNewUser = claims.length === 0;
  const totalRecovered = paidClaims.reduce((sum, c) => sum + (c.amount_received || 0), 0);
  const totalPipeline = activeClaims.reduce((sum, c) => sum + (c.amount || 0), 0);

  const opsMetrics = React.useMemo(() => computeOpsMetrics(claims, agreements), [claims, agreements]);
  const breakdown = React.useMemo(() => statusBreakdown(claims), [claims]);

  const handleRefresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['claims'] }),
      queryClient.invalidateQueries({ queryKey: ['agreements'] }),
      queryClient.invalidateQueries({ queryKey: ['contact_logs'] }),
    ]);
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Command center"
        title={`Welcome back${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}.`}
        description="Your active cases, blockers, and next actions — all in one place."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-card text-sm">
              <span className={`text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full font-semibold ${userIsPro ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                {planLabel}
              </span>
              <span className="text-muted-foreground">
                {activeClaims.length} / {claimLimit >= 1000 ? '∞' : claimLimit} active claims
              </span>
            </div>
            {!userIsPro && (
              <Link to="/upgrade">
                <Button size="sm">Upgrade <ArrowRight className="w-4 h-4" /></Button>
              </Link>
            )}
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-10">
        {/* July 4th Lifetime offer countdown */}
        <LifetimeOfferBanner user={user} />

        {/* Announcement banner */}
        <AnnouncementBanner />

        {/* First-run guidance for brand-new accounts */}
        {isNewUser && <FirstRunGuide />}

        {/* Primary stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            tone="info"
            icon={Activity}
            label="Active claims"
            value={activeClaims.length}
            sub={`of ${userIsPro ? 'unlimited' : `${claimLimit} max`}`}
            live={activeClaims.length > 0}
          />
          <StatCard
            tone="new"
            icon={TrendingUp}
            label="Total pipeline"
            value={formatCurrency(totalPipeline)}
            sub="across active claims"
          />
          <StatCard
            tone="success"
            icon={DollarSign}
            label="Recovered"
            value={formatCurrency(totalRecovered)}
            sub={`${paidClaims.length} paid`}
          />
          <StatCard
            tone="default"
            icon={Layers}
            label="All claims"
            value={claims.length}
            sub="lifetime"
          />
        </div>

        {/* Total surplus grouped by county — prioritize research regions */}
        {claims.length > 0 && <CountySurplusSummary claims={claims} />}

        {/* 30-day business performance */}
        {claims.length > 0 && <ThirtyDayMetrics claims={claims} />}

        {/* Drag-and-drop claims pipeline */}
        {claims.length > 0 && (
          <div>
            <div className="flex items-end justify-between mb-5">
              <h2 className="font-display text-2xl">Claims pipeline</h2>
              <span className="text-sm text-muted-foreground">Drag cards to update stage</span>
            </div>
            <ClaimsStageKanban claims={claims.filter((c) => (c.claim_stage || c.status) !== 'closed_lost' && c.status !== 'closed' && c.status !== 'rejected')} />
          </div>
        )}

        {/* Operations metrics */}
        <OpsMetricsRow metrics={opsMetrics} />

        {/* Potential fee income from active agreements, by claim status */}
        {claims.length > 0 && <FeeIncomeSummary claims={claims} agreements={agreements} />}

        {/* Lead conversion rate over time */}
        <LeadConversionChart leads={surplusLeads} claims={claims} />

        {/* Weekly pipeline throughput + conversion rate chart */}
        {claims.length > 0 && <WeeklyPipelineChart claims={claims} />}

        {/* Conversion funnel — this week */}
        <ConversionMetrics claims={claims} />

        {/* New lead intake queue — real-time as leads arrive */}
        <NewLeadsIntakeQueue userIsPro={userIsPro} />

        {/* Action queues — overdue tasks, missing docs, today's actions, leads ready */}
        <ActionQueues claims={claims} user={user} />

        {/* Interactive recovery map */}
        <LeadsMap claims={claims} />

        {/* Top counties by surplus value */}
        <CountyHeatMap claims={claims} leads={surplusLeads} />

        {/* County difficulty map widget */}
        <div>
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl">County difficulty breakdown</h2>
              <p className="text-sm text-muted-foreground mt-1">Which counties are easiest to file in — and which to approach carefully.</p>
            </div>
          </div>
          <CountyDifficultyMap />
        </div>

        {/* Top Counties Feed */}
        <TopCountiesFeed />

        {/* Pipeline + Live activity feed */}
        {claims.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <PipelineBreakdown breakdown={breakdown} total={claims.length} />
            <LiveActivityFeed claims={claims} />
          </div>
        )}

        {/* Recommended next lesson + playbook */}
        <RecommendedNextCard user={user} claims={claims} />

        {/* Recently updated claims */}
        {claims.length > 0 && <RecentlyUpdatedClaims claims={claims} />}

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
            <QuickAction to="/learn" icon={GraduationCap} title="Training" description="Learn compliant recovery workflows" tone="info" />
            <QuickAction to="/playbooks" icon={Map} title="County Playbooks" description="Work rules, deadlines, and filing steps" tone="new" />
            <QuickAction to="/leads" icon={Search} title="Lead Generation" description="Find and qualify surplus opportunities" tone="teal" />
            <QuickAction to="/workspace" icon={Briefcase} title="Case Management" description="Track claims, documents, and next actions" tone="success" />
          </div>
        </div>

        {/* Recent claims */}
        {claims.length > 0 && (
          <div>
            <div className="flex items-end justify-between mb-5">
              <h2 className="font-display text-2xl">Recent claims</h2>
              <Link to="/workspace" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                View all <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
              </Link>
            </div>
            <Card className="overflow-hidden">
              <div className="divide-y divide-border">
                {claims.slice(0, 5).map((c) => {
                  const tone = STATUS_TONE[c.status] || STATUS_TONE.closed;
                  return (
                    <Link key={c.id} to={`/workspace/${c.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-muted/40 transition-colors group">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-2 h-2 rounded-full ${tone.dot} ${ACTIVE_CLAIM_STATUSES.includes(c.status) ? 'animate-pulse-soft' : ''}`} />
                        <div className="min-w-0">
                          <div className="font-medium truncate group-hover:text-primary transition-colors">{c.owner_name || 'Untitled claim'}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{c.county_name}, {c.state}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <div className="font-display text-lg">{formatCurrency(c.amount)}</div>
                          <div className={`text-[10px] tracking-widest uppercase ${tone.text} font-medium`}>{c.status}</div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* Referral & suggestion rewards — secondary, kept below operational content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ReferralDashboardCard />
          <SuggestionRewardsCard />
        </div>

        {!userIsPro && <UpgradeCTA />}
      </div>
    </div>
    </PullToRefresh>
  );
}

const TONE_STYLES = {
  info: { bar: 'bg-gradient-to-r from-[hsl(var(--status-info))] to-[hsl(var(--status-new))]', icon: 'text-info bg-info-soft' },
  success: { bar: 'bg-gradient-to-r from-[hsl(var(--status-success))] to-[hsl(var(--status-teal))]', icon: 'text-success bg-success-soft' },
  warning: { bar: 'bg-gradient-to-r from-[hsl(var(--status-warning))] to-[hsl(var(--status-critical))]', icon: 'text-warning bg-warning-soft' },
  critical: { bar: 'bg-gradient-to-r from-[hsl(var(--status-critical))] to-[hsl(var(--status-warning))]', icon: 'text-critical bg-critical-soft' },
  new: { bar: 'bg-gradient-to-r from-[hsl(var(--status-new))] to-[hsl(var(--status-info))]', icon: 'text-status-new bg-new-soft' },
  teal: { bar: 'bg-gradient-to-r from-[hsl(var(--status-teal))] to-[hsl(var(--status-success))]', icon: 'text-[hsl(var(--status-teal))] bg-[hsl(var(--status-teal)/0.12)]' },
  default: { bar: 'bg-muted', icon: 'text-muted-foreground bg-muted' },
};

function StatCard({ icon: Icon, label, value, sub, tone = 'default', live = false }) {
  const t = TONE_STYLES[tone] || TONE_STYLES.default;
  return (
    <Card className="p-5 relative overflow-hidden hover-lift">
      <div className={`absolute top-0 inset-x-0 h-1 ${t.bar}`} />
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] tracking-[0.2em] uppercase text-muted-foreground">{label}</div>
        {Icon && (
          <div className={`w-7 h-7 rounded-md flex items-center justify-center ${t.icon}`}>
            <Icon className="w-3.5 h-3.5" />
          </div>
        )}
      </div>
      <div className="font-display text-3xl mt-2 text-foreground flex items-center gap-2">
        {value}
        {live && (
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[hsl(var(--status-info))] opacity-60 animate-ping" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[hsl(var(--status-info))]" />
          </span>
        )}
      </div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </Card>
  );
}

function QuickAction({ to, icon: Icon, title, description, tone = 'info' }) {
  const t = TONE_STYLES[tone] || TONE_STYLES.info;
  return (
    <Link to={to}>
      <Card className="p-5 h-full hover-lift group cursor-pointer relative overflow-hidden">
        <div className={`absolute top-0 inset-x-0 h-1 ${t.bar} opacity-80`} />
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${t.icon}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="font-display text-lg mt-4 group-hover:text-primary transition-colors">{title}</div>
        <div className="text-sm text-muted-foreground mt-1">{description}</div>
        <div className="text-xs text-primary mt-3 flex items-center gap-1 opacity-60 group-hover:opacity-100 group-hover:gap-2 transition-all">
          Open <ArrowRight className="w-3 h-3" />
        </div>
      </Card>
    </Link>
  );
}