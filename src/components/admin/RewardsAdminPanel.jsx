import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

export default function RewardsAdminPanel() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const { data: referrals = [] } = useQuery({ queryKey: ['admin_referrals'], queryFn: () => base44.entities.Referral.list('-created_date', 300) });
  const { data: queue = [] } = useQuery({ queryKey: ['admin_manual_queue'], queryFn: () => base44.entities.ManualFulfillmentQueue.list('-created_date', 300) });
  const { data: suggestions = [] } = useQuery({ queryKey: ['admin_suggestions'], queryFn: () => base44.entities.SuggestionSubmission.list('-created_date', 300) });
  const { data: referralRewards = [] } = useQuery({ queryKey: ['admin_referral_rewards'], queryFn: () => base44.entities.ReferralReward.list('-created_date', 300) });
  const { data: suggestionRewards = [] } = useQuery({ queryKey: ['admin_suggestion_rewards'], queryFn: () => base44.entities.SuggestionReward.list('-created_date', 300) });
  const { data: auditLogs = [] } = useQuery({ queryKey: ['admin_audit_logs'], queryFn: () => base44.entities.AuditLog.list('-created_date', 300) });

  const action = useMutation({
    mutationFn: (payload) => base44.functions.invoke('adminRewards', payload),
    onSuccess: () => {
      ['admin_referrals', 'admin_manual_queue', 'admin_suggestions', 'admin_referral_rewards', 'admin_suggestion_rewards', 'admin_audit_logs', 'all_users'].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
      toast.success('Updated');
    },
    onError: (error) => toast.error(error?.response?.data?.error || 'Could not update'),
  });

  const filterRows = (rows) => {
    const q = search.toLowerCase().trim();
    if (!q) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  };

  const rewards = useMemo(() => [...referralRewards, ...suggestionRewards].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)), [referralRewards, suggestionRewards]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-2xl">Referral & reward operations</h2>
          <p className="text-sm text-muted-foreground">Review referrals, fulfill Pro grants, approve suggestions, and audit rewards.</p>
        </div>
        <Input className="w-full sm:w-80" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search email, code, status…" />
      </div>

      <Tabs defaultValue="queue" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="queue">Fulfillment queue</TabsTrigger>
          <TabsTrigger value="referrals">Referrals</TabsTrigger>
          <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
          <TabsTrigger value="rewards">Rewards</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="queue"><AdminList rows={filterRows(queue)} render={(item) => <QueueRow item={item} referrals={referrals} action={action} />} /></TabsContent>
        <TabsContent value="referrals"><AdminList rows={filterRows(referrals)} render={(item) => <ReferralRow item={item} action={action} />} /></TabsContent>
        <TabsContent value="suggestions"><AdminList rows={filterRows(suggestions)} render={(item) => <SuggestionRow item={item} action={action} />} /></TabsContent>
        <TabsContent value="rewards"><AdminList rows={filterRows(rewards)} render={(item) => <RewardRow item={item} />} /></TabsContent>
        <TabsContent value="audit"><AdminList rows={filterRows(auditLogs)} render={(item) => <AuditRow item={item} />} /></TabsContent>
      </Tabs>
    </div>
  );
}

function AdminList({ rows, render }) {
  return <Card className="overflow-hidden divide-y divide-border">{rows.length === 0 ? <div className="p-6 text-sm text-muted-foreground">No records found.</div> : rows.map((row) => <div key={row.id}>{render(row)}</div>)}</Card>;
}

function QueueRow({ item, referrals, action }) {
  const referral = referrals.find((r) => r.id === item.referral_id);
  return (
    <div className="p-4 grid lg:grid-cols-12 gap-3 items-center">
      <div className="lg:col-span-5"><div className="font-medium">{item.user_email}</div><div className="text-xs text-muted-foreground">{item.queue_type}</div></div>
      <div className="lg:col-span-3"><Badge variant="outline" className="capitalize">{item.status}</Badge></div>
      <div className="lg:col-span-4 flex gap-2 justify-start lg:justify-end">
        {referral && <Button size="sm" onClick={() => action.mutate({ action: 'approve_referral', referral_id: referral.id })}>Approve + grant</Button>}
        {referral && <Button size="sm" variant="outline" onClick={() => action.mutate({ action: 'deny_referral', referral_id: referral.id })}>Deny</Button>}
      </div>
    </div>
  );
}

function ReferralRow({ item, action }) {
  return (
    <div className="p-4 grid lg:grid-cols-12 gap-3 items-center">
      <div className="lg:col-span-5"><div className="font-medium">{item.referred_email}</div><div className="text-xs text-muted-foreground">From {item.referrer_email} · {item.referral_code}</div></div>
      <div className="lg:col-span-4 flex gap-2 flex-wrap"><Badge variant="outline">{item.status}</Badge><Badge variant="outline">Reward: {item.reward_status}</Badge><Badge variant="outline">Fulfillment: {item.manual_fulfillment_status}</Badge></div>
      <div className="lg:col-span-3 flex gap-2 justify-start lg:justify-end"><Button size="sm" onClick={() => action.mutate({ action: 'approve_referral', referral_id: item.id })}>Approve</Button><Button size="sm" variant="outline" onClick={() => action.mutate({ action: 'deny_referral', referral_id: item.id })}>Deny</Button></div>
    </div>
  );
}

function SuggestionRow({ item, action }) {
  return (
    <div className="p-4 grid lg:grid-cols-12 gap-3 items-center">
      <div className="lg:col-span-6"><div className="font-medium">{item.title}</div><div className="text-xs text-muted-foreground">{item.user_email}</div></div>
      <div className="lg:col-span-3 flex gap-2 flex-wrap"><Badge variant="outline">{item.status}</Badge><Badge variant="outline">Reward: {item.reward_status}</Badge></div>
      <div className="lg:col-span-3 flex justify-start lg:justify-end"><Button size="sm" onClick={() => action.mutate({ action: 'implement_suggestion', suggestion_id: item.id, notes: 'Marked implemented by admin' })}>Mark implemented + grant</Button></div>
    </div>
  );
}

function RewardRow({ item }) {
  return <div className="p-4 flex items-center justify-between gap-3"><div><div className="font-medium">{item.referrer_email || item.user_email}</div><div className="text-xs text-muted-foreground">{item.reward_type} · {item.idempotency_key}</div></div><Badge variant="outline">{item.reward_status}</Badge></div>;
}

function AuditRow({ item }) {
  return <div className="p-4"><div className="flex items-center justify-between gap-3"><div className="font-medium">{item.action}</div><Badge variant="outline">{item.status}</Badge></div><div className="text-xs text-muted-foreground mt-1">{item.actor_email || 'system'} · {item.message}</div></div>;
}