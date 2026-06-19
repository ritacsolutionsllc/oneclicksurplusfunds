import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText, MapPin, Clock, AlertTriangle, CheckCircle2, Download,
  Copy, Phone, Mail, ExternalLink, Shield, CalendarClock
} from 'lucide-react';

const ROLE_LABELS = {
  owner: 'Former owner / titleholder',
  heir: 'Heir / estate representative',
  assignee: 'Assignee',
  lienholder: 'Lienholder / creditor',
  poa: 'Attorney-in-fact (POA)',
};

export default function PacketCoverSheet({ rules, county, role, checklist, redFlags, claimantData, capability, template }) {
  const [copiedAddr, setCopiedAddr] = useState(false);

  const copyAddress = () => {
    navigator.clipboard.writeText(rules.filing_address || '');
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2000);
  };

  const generatedAt = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const criticalFlags = redFlags.filter(f => f.severity === 'critical');
  const hasMissingDocs = checklist.filter(d => d.conditional).length > 0;

  return (
    <div className="space-y-5">
      {/* Transmittal header */}
      <Card className="p-6 border-primary/40 bg-primary/5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="text-[10px] tracking-widest uppercase text-primary mb-2">Claims Packet — Transmittal Cover Sheet</div>
            <h2 className="font-display text-3xl text-foreground">{county?.name} County, {county?.state}</h2>
            <div className="text-sm text-muted-foreground mt-1">{rules.claim_type?.replace(/_/g, ' ')}</div>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <div>Generated: {generatedAt}</div>
            {rules.last_verified_at && <div>Rules verified: {rules.last_verified_at}</div>}
          </div>
        </div>

        {/* Key fields grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <CoverField label="Claimant" value={claimantData?.full_name || '(enter on form)'} />
          <CoverField label="Role" value={ROLE_LABELS[role]} />
          <CoverField label="Parcel Number" value={claimantData?.parcel_number || '(enter on form)'} />
          <CoverField label="Claim Type" value={rules.claim_type?.replace(/_/g, ' ')} />
          <CoverField label="State Law" value={rules.state_law || '—'} />
          <CoverField label="Notarization" value={rules.notary_required ? 'Required' : 'Not required'} highlight={rules.notary_required} />
        </div>
      </Card>

      {/* Deadline */}
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-warning mt-0.5" />
          <div>
            <div className="font-semibold text-sm">Filing Deadline</div>
            <div className="text-sm text-muted-foreground mt-1">{rules.deadline_rule || 'Contact county to confirm deadline.'}</div>
            {rules.deadline_type === 'manual_review_required' && (
              <div className="text-xs text-warning mt-1 font-medium">⚠ Manual deadline confirmation required</div>
            )}
          </div>
        </div>
      </Card>

      {/* Critical warnings */}
      {criticalFlags.length > 0 && (
        <div className="rounded-lg border border-critical-soft bg-critical-soft p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm text-critical">
            <Shield className="w-4 h-4" /> Critical — Read Before Filing
          </div>
          {criticalFlags.map((f, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-foreground">
              <AlertTriangle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
              {f.message}
            </div>
          ))}
        </div>
      )}

      {/* Document summary */}
      <Card className="p-5">
        <div className="flex items-center gap-2 font-semibold text-sm mb-4">
          <FileText className="w-4 h-4 text-primary" />
          Required Documents Summary
          <Badge variant="secondary" className="ml-auto text-[10px]">{checklist.length} items</Badge>
        </div>
        <div className="space-y-1.5">
          {checklist.map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <div className={`w-4 h-4 rounded border-2 flex-shrink-0 ${item.conditional ? 'border-warning' : 'border-border'}`} />
              <span className={item.conditional ? 'text-warning' : 'text-foreground'}>{item.doc}</span>
              {item.conditional && <Badge variant="outline" className="text-[10px] py-0 px-1 text-warning border-warning">conditional</Badge>}
            </div>
          ))}
        </div>
        {hasMissingDocs && (
          <div className="mt-3 text-xs text-warning flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Some documents are conditional — confirm requirements before filing
          </div>
        )}
      </Card>

      {/* Filing instructions */}
      <Card className="p-5">
        <div className="flex items-center gap-2 font-semibold text-sm mb-4">
          <MapPin className="w-4 h-4 text-primary" />
          Filing Instructions
        </div>
        <div className="space-y-2.5 text-sm">
          {rules.filing_office && <InfoRow label="Filing Office" value={rules.filing_office} />}
          {rules.filing_address && (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Mailing Address</span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-right max-w-xs">{rules.filing_address}</span>
                <button onClick={copyAddress} className="text-primary hover:text-primary/80">
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {copiedAddr && <span className="text-xs text-success">Copied</span>}
              </div>
            </div>
          )}
          {rules.filing_phone && <InfoRow label="Phone" value={<a href={`tel:${rules.filing_phone}`} className="text-primary">{rules.filing_phone}</a>} />}
          {rules.filing_email && <InfoRow label="Email" value={<a href={`mailto:${rules.filing_email}`} className="text-primary">{rules.filing_email}</a>} />}
          {rules.filing_methods?.length > 0 && <InfoRow label="Accepted methods" value={rules.filing_methods.join(', ')} />}
          {rules.notary_required && <InfoRow label="Notarization" value="Required — have claim form notarized before submission" highlight />}
          {rules.requires_separate_form_per_parcel && <InfoRow label="Per-parcel rule" value="Separate complete packet required for each parcel" highlight />}
          {rules.requires_separate_form_per_owner && <InfoRow label="Per-owner rule" value="Each party of interest must file separately" highlight />}
        </div>
      </Card>

      {/* Official links */}
      {(rules.official_form_url || rules.instructions_url) && (
        <Card className="p-5">
          <div className="flex items-center gap-2 font-semibold text-sm mb-3">
            <ExternalLink className="w-4 h-4 text-primary" /> Official Links
          </div>
          <div className="space-y-2">
            {rules.official_form_url && (
              <a href={rules.official_form_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium text-primary">Download Official County Claim Form</span>
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
              </a>
            )}
            {rules.instructions_url && rules.instructions_url !== rules.official_form_url && (
              <a href={rules.instructions_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium text-primary">County Filing Instructions</span>
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
              </a>
            )}
          </div>
        </Card>
      )}

      {/* County warnings */}
      {rules.county_warnings?.length > 0 && (
        <Card className="p-4 space-y-1.5">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">County Notes</div>
          {rules.county_warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-2 flex-shrink-0" />
              {w}
            </div>
          ))}
        </Card>
      )}

      {/* Support note */}
      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <CalendarClock className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span>
          <span className="font-semibold text-foreground">Important:</span> Always verify the current county form version, mailing address, and deadline with the county office before submitting.
          {rules.last_verified_at && <> Rules verified {rules.last_verified_at}{rules.verified_by ? ` by ${rules.verified_by}` : ''}.</>}
          {' '}OneClickSurplusFunds is not responsible for rejections due to outdated forms or changed procedures.
        </span>
      </div>
    </div>
  );
}

function CoverField({ label, value, highlight }) {
  return (
    <div className="bg-muted/40 rounded-md p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">{label}</div>
      <div className={`text-sm font-medium ${highlight ? 'text-warning' : 'text-foreground'}`}>{value}</div>
    </div>
  );
}

function InfoRow({ label, value, highlight }) {
  return (
    <div className="flex justify-between items-start">
      <span className="text-muted-foreground shrink-0 mr-4">{label}</span>
      <span className={`font-medium text-right ${highlight ? 'text-warning' : 'text-foreground'}`}>{value}</span>
    </div>
  );
}