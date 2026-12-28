import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Gift } from 'lucide-react';

export default function ReferralSignupBanner() {
  const [offer, setOffer] = useState(null);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('ref') || localStorage.getItem('oneclick_referral_code');
    if (!code) return;
    localStorage.setItem('oneclick_referral_code', code.toUpperCase());
    base44.functions.invoke('validateReferral', { code })
      .then((res) => setOffer(res.data))
      .catch(() => setOffer({ valid: false }));
  }, []);

  if (!offer?.valid) return null;

  return (
    <Card className="p-4 border-accent/40 bg-accent/10 flex items-start gap-3">
      <Gift className="w-5 h-5 text-accent-foreground mt-0.5" />
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="font-medium">You were referred to OneClick Surplus Funds.</div>
          <Badge className="bg-accent text-accent-foreground border-0">50% off Pro for 3 months</Badge>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Referral code {offer.referral_code} is ready. After signup, support will be notified to review and grant Pro access right away.
        </p>
      </div>
    </Card>
  );
}