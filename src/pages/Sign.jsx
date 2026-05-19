import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/plan';
import SignaturePad from '@/components/sign/SignaturePad';
import { trackEvent, EVENTS } from '@/lib/analytics';

export default function Sign() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [agreement, setAgreement] = useState(null);
  const [claim, setClaim] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [signature, setSignature] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await base44.functions.invoke('getAgreementForSigning', { token });
        if (cancelled) return;
        setAgreement(res.data.agreement);
        setClaim(res.data.claim);
        if (res.data.agreement?.status === 'signed') setDone(true);
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Could not load this agreement.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error('Please enter your full name.'); return; }
    if (!signature) { toast.error('Please draw your signature.'); return; }
    setSubmitting(true);
    try {
      await base44.functions.invoke('submitSignature', {
        token,
        signer_name: name.trim(),
        signer_email: email.trim() || null,
        signature_data_url: signature,
      });
      trackEvent(EVENTS.AGREEMENT_SIGNED, {
        agreement_id: agreement?.id || null,
        type: agreement?.type || null,
      });
      setDone(true);
      toast.success('Signed — thank you.');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Could not submit signature.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading agreement…</div>;
  }
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <Card className="p-10 text-center max-w-md">
          <h1 className="font-display text-2xl">Link not available</h1>
          <p className="text-muted-foreground mt-3">{error}</p>
        </Card>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-background">
        <Card className="p-10 text-center max-w-lg animate-fade-in">
          <CheckCircle2 className="w-12 h-12 mx-auto text-green-600" />
          <h1 className="font-display text-3xl mt-4">Signed</h1>
          <p className="text-muted-foreground mt-3">
            Your signature has been recorded{agreement?.signed_at ? ` on ${new Date(agreement.signed_at).toLocaleString()}` : ''}.
            We'll follow up by phone or email with next steps.
          </p>
        </Card>
      </div>
    );
  }

  const feePct = agreement?.fee_percent ?? 30;
  const surplus = claim?.amount ?? 0;
  const feeAmt = surplus ? (surplus * feePct) / 100 : 0;

  return (
    <div className="min-h-screen bg-background py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto animate-fade-in">
        <div className="text-center mb-8">
          <div className="text-[11px] tracking-[0.24em] uppercase text-muted-foreground">Surplus Funds Recovery</div>
          <h1 className="font-display text-4xl mt-2">Fee Agreement</h1>
          <p className="text-muted-foreground mt-2">Please review and sign below.</p>
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          <section>
            <h2 className="font-display text-lg mb-3">Claimant & property</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-sm">
              <Row label="Claimant" value={claim?.owner_name} />
              <Row label="County" value={[claim?.county_name, claim?.state].filter(Boolean).join(', ')} />
              <Row label="Property address" value={claim?.property_addr} />
              <Row label="Parcel ID" value={claim?.parcel_id} />
              <Row label="Surplus amount" value={surplus ? formatCurrency(surplus) : null} />
              <Row label="Claim deadline" value={claim?.deadline_date} />
            </dl>
          </section>

          <section className="border-t border-border pt-6">
            <h2 className="font-display text-lg mb-3">Fee structure</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-sm">
              <Row label="Recovery fee" value={`${feePct}% of recovered funds`} />
              <Row label="Estimated fee" value={feeAmt ? formatCurrency(feeAmt) : null} />
              <Row label="Estimated net to you" value={surplus ? formatCurrency(surplus - feeAmt) : null} />
            </dl>
          </section>

          <section className="border-t border-border pt-6 text-sm leading-relaxed text-foreground/90 space-y-2">
            <p>By signing below, you authorize the representative to investigate, prepare, and file a claim for the surplus funds identified above on your behalf.</p>
            <p>The representative is paid only on success — {feePct}% of any funds actually recovered. No fees are owed if no funds are recovered. Filing, notarization, and mailing costs are advanced by the representative and not separately billed to you.</p>
            <p className="text-muted-foreground text-xs">This document is not legal advice. You may consult an attorney before signing.</p>
          </section>

          <section className="border-t border-border pt-6 space-y-4">
            <h2 className="font-display text-lg">Your signature</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Full legal name *</Label>
                <Input className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Margaret Chen" />
              </div>
              <div>
                <Label>Email (optional)</Label>
                <Input type="email" className="mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <Label>Signature *</Label>
              <div className="mt-1.5">
                <SignaturePad onChange={setSignature} />
              </div>
            </div>

            <Button onClick={handleSubmit} disabled={submitting} className="w-full sm:w-auto">
              {submitting ? 'Submitting…' : 'Sign agreement'}
            </Button>

            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Your signature, name, IP address, and timestamp are recorded as proof of consent.
            </div>
          </section>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs uppercase tracking-wider">{label}</dt>
      <dd className="font-medium">{value || '—'}</dd>
    </div>
  );
}