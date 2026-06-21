import React from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isAgency } from '@/lib/plan';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Lock, Users, MessageSquare, Briefcase } from 'lucide-react';
import TeamChat from '@/components/agency/TeamChat';
import PageHeader from '@/components/common/PageHeader';

export default function AgencyWorkspace() {
  const { data: user } = useCurrentUser();
  const userIsAgency = isAgency(user?.plan);

  if (!userIsAgency) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-5">
          <Lock className="w-7 h-7 text-muted-foreground" />
        </div>
        <h1 className="font-display text-3xl mb-3">Agency Feature</h1>
        <p className="text-muted-foreground mb-6">Team Chat and Agency Workspace are available on the Agency plan. Upgrade to unlock team collaboration tools.</p>
        <Link to="/upgrade"><Button>Upgrade to Agency</Button></Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Agency"
        title="Team Workspace"
        description="Collaborate with your team, share updates, and manage your agency pipeline."
      />
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-widest">Plan</div>
              <div className="font-semibold">Agency · 5 Team Seats</div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-widest">Claims</div>
              <div className="font-semibold">Unlimited Active Claims</div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-widest">Team Chat</div>
              <div className="font-semibold">Live Internal Messaging</div>
            </div>
          </div>
        </div>

        <h2 className="font-display text-2xl mb-4">Team Chat</h2>
        <TeamChat />
      </div>
    </div>
  );
}