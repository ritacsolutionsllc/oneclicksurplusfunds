import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, AlertTriangle, Clock, MapPin, Gavel, ExternalLink,
  Shield, HelpCircle, CalendarClock, Download, Copy, FileText, Info
} from 'lucide-react';
import UpgradeCTA from '@/components/common/UpgradeCTA';

const ROLE_LABELS = {
  owner: 'Former owner / titleholder',
  heir: 'Heir / estate representative',
  assignee: 'Assignee',
  lienholder: 'Lienholder / creditor',
  poa: 'Attorney-in-fact (POA)',
};

export default function PacketOutput({ rules, county, role, checklist, redFlags, userIsPro, onStartOver }) {
  const [copied, setCopied] = useState(false);

  const criticalFlags = redFlags.filter(f => f.severity === 'critical');
  const warningFlags = redFlags.filter(f => f.severity === 'warning');

  const handleCopy = () => {
    const text = [
      `County Packet: ${county?.name}, ${county?.state}`,
      `Role: ${ROLE_LABELS[role]}`,
      `Claim type: ${rules.claim_type?.replace(/_/g, ' ')}`,
      `Deadline: ${rules.deadline_rule}`,
      '',
      'Required Documents:',
      ...checklist.map((item, i) => `${i + 1}. ${item.doc}${item.why ? ` — ${item.why}` : ''}`),
      '',
      rules.last_verified_at ? `Last verified: ${rules.last_verified_at}` : '',
      'Disclaimer: Confirm all details with the county office before filing.',
    ].filter(Boolean).join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <Card className="p-5 border-primary/30 bg-primary/5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="text-[10px] tracking-widest uppercase text-primary mb-1">Packet Generated</div>
            <h2 className="font-display text-2xl">{county?.name}, {county?.state}</h2>
            <div className="text-sm text-muted-foreground mt-1">
              {ROLE_LABELS[role]} · {rules.claim_type?.replace(/_/g, ' ')}
            </div>
            {rules.state_law && (
              <div className="text-xs text-muted-foreground italic mt-1">{rules.state_law}</div>
            )}
          </div>
          <Badge className="bg-success-soft text-success border-success-soft text-xs px-3 py-1">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Checklist ready
          </Badge>
        </div>
      </Card>

      {/* Critical red flags — top of output */}
      {criticalFlags.length > 0 && (
        <div className="rounded-lg border border-critical-soft bg-critical-soft p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm text-critical">
            <Shield className="w-4 h-4" /> Critical Warnings — Read Before Filing
          </div>
          {criticalFlags.map((f, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-foreground">
              <AlertTriangle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
              {f.message}
            </div>
          ))}
        </div>
      )}

      {/* Warning flags */}
      {warningFlags.length > 0 && (
        <div className="rounded-lg border border-warning-soft bg-warning-soft p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm text-warning">
            <AlertTriangle className="w-4 h-4" /> Filing Cautions
          </div>
          {warningFlags.map((f, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-warning mt-2 flex-shrink-0" />
              {f.message}
            </div>
          ))}
        </div>
      )}

      {/* County warnings */}
      {rules.county_warnings?.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium mb-2">
            <Info className="w-4 h-4 text-muted-foreground" /> County Notes
          </div>
          {rules.county_warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-2 flex-shrink-0" />
              {w}
            </div>
          ))}
        </div>
      )}

      {/* Deadline */}
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">Filing Deadline</div>
            <div className="text-sm text-muted-foreground mt-1">{rules.deadline_rule || 'Manual deadline confirmation required — contact the county office.'}</div>
            {rules.deadline_type === 'manual_review_required' && (
              <div className="text-xs text-warning mt-1">⚠ Exact date cannot be calculated automatically — confirm with county before filing</div>
            )}
            {rules.state_law && (
              <div className="text-xs text-muted-foreground mt-1 italic">{rules.state_law}</div>
            )}
          </div>
        </div>
      </Card>

      {/* Required documents checklist */}
      <Card className="p-5">
        <div className="flex items-center gap-2 font-semibold text-sm mb-4">
          <FileText className="w-4 h-4 text-primary" />
          Required Documents Checklist
          <Badge variant="secondary" className="ml-auto text-[10px]">{checklist.length} items</Badge>
        </div>
        <div className="space-y-3">
          {checklist.map((item, i) => (
            <div key={i} className="flex items-start gap-3 text-sm">
              <div className={`w-5 h-5 rounded border-2 flex-shrink-0 mt-0.5 ${item.conditional ? 'border-warning' : 'border-border'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-foreground font-medium">{item.doc}</span>
                  {item.conditional && (
                    <Badge variant="outline" className="text-[10px] py-0 px-1.5 text-warning border-warning">conditional</Badge>
                  )}
                </div>
                {item.why && (
                  <div className="text-xs text-muted-foreground mt-0.5 flex items-start gap-1">
                    <HelpCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                    {item.why}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Official forms */}
      {(rules.official_form_url || rules.instructions_url || rules.assignment_form_url) && (
        <Card className="p-5">
          <div className="flex items-center gap-2 font-semibold text-sm mb-4">
            <Gavel className="w-4 h-4 text-primary" />
            Official Forms & Instructions
          </div>
          <div className="space-y-2">
            {rules.official_form_url && (
              <a href={rules.official_form_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium text-primary">Download / View County Claim Form</span>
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
            {rules.assignment_form_url && (
              <a href={rules.assignment_form_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium text-primary">Assignment Form</span>
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
              </a>
            )}
          </div>
        </Card>
      )}

      {/* Filing instructions */}
      {(rules.filing_office || rules.filing_address || rules.filing_phone || rules.filing_email) && (
        <Card className="p-5">
          <div className="flex items-center gap-2 font-semibold text-sm mb-4">
            <MapPin className="w-4 h-4 text-primary" />
            Where to File
          </div>
          <div className="space-y-2 text-sm">
            {rules.filing_office && (
              <div className="flex justify-between"><span className="text-muted-foreground">Office</span><span className="font-medium text-right max-w-xs">{rules.filing_office}</span></div>
            )}
            {rules.filing_address && (
              <div className="flex justify-between"><span className="text-muted-foreground">Address</span><span className="font-medium text-right max-w-xs">{rules.filing_address}</span></div>
            )}
            {rules.filing_phone && (
              <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><a href={`tel:${rules.filing_phone}`} className="font-medium text-primary">{rules.filing_phone}</a></div>
            )}
            {rules.filing_email && (
              <div className="flex justify-between"><span className="text-muted-foreground">Email</span><a href={`mailto:${rules.filing_email}`} className="font-medium text-primary">{rules.filing_email}</a></div>
            )}
            {rules.filing_methods?.length > 0 && (
              <div className="flex justify-between"><span className="text-muted-foreground">Filing methods</span><span className="font-medium">{rules.filing_methods.join(', ')}</span></div>
            )}
          </div>
        </Card>
      )}

      {/* Actions */}
      {userIsPro ? (
        <div className="flex gap-3 flex-wrap">
          <Button className="flex-1" onClick={handleCopy} variant="outline">
            <Copy className="w-4 h-4 mr-2" /> {copied ? 'Copied!' : 'Copy Checklist'}
          </Button>
          <Button className="flex-1" onClick={() => window.print()}>
            <Download className="w-4 h-4 mr-2" /> Print / Save
          </Button>
          <Link to="/workspace" className="flex-1">
            <Button variant="outline" className="w-full">Open Claim in Workspace</Button>
          </Link>
        </div>
      ) : (
        <UpgradeCTA
          title="Save this packet and track the claim"
          description="Upgrade to Pro to save your checklist, open a claim file, track deadlines, and get document templates pre-filled for this county."
          compact={false}
        />
      )}

      {/* Verified disclaimer */}
      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <CalendarClock className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span>
          <span className="font-semibold text-foreground">Disclaimer:</span> County forms and filing procedures change over time.
          {rules.last_verified_at && <> These rules were last verified on <span className="font-medium text-foreground">{rules.last_verified_at}</span>{rules.verified_by ? ` by ${rules.verified_by}` : ''}.</>}
          {' '}Always confirm the current form version, mailing address, and deadline directly with the county office before submitting any claim.
          {rules.verification_notes && <> <span className="italic">{rules.verification_notes}.</span></>}
        </span>
      </div>

      <div className="flex justify-start">
        <Button variant="ghost" size="sm" onClick={onStartOver}>Start over</Button>
      </div>
    </div>
  );
}