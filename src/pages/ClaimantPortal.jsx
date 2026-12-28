import { normalizeStage } from '@/lib/claimStageLabels';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { CheckCircle2, Clock, FileText, AlertCircle, ChevronRight, MapPin, DollarSign, Calendar, Shield, PenLine } from 'lucide-react';
import { format } from 'date-fns';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import PortalEsign from '@/components/portal/PortalEsign';

// Stage info for claimant-friendly display
const PORTAL_STAGES = {
  new_intake:           { label: 'Getting Started',       desc: 'Your claim has been received and is being reviewed.',       step: 1 },
  claimant_qualified:   { label: 'Identity Verified',     desc: 'Your identity and ownership interest has been confirmed.',  step: 2 },
  county_selected:      { label: 'County Research',       desc: 'We are researching the specific filing requirements.',      step: 2 },
  requirements_generated: { label: 'Documents Identified', desc: 'We have identified all documents needed for your claim.',  step: 3 },
  docs_in_progress:     { label: 'Gathering Documents',   desc: 'Your required documents are being collected and verified.', step: 3 },
  docs_ready:           { label: 'Documents Ready',       desc: 'All documents have been collected and reviewed.',           step: 3 },
  packet_generated:     { label: 'Packet Prepared',       desc: 'Your claim packet has been prepared for signing.',          step: 4 },
  sent_for_signature:   { label: 'Awaiting Signature',    desc: 'Your fee agreement has been sent. Please check your email.',step: 4 },
  ready_to_submit:      { label: 'Ready to File',         desc: 'Your signed packet is ready to be submitted to the county.',step: 4 },
  submitted_to_county:  { label: 'Filed with County',     desc: 'Your claim has been submitted to the county for review.',   step: 5 },
  county_review:        { label: 'Under County Review',   desc: 'The county is currently reviewing your claim.',             step: 5 },
  county_info_requested:{ label: 'Additional Info Needed',desc: 'The county has requested additional information.',          step: 5 },
  approved:             { label: 'Claim Approved!',       desc: 'Your claim has been approved by the county.',              step: 6 },
  payment_pending:      { label: 'Payment Processing',    desc: 'Your funds are being processed for disbursement.',          step: 6 },
  paid:                 { label: 'Funds Disbursed',       desc: 'Your recovery is complete. Funds have been sent.',          step: 7 },
  closed:               { label: 'Case Closed',           desc: 'This claim has been closed.',                              step: 7 },
  denied:               { label: 'Claim Denied',          desc: 'Unfortunately this claim was not approved by the county.',  step: 7 },
  expired:              { label: 'Expired',               desc: 'The filing deadline has passed for this claim.',            step: 7 },
};

const TOTAL_STEPS = 7;

const NEXT_STEPS = {
  new_intake:            ['Wait for your case manager to review your intake information', 'Be available if we need to contact you for verification'],
  claimant_qualified:    ['We are now researching county-specific requirements', 'No action needed from you at this time'],
  county_selected:       ['We are identifying required documents for your county', 'No action needed from you at this time'],
  requirements_generated:['Check your email — we may reach out about required documents', 'Be ready to provide a government-issued photo ID'],
  docs_in_progress:      ['Check your email for a document request if we need anything from you', 'Respond promptly to any requests to keep your case moving'],
  docs_ready:            ['Your documents are ready — we are preparing your claim packet', 'Watch your email for your fee agreement'],
  packet_generated:      ['Check your email for your fee agreement link', 'Review and sign your agreement as soon as possible'],
  sent_for_signature:    ['Check your email for the signature link — review it carefully', 'Sign your fee agreement to authorize us to file on your behalf'],
  ready_to_submit:       ['Your packet is being finalized for submission', 'No action needed — we will notify you once it is filed'],
  submitted_to_county:   ['Your claim is in the county queue — processing can take weeks to months', 'Watch your email for any county correspondence we forward to you'],
  county_review:         ['The county is reviewing your claim — no action needed', 'We will notify you immediately of any county decision or request'],
  county_info_requested: ['We are responding to the county information request', 'Check your email — we may need your help with additional documents'],
  approved:              ['Your claim is approved! Funds are being processed', 'Watch your email and mail for payment information'],
  payment_pending:       ['Your payment is being issued — this typically takes 2–6 weeks', 'Ensure your mailing address on file is correct'],
  paid:                  ['Congratulations! Your recovery is complete', 'Review your final settlement summary when it arrives'],
  closed:                ['This case has been resolved'],
  denied:                ['We will review potential next options with you', 'Contact your case manager if you have questions'],
  expired:               ['Unfortunately the claim window has passed for this property'],
};

function StepBar({ currentStep, totalSteps = TOTAL_STEPS }) {
  return (
    <div className="flex items-center gap-0 w-full">
      {Array.from({ length: totalSteps }).map((_, i) => {
        const step = i + 1;
        const done = step < currentStep;
        const active = step === currentStep;
        return (
          <React.Fragment key={step}>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold flex-shrink-0 border-2 transition-all
              ${done ? 'bg-success border-success text-white' : active ? 'bg-primary border-primary text-white' : 'bg-muted border-border text-muted-foreground'}`}>
              {done ? <CheckCircle2 className="w-4 h-4" /> : step}
            </div>
            {i < totalSteps - 1 && (
              <div className={`flex-1 h-0.5 ${done ? 'bg-success' : 'bg-border'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function ClaimantPortal() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [claim, setClaimData] = useState(null);
  const [claimant, setClaimant] = useState(null);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [signedDocIds, setSignedDocIds] = useState(new Set());

  useEffect(() => {
    if (!token) { setError('Invalid link. Please use the link provided by your case manager.'); setLoading(false); return; }
    (async () => {
      try {
        const res = await base44.functions.invoke('getClaimantPortalData', { token });
        if (res?.data?.error) { setError(res.data.error); return; }
        setClaimData(res?.data?.claim || null);
        setClaimant(res?.data?.claimant || null);
        setDocs(res?.data?.docs || []);
      } catch (e) {
        setError('Could not load your claim information. Please try again or contact your case manager.');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground text-sm">Loading your claim status…</p>
        </div>
      </div>
    );
  }

  if (error || !claim) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <Card className="max-w-md w-full p-8 text-center">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-4" />
          <h2 className="font-display text-2xl mb-2">Link not found</h2>
          <p className="text-muted-foreground text-sm">{error || 'This link may have expired. Please contact your case manager.'}</p>
        </Card>
      </div>
    );
  }

  const stage = normalizeStage(claim.claim_stage) || 'new_intake';
  const stageInfo = PORTAL_STAGES[stage] || PORTAL_STAGES['new_intake'];
  const nextSteps = NEXT_STEPS[stage] || [];
  const isComplete = stage === 'paid' || stage === 'closed';
  const isDenied = stage === 'denied' || stage === 'expired';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border px-6 py-4 flex items-center gap-3">
        <Shield className="w-5 h-5 text-primary" />
        <span className="font-display text-lg">OneClick SurplusFunds — Claim Status Portal</span>
        <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="w-3 h-3" /> Read-only · Secure
        </span>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-6 animate-fade-in">

        {/* Greeting */}
        <div>
          <h1 className="font-display text-3xl">
            Hello, {claimant?.first_name || claim.owner_name?.split(' ')[0] || 'Claimant'}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Here is the current status of your surplus funds recovery case.</p>
        </div>

        {/* Progress bar */}
        <Card className="p-6">
          <div className="mb-4">
            <StepBar currentStep={stageInfo.step} />
          </div>
          <div className={`mt-4 rounded-lg p-4 flex items-start gap-3 ${isComplete ? 'bg-success-soft border border-success-soft' : isDenied ? 'bg-critical-soft border border-critical-soft' : 'bg-primary/5 border border-primary/20'}`}>
            {isComplete ? <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" /> : isDenied ? <AlertCircle className="w-5 h-5 text-critical flex-shrink-0 mt-0.5" /> : <Clock className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />}
            <div>
              <div className="font-semibold">{stageInfo.label}</div>
              <p className="text-sm text-muted-foreground mt-0.5">{stageInfo.desc}</p>
            </div>
          </div>
        </Card>

        {/* Claim summary */}
        <Card className="p-6">
          <h2 className="font-display text-xl mb-4">Your Case Summary</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoRow icon={MapPin} label="Property" value={claim.property_addr || claim.county_name + ', ' + claim.state} />
            <InfoRow icon={MapPin} label="County" value={`${claim.county_name}, ${claim.state}`} />
            {claim.amount && <InfoRow icon={DollarSign} label="Est. Surplus Amount" value={`$${Number(claim.amount).toLocaleString()}`} />}
            {claim.deadline_date && <InfoRow icon={Calendar} label="Filing Deadline" value={format(new Date(claim.deadline_date), 'MMMM d, yyyy')} />}
            {claim.claim_ref && <InfoRow icon={FileText} label="Case Reference" value={claim.claim_ref} />}
          </div>
        </Card>

        {/* Next steps */}
        {nextSteps.length > 0 && (
          <Card className="p-6">
            <h2 className="font-display text-xl mb-4">Your Next Steps</h2>
            <ul className="space-y-3">
              {nextSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <ChevronRight className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Documents pending signature */}
        {docs.filter(d => d.generated_content && d.status !== 'signed').length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <PenLine className="w-5 h-5 text-primary" />
              <h2 className="font-display text-xl">Documents Awaiting Your Signature</h2>
            </div>
            {docs.filter(d => d.generated_content && d.status !== 'signed').map(doc => (
              <div key={doc.id} className="mb-6 space-y-4">
                {/* Inline document preview */}
                <Card className="p-5">
                  <div className="text-xs text-muted-foreground uppercase tracking-widest mb-3">{doc.name || doc.doc_type}</div>
                  <div
                    className="prose prose-sm max-w-none p-4 bg-white text-black rounded border border-border text-sm leading-relaxed font-serif max-h-96 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(doc.generated_content) }}
                  />
                </Card>
                {!signedDocIds.has(doc.id) ? (
                  <PortalEsign
                    doc={doc}
                    claimantName={claimant?.full_name || claim.owner_name}
                    token={token}
                    onSigned={() => setSignedDocIds(prev => new Set([...prev, doc.id]))}
                  />
                ) : (
                  <Card className="p-4 flex items-center gap-3 border-success-soft bg-success-soft/20">
                    <CheckCircle2 className="w-5 h-5 text-success" />
                    <span className="text-sm font-medium">Signed successfully — thank you!</span>
                  </Card>
                )}
              </div>
            ))}
          </div>
        )}

        {/* What we are doing */}
        <Card className="p-6 bg-muted/30">
          <h2 className="font-display text-xl mb-3">What We Are Doing</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Our team is actively working on your case. We handle all county research, document preparation, form filing, and follow-up on your behalf. You do not need to contact the county directly — we will handle everything and keep you updated at each major milestone.
          </p>
        </Card>

        {/* Footer */}
        <div className="text-center text-xs text-muted-foreground pt-4 pb-8 space-y-1">
          <p>This page is read-only and contains only your personal claim information.</p>
          <p>Questions? Contact your case manager directly.</p>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  if (!value) return null;
  const IconComp = icon;
  return (
    <div className="flex items-start gap-3">
      <IconComp className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-medium mt-0.5">{value}</div>
      </div>
    </div>
  );
}