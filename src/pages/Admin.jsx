import React, { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { PLAN_LABELS } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import MobileSelect from '@/components/common/MobileSelect';
import { Shield, Layers, Library, Activity, BarChart2, TrendingUp, Radar } from 'lucide-react';
import LeadInteractionAnalytics from '@/components/admin/LeadInteractionAnalytics';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import PlanStats from '@/components/admin/PlanStats';
import FeedbackInbox from '@/components/admin/FeedbackInbox';
import RewardsAdminPanel from '@/components/admin/RewardsAdminPanel';
import SettingsPanel from '@/components/admin/SettingsPanel';
import IntegrationsPanel from '@/components/admin/IntegrationsPanel';
import CountyFormsEditor from '@/components/admin/CountyFormsEditor';
import CountyImporter from '@/components/admin/CountyImporter';
import SeoFunnelPanel from '@/components/admin/SeoFunnelPanel';
import CloserPerformancePanel from '@/components/admin/CloserPerformancePanel';
import LifetimeProWidget from '@/components/admin/LifetimeProWidget';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

export default function Admin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useCurrentUser();

  // Admin role guard — redirect non-admins away
  useEffect(() => {
    if (me && me.role !== 'admin') {
      navigate('/login', { replace: true });
    }
  }, [me, navigate]);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['all_users'],
    queryFn: () => base44.entities.User.list('-created_date', 500),
    enabled: me?.role === 'admin',
  });

  const updatePlan = useMutation({
    mutationFn: ({ id, plan }) => base44.functions.invoke('setUserPlan', { user_id: id, plan }).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['all_users'] });
      toast.success('Plan updated');
    },
    onError: () => toast.error('Could not update plan'),
  });

  if (!me || me.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <Shield className="w-8 h-8 mx-auto text-muted-foreground" />
        <h1 className="font-display text-3xl mt-4">Admins only</h1>
        <p className="text-muted-foreground mt-2">You don't have access to this page.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Admin"
        title="User management."
        description="Manually set plan values for testing. In production, plans are set by Stripe/PayPal webhooks."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10">
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList>
            <TabsTrigger value="users">Users & plans</TabsTrigger>
            <TabsTrigger value="parameters">System</TabsTrigger>
            <TabsTrigger value="alerts">Alert thresholds</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="rewards">Rewards</TabsTrigger>
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
            <TabsTrigger value="county-forms">County Forms</TabsTrigger>
            <TabsTrigger value="county-importer">Importer</TabsTrigger>
            <TabsTrigger value="rule-engine">Rule Engine</TabsTrigger>
            <TabsTrigger value="form-library">Form Library</TabsTrigger>
            <TabsTrigger value="county-monitor">Source Monitor</TabsTrigger>
            <TabsTrigger value="scrape-queue">Scrape Queue</TabsTrigger>
            <TabsTrigger value="seo-funnel">SEO Funnel</TabsTrigger>
            <TabsTrigger value="closers">Closers</TabsTrigger>
            <TabsTrigger value="lead-analytics">Lead Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
            <LifetimeProWidget />
            <PlanStats />
            <Card className="overflow-hidden">
              <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3 bg-muted/30 text-[11px] tracking-widest uppercase text-muted-foreground border-b border-border">
                <div className="col-span-4">User</div>
                <div className="col-span-3">Role</div>
                <div className="col-span-3">Plan</div>
                <div className="col-span-2">Change plan</div>
              </div>
              {isLoading ? (
                <div className="p-6 text-muted-foreground">Loading…</div>
              ) : (
                <div className="divide-y divide-border">
                  {users.map((u) => (
                    <div key={u.id} className="grid grid-cols-12 gap-4 px-5 py-4 items-center">
                      <div className="col-span-12 md:col-span-4">
                        <div className="font-medium">{u.full_name || '—'}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </div>
                      <div className="col-span-6 md:col-span-3 text-sm text-muted-foreground capitalize">{u.role || 'user'}</div>
                      <div className="col-span-6 md:col-span-3 text-sm">{PLAN_LABELS[u.plan] || 'Free'}</div>
                      <div className="col-span-12 md:col-span-2">
                        <MobileSelect
                          value={u.plan || 'free'}
                          onValueChange={(plan) => updatePlan.mutate({ id: u.id, plan })}
                          label="Change plan"
                          triggerClassName="h-9"
                          options={[
                            { value: 'free', label: 'Free' },
                            { value: 'starter_weekly', label: 'Starter Weekly' },
                            { value: 'starter_monthly', label: 'Starter Monthly' },
                            { value: 'starter_annual', label: 'Starter Annual' },
                            { value: 'pro_monthly', label: 'Pro Monthly' },
                            { value: 'pro_annual', label: 'Pro Annual' },
                          ]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="parameters">
            <SettingsPanel category="system_parameter" emptyLabel="No system parameters configured." />
          </TabsContent>

          <TabsContent value="alerts">
            <SettingsPanel category="alert_threshold" emptyLabel="No alert thresholds configured." />
          </TabsContent>

          <TabsContent value="integrations">
            <IntegrationsPanel />
          </TabsContent>

          <TabsContent value="rewards">
            <RewardsAdminPanel />
          </TabsContent>

          <TabsContent value="feedback">
            <FeedbackInbox />
          </TabsContent>

          <TabsContent value="county-forms">
            <CountyFormsEditor />
          </TabsContent>

          <TabsContent value="county-importer">
            <CountyImporter />
          </TabsContent>

          <TabsContent value="rule-engine">
            <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
              <Layers className="w-10 h-10 text-primary opacity-70" />
              <div>
                <div className="font-display text-2xl mb-2">County Packet Rule Engine</div>
                <p className="text-muted-foreground text-sm max-w-md">
                  Configure county-specific packet requirements, filing deadlines, conditional document logic,
                  and instruction blocks. Rules drive the packet generator, intake wizard, and CRM checklists.
                </p>
              </div>
              <Link to="/admin/rule-engine">
                <button className="bg-primary text-primary-foreground px-6 py-2.5 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
                  Open Rule Engine Editor
                </button>
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="form-library">
            <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
              <Library className="w-10 h-10 text-primary opacity-70" />
              <div>
                <div className="font-display text-2xl mb-2">County Form Library</div>
                <p className="text-muted-foreground text-sm max-w-md">
                  Central source-of-truth for official county forms, source verification, revision tracking,
                  rule evidence, and PDF mapper sync health. Prevents stale or broken forms from reaching production packets.
                </p>
              </div>
              <Link to="/admin/form-library">
                <button className="bg-primary text-primary-foreground px-6 py-2.5 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
                  Open Form Library
                </button>
              </Link>
            </div>
          </TabsContent>
          <TabsContent value="county-monitor">
            <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
              <Activity className="w-10 h-10 text-primary opacity-70" />
              <div>
                <div className="font-display text-2xl mb-2">County Source Monitor</div>
                <p className="text-muted-foreground text-sm max-w-md">
                  Track official county pages and PDFs for link changes, revision changes, checksum drift, and broken sources.
                  Auto-creates review tasks and CRM verification flags.
                </p>
              </div>
              <Link to="/admin/county-monitor">
                <button className="bg-primary text-primary-foreground px-6 py-2.5 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
                  Open Source Monitor
                </button>
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="scrape-queue">
            <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
              <Radar className="w-10 h-10 text-primary opacity-70" />
              <div>
                <div className="font-display text-2xl mb-2">County Scrape Queue</div>
                <p className="text-muted-foreground text-sm max-w-md">
                  Every county whose official surplus list is not being scraped successfully right now —
                  ranked P1 to P3, with the reason, the known source URL, and the next step. Export to CSV or copy the slugs.
                </p>
              </div>
              <Link to="/admin/scrape-queue">
                <button className="bg-primary text-primary-foreground px-6 py-2.5 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
                  Open Scrape Queue
                </button>
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="seo-funnel">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">SEO Funnel Analytics</h2>
              </div>
              <p className="text-sm text-muted-foreground">Views, clicks, and conversions tracked across all public SEO pages. Ranked by estimated revenue.</p>
              <SeoFunnelPanel />
            </div>
          </TabsContent>

          <TabsContent value="lead-analytics">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">Lead Interaction Analytics</h2>
              </div>
              <p className="text-sm text-muted-foreground">Funnel, score-based conversion rates, position effectiveness, and auto-generated insights from LeadInteraction events.</p>
              <LeadInteractionAnalytics />
            </div>
          </TabsContent>

          <TabsContent value="closers">
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Closer Performance</h2>
                <p className="text-sm text-muted-foreground mt-1">Aggregated from contact logs and paid claims. Assign leads to track per-closer metrics.</p>
              </div>
              <CloserPerformancePanel />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}