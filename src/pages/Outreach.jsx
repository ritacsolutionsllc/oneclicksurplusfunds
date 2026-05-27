import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import MobileSelect from '@/components/common/MobileSelect';
import { Label } from '@/components/ui/label';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import OutreachComposer from '@/components/outreach/OutreachComposer';
import { isPaid } from '@/lib/plan';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Lock, Send } from 'lucide-react';

export default function Outreach() {
  const { data: user } = useCurrentUser();
  const [claimId, setClaimId] = useState('');

  const { data: claims = [] } = useQuery({
    queryKey: ['claims_for_outreach'],
    queryFn: () => base44.entities.Claim.list('-created_date', 200),
    enabled: !!user,
  });

  const selectedClaim = claims.find((c) => c.id === claimId);

  if (user && !isPaid(user.plan)) {
    return (
      <div className="animate-fade-in">
        <PageHeader eyebrow="Outreach" title="Multi-channel claimant outreach" />
        <div className="max-w-xl mx-auto px-6 py-16 text-center">
          <Card className="p-10">
            <Lock className="w-10 h-10 mx-auto text-muted-foreground" />
            <h2 className="font-display text-2xl mt-4">Subscription required</h2>
            <p className="text-sm text-muted-foreground mt-2">
              Outreach sends email through the platform with built-in tracking and rate limits. Available on Starter (25/day) and Pro (200/day).
            </p>
            <Link to="/upgrade"><Button className="mt-6">View plans</Button></Link>
          </Card>
        </div>
      </div>
    );
  }

  const claimOptions = claims.map((c) => ({
    value: c.id,
    label: `${c.owner_name || 'Unnamed'} — ${c.county_name || ''}${c.state ? `, ${c.state}` : ''}`,
  }));

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Outreach"
        title="Multi-channel claimant outreach"
        description="Send county-aware, templated outreach to your claimants. Every send is logged to the claim timeline."
      />

      <div className="max-w-4xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        <Card className="p-5">
          <Label>Pick a claim to draft outreach for</Label>
          <div className="mt-2 max-w-md">
            <MobileSelect
              value={claimId}
              onValueChange={setClaimId}
              label="Claim"
              options={claimOptions.length ? claimOptions : [{ value: '', label: 'No claims yet — create one in Workspace' }]}
            />
          </div>
        </Card>

        {selectedClaim ? (
          <OutreachComposer claim={selectedClaim} user={user} onSent={() => { /* timeline updates on the claim page */ }} />
        ) : (
          <Card className="p-16 text-center">
            <Send className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="font-display text-xl mt-4">Select a claim above to start</h3>
            <p className="text-sm text-muted-foreground mt-2">Templates auto-fill claimant name, county, and amount.</p>
          </Card>
        )}
      </div>
    </div>
  );
}