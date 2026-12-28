import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import MobileSelect from '@/components/common/MobileSelect';
import { Label } from '@/components/ui/label';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import OutreachComposer from '@/components/outreach/OutreachComposer';
import { hasProAccess } from '@/lib/plan';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Lock, Send, PenLine, FileSignature, ExternalLink } from 'lucide-react';

export default function Outreach() {
  const { data: user } = useCurrentUser();
  const [claimId, setClaimId] = useState('');

  const { data: claims = [] } = useQuery({
    queryKey: ['claims_for_outreach'],
    queryFn: () => base44.entities.Claim.list('-created_date', 200),
    enabled: !!user,
  });

  const selectedClaim = claims.find((c) => c.id === claimId);

  if (user && !hasProAccess(user.plan)) {
    return (
      <div className="animate-fade-in">
        <PageHeader eyebrow="Outreach" title="Multi-channel claimant outreach" />
        <div className="max-w-xl mx-auto px-6 py-16 text-center">
          <Card className="p-10">
            <Lock className="w-10 h-10 mx-auto text-muted-foreground" />
            <h2 className="font-display text-2xl mt-4">Pro required</h2>
            <p className="text-sm text-muted-foreground mt-2">
              Outreach, e-signatures, and built-in email tracking are available on Pro and Agency plans.
            </p>
            <Link to="/upgrade"><Button className="mt-6">Upgrade to Pro</Button></Link>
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

        {/* E-Signature section */}
        <div>
          <h2 className="font-display text-2xl mb-1 flex items-center gap-2">
            <FileSignature className="w-6 h-6 text-primary" /> E-Signatures
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            Send fee agreements and POAs directly from a claim for digital signing. Claimants receive a secure link by email — no account required.
          </p>

          {selectedClaim ? (
            <Card className="p-5 flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{selectedClaim.owner_name || 'Unnamed claimant'}</div>
                <div className="text-sm text-muted-foreground">{selectedClaim.county_name}{selectedClaim.state ? `, ${selectedClaim.state}` : ''}</div>
              </div>
              <Link to={`/workspace/${selectedClaim.id}?tab=agreements`}>
                <Button variant="outline">
                  <PenLine className="w-4 h-4 mr-2" /> Manage Agreements
                  <ExternalLink className="w-3.5 h-3.5 ml-2 opacity-60" />
                </Button>
              </Link>
            </Card>
          ) : (
            <Card className="p-10 text-center">
              <FileSignature className="w-8 h-8 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-3">Select a claim above to manage its e-signature agreements.</p>
            </Card>
          )}

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { icon: PenLine, title: 'Fee Agreements', desc: 'Auto-filled with your fee % and claimant info.' },
              { icon: Send, title: 'Email delivery', desc: 'Secure link sent directly to the claimant.' },
              { icon: FileSignature, title: 'Legally binding', desc: 'IP-stamped, timestamped, PDF archived.' },
            ].map(({ icon: Icon, title, desc }) => (
              <Card key={title} className="p-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <div className="font-medium text-sm">{title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}