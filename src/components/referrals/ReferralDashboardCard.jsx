import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Gift, Users, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function ReferralDashboardCard() {
  const [copied, setCopied] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['referral_dashboard'],
    queryFn: async () => (await base44.functions.invoke('referralDashboard', {})).data,
    // Referral data changes rarely — reuse it instead of re-fetching on every visit.
    staleTime: 5 * 60 * 1000,
  });

  const referralLink = data?.referral_link || '';

  const copyLink = async () => {
    await navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success('Referral link copied');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Card className="p-5 lg:p-6 border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-primary">
            <Gift className="w-3.5 h-3.5" /> Referral rewards
          </div>
          <h2 className="font-display text-2xl mt-2">Give 50% off. Earn free Pro.</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Share your link. When a referred member signs up, support is notified to review and grant Pro access. Qualified referrals earn you one free month of Pro.
          </p>
        </div>
        <Badge className="bg-accent text-accent-foreground border-0">50% off first 3 months</Badge>
      </div>

      {isLoading ? (
        <div className="mt-5 text-sm text-muted-foreground">Loading referral details…</div>
      ) : (
        <div className="mt-5 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-lg border border-border bg-card/80 p-4">
            <div className="text-xs text-muted-foreground mb-1">Your referral code</div>
            <div className="font-mono text-lg font-semibold tracking-wide">{data?.referral_code}</div>
            <div className="mt-3 flex gap-2">
              <div className="flex-1 min-w-0 rounded-md bg-muted px-3 py-2 text-xs font-mono truncate">{referralLink}</div>
              <Button size="sm" onClick={copyLink} disabled={!referralLink}>
                <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <MiniStat icon={Users} label="Referrals" value={data?.stats?.referrals_count || 0} />
            <MiniStat icon={Sparkles} label="Rewards" value={data?.stats?.rewards_earned || 0} />
          </div>
        </div>
      )}

      {data?.sent_referrals?.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <div className="text-sm font-medium mb-3">Recent referral activity</div>
          <div className="space-y-2">
            {data.sent_referrals.slice(0, 4).map((referral) => (
              <div key={referral.id} className="flex items-center justify-between gap-3 text-sm rounded-md bg-card/70 border border-border px-3 py-2">
                <div className="min-w-0">
                  <div className="font-medium truncate">{referral.referred_email}</div>
                  <div className="text-xs text-muted-foreground">Fulfillment: {referral.manual_fulfillment_status}</div>
                </div>
                <Badge variant="outline" className="capitalize">{referral.reward_status}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function MiniStat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-border bg-card/80 p-4">
      <Icon className="w-4 h-4 text-primary" />
      <div className="font-display text-3xl mt-2">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}