import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, ShieldCheck, Upload, FileText, Loader2 } from 'lucide-react';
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
      <div className="min-h-screen bg-background py-10 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
          <Card className="p-10 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto text-green-600" />
            <h1 className="font-display text-3xl mt-4">Signed</h1>
            <p className="text-muted-foreground mt-3">
              Your signature has been recorded{agreement?.signed_at ? ` on ${new Date(agreement.signed_at).toLocaleString()}` : ''}.
              We'll follow up by phone or email with next steps.
            </p>
          </Card>

          {/* Document upload section */}
          <ClaimantDocUpload claimId={claim?.id} agreementId={agreement?.id} />
        </div>
      </div>
    );
  }

  // Must match the agreement PDF: a flat fee replaces the percentage; 30% applies when neither is set.
  const surplus = claim?.amount ?? 0;
  const flatFee = agreement?.fee_amount > 0 ? Number(agreement.fee_amount) : null;
  const feePct = agreement?.fee_percent ?? 30;
  const feeText = flatFee !== null ? `${formatCurrency(flatFee)} flat fee` : `${feePct}% of any funds actually recovered`;
  const feeAmt = flatFee ?? (surplus * feePct) / 100;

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
              <Row label="Recovery fee" value={feeText} />
              <Row label="Estimated fee" value={feeAmt ? formatCurrency(feeAmt) : null} />
              <Row label="Estimated net to you" value={surplus ? formatCurrency(Math.max(0, surplus - feeAmt)) : null} />
            </dl>
          </section>

          <section className="border-t border-border pt-6 text-sm leading-relaxed text-foreground/90 space-y-2">
            <p>By signing below, you authorize the representative to investigate, prepare, and file a claim for the surplus funds identified above on your behalf.</p>
            <p>The representative is paid only on success: {feeText}. No fees are owed if no funds are recovered. Filing, notarization, and mailing costs are advanced by the representative and not separately billed to you.</p>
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

// ── Document upload widget shown to claimant after signing ────────────────────

const CLAIMANT_DOC_TYPES = [
  { value: 'id_proof', label: 'Government-issued photo ID' },
  { value: 'claim_form', label: 'Signed claim form' },
  { value: 'deed', label: 'Deed / title document' },
  { value: 'heirship', label: 'Death certificate / probate doc' },
  { value: 'poa', label: 'Power of attorney' },
  { value: 'other', label: 'Other supporting document' },
];

function ClaimantDocUpload({ claimId, agreementId }) {
  const [uploads, setUploads] = useState([]); // [{name, kind, status, file_url}]
  const [uploading, setUploading] = useState(false);
  const [selectedKind, setSelectedKind] = useState('id_proof');

  if (!claimId) return null;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      // Create a ClaimDocument record tied to this claim
      await base44.entities.ClaimDocument.create({
        claim_id: claimId,
        name: file.name,
        kind: selectedKind,
        status: 'ready',
        required: true,
        source: 'claimant_upload',
        file_url,
        notes: `Uploaded by claimant via sign link${agreementId ? ` (agreement ${agreementId})` : ''}`,
      });
      setUploads((prev) => [...prev, { name: file.name, kind: selectedKind, file_url }]);
      toast.success(`${file.name} uploaded successfully.`);
      // Reset file input
      e.target.value = '';
    } catch {
      toast.error('Upload failed — please try again or contact your representative.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="p-6 space-y-5">
      <div>
        <h2 className="font-display text-xl flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Attach your documents
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Please upload your required documents below so your representative can prepare the filing packet.
          Common requirements include a photo ID and any ownership or heirship documents.
        </p>
      </div>

      {/* Document type selector */}
      <div>
        <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-2">Document type</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CLAIMANT_DOC_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setSelectedKind(t.value)}
              className={`text-left text-sm px-3 py-2.5 rounded-md border transition-colors ${
                selectedKind === t.value
                  ? 'border-primary bg-primary/5 text-primary font-medium'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Upload trigger */}
      <label className={`flex items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border p-6 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
        {uploading ? (
          <><Loader2 className="w-5 h-5 animate-spin text-primary" /><span className="text-sm text-muted-foreground">Uploading…</span></>
        ) : (
          <><Upload className="w-5 h-5 text-muted-foreground" /><span className="text-sm text-muted-foreground">Click to upload a file <span className="text-foreground font-medium">(PDF, JPG, PNG)</span></span></>
        )}
        <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={handleFile} disabled={uploading} />
      </label>

      {/* Uploaded files list */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground">Uploaded ({uploads.length})</div>
          {uploads.map((u, i) => (
            <div key={i} className="flex items-center gap-2 text-sm bg-success-soft rounded-md px-3 py-2">
              <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
              <span className="flex-1 truncate font-medium">{u.name}</span>
              <span className="text-xs text-muted-foreground">{CLAIMANT_DOC_TYPES.find(t => t.value === u.kind)?.label || u.kind}</span>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground flex items-start gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        Your files are securely stored and only accessible to your representative. They will not be shared with third parties.
      </p>
    </Card>
  );
}