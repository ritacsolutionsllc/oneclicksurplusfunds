import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, AlertTriangle, Clock, MapPin, Gavel, ExternalLink,
  Shield, HelpCircle, CalendarClock, Download, Copy, FileText, Info,
  Package, Printer, Phone, Upload
} from 'lucide-react';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import PacketCoverSheet from '@/components/packet/PacketCoverSheet';
import DocumentReadinessPanel from '@/components/packet/DocumentReadinessPanel';
import { CAPABILITY_LABELS } from '@/lib/pdfTemplateEngine';

const ROLE_LABELS = {
  owner: 'Former owner / titleholder',
  heir: 'Heir / estate representative',
  assignee: 'Assignee',
  lienholder: 'Lienholder / creditor',
  poa: 'Attorney-in-fact (POA)',
};

// Packet generation status — derived from template + rules state
function getPacketStatus(capability, rules) {
  if (!rules?.enabled) return 'not_started';
  if (capability === 'broken') return 'generation_failed';
  if (capability === 'auto_fill') return 'packet_ready';
  if (capability === 'partial_fill') return 'form_ready';
  return 'checklist_only';
}

const PACKET_STATUS_CONFIG = {
  not_started: { label: 'Not started', color: 'muted' },
  checklist_only: { label: 'Checklist only', color: 'info' },
  form_ready: { label: 'Form ready', color: 'warning' },
  packet_ready: { label: 'Packet ready', color: 'success' },
  generation_failed: { label: 'Generation failed', color: 'critical' },
};

export default function PacketOutput({ rules, county, role, checklist, redFlags, userIsPro, onStartOver, template, capability, sessionId, isAdmin }) {
  const [copied, setCopied] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [activeTab, setActiveTab] = useState('packet');

  const capCfg = CAPABILITY_LABELS[capability || 'not_configured'];
  const packetStatus = getPacketStatus(capability, rules);
  const packetStatusCfg = PACKET_STATUS_CONFIG[packetStatus] || PACKET_STATUS_CONFIG.checklist_only;

  const criticalFlags = redFlags.filter(f => f.severity === 'critical');
  const warningFlags = redFlags.filter(f => f.severity === 'warning');

  const canGeneratePdf = capability === 'auto_fill';
  const hasOfficialForm = !!(rules.official_form_url || template?.template_source_url);

  const statusColorMap = {
    success: 'bg-success-soft text-success border-success-soft',
    warning: 'bg-warning-soft text-warning border-warning-soft',
    critical: 'bg-critical-soft text-critical border-critical-soft',
    info: 'bg-info-soft text-info border-info-soft',
    muted: 'bg-muted text-muted-foreground border-border',
  };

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
      rules.filing_address ? `Mail to: ${rules.filing_address}` : '',
      rules.last_verified_at ? `Last verified: ${rules.last_verified_at}` : '',
      'Disclaimer: Confirm all details with the county office before filing.',
    ].filter(Boolean).join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleCopyAddress = () => {
    if (rules.filing_address) {
      navigator.clipboard.writeText(rules.filing_address);
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 2000);
    }
  };

  const TABS = [
    { key: 'packet', label: 'Packet' },
    { key: 'documents', label: 'Documents' },
    { key: 'cover', label: 'Cover Sheet' },
    { key: 'instructions', label: 'Filing Instructions' },
  ];

  return (
    <div className="space-y-5">
      {/* Header with packet status */}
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
          <div className="flex flex-col items-end gap-2">
            <Badge className={`${statusColorMap[packetStatusCfg.color]} text-xs px-3 py-1`}>
              {packetStatus === 'packet_ready' && <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />}
              {packetStatusCfg.label}
            </Badge>
            <Badge className={`${statusColorMap[capCfg.color]} text-[10px] px-2 py-0.5`}>
              {capCfg.label}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Tab navigation */}
      <div className="flex gap-1 border-b border-border">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB: Packet ── */}
      {activeTab === 'packet' && (
        <div className="space-y-5">
          {/* Critical flags */}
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
          {hasOfficialForm && (
            <Card className="p-5">
              <div className="flex items-center gap-2 font-semibold text-sm mb-4">
                <Gavel className="w-4 h-4 text-primary" />
                {canGeneratePdf ? 'Generated Packet' : 'Official Forms & Instructions'}
              </div>
              <div className="space-y-2">
                {canGeneratePdf ? (
                  <div className="flex items-start gap-3 rounded-md border border-success-soft bg-success-soft p-3 mb-3">
                    <CheckCircle2 className="w-4 h-4 text-success mt-0.5" />
                    <div className="text-sm text-foreground">
                      <span className="font-medium">Auto-fill ready.</span> This county's PDF template has been mapped and tested. The filled claim form can be generated.
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-md border border-border bg-muted/30 p-3 mb-3">
                    <Info className="w-4 h-4 text-muted-foreground mt-0.5" />
                    <div className="text-sm text-muted-foreground">
                      Auto-fill not yet available for this county. Download the official blank form below and complete it manually.
                    </div>
                  </div>
                )}
                {rules.official_form_url && (
                  <a href={rules.official_form_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors">
                    <span className="text-sm font-medium text-primary">
                      {canGeneratePdf ? 'Download Pre-filled Claim Form' : 'Download Official Blank Claim Form'}
                    </span>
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

          {/* Filing — quick reference */}
          {(rules.filing_office || rules.filing_address) && (
            <Card className="p-5">
              <div className="flex items-center gap-2 font-semibold text-sm mb-4">
                <MapPin className="w-4 h-4 text-primary" /> Where to File
              </div>
              <div className="space-y-2 text-sm">
                {rules.filing_office && <InfoRow label="Office" value={rules.filing_office} />}
                {rules.filing_address && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Address</span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-right max-w-xs">{rules.filing_address}</span>
                      <button onClick={handleCopyAddress} className="text-primary hover:text-primary/80">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {copiedAddr && <span className="text-xs text-success">Copied</span>}
                    </div>
                  </div>
                )}
                {rules.filing_phone && <InfoRow label="Phone" value={<a href={`tel:${rules.filing_phone}`} className="text-primary">{rules.filing_phone}</a>} />}
                {rules.filing_email && <InfoRow label="Email" value={<a href={`mailto:${rules.filing_email}`} className="text-primary">{rules.filing_email}</a>} />}
                {rules.filing_methods?.length > 0 && <InfoRow label="Methods" value={rules.filing_methods.join(', ')} />}
              </div>
            </Card>
          )}

          {/* Actions */}
          {userIsPro ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Button variant="outline" onClick={handleCopy} className="text-sm">
                <Copy className="w-4 h-4 mr-2" /> {copied ? 'Copied!' : 'Copy Checklist'}
              </Button>
              <Button variant="outline" onClick={() => window.print()} className="text-sm">
                <Printer className="w-4 h-4 mr-2" /> Print Packet
              </Button>
              <Link to="/workspace">
                <Button variant="outline" className="w-full text-sm">
                  <Package className="w-4 h-4 mr-2" /> Open in Workspace
                </Button>
              </Link>
              {rules.filing_phone && (
                <a href={`tel:${rules.filing_phone}`}>
                  <Button variant="ghost" className="w-full text-sm text-muted-foreground">
                    <Phone className="w-4 h-4 mr-2" /> Call County Office
                  </Button>
                </a>
              )}
            </div>
          ) : (
            <UpgradeCTA
              title="Save this packet and track the claim"
              description="Upgrade to Pro to save your checklist, open a claim file, track deadlines, and get document templates pre-filled for this county."
              compact={false}
            />
          )}

          {/* Disclaimer */}
          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
            <CalendarClock className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold text-foreground">Disclaimer:</span> County forms and filing procedures change over time.
              {rules.last_verified_at && <> Rules verified <span className="font-medium text-foreground">{rules.last_verified_at}</span>{rules.verified_by ? ` by ${rules.verified_by}` : ''}.</>}
              {' '}Always confirm the current form, address, and deadline with the county office before submitting.
            </span>
          </div>
        </div>
      )}

      {/* ── TAB: Documents ── */}
      {activeTab === 'documents' && (
        <DocumentReadinessPanel
          county={county}
          checklist={checklist}
          claimantRole={role}
          sessionId={sessionId}
          userIsAdmin={isAdmin}
        />
      )}

      {/* ── TAB: Cover Sheet ── */}
      {activeTab === 'cover' && (
        <PacketCoverSheet
          rules={rules}
          county={county}
          role={role}
          checklist={checklist}
          redFlags={redFlags}
          capability={capability}
          template={template}
        />
      )}

      {/* ── TAB: Filing Instructions ── */}
      {activeTab === 'instructions' && (
        <FilingInstructionsSheet rules={rules} county={county} />
      )}

      <div className="flex justify-start">
        <Button variant="ghost" size="sm" onClick={onStartOver}>Start over</Button>
      </div>
    </div>
  );
}

function FilingInstructionsSheet({ rules, county }) {
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-4">Filing Instructions — {county?.name}, {county?.state}</div>
        <div className="space-y-3 text-sm">
          {rules.filing_methods?.length > 0 && <InfoRow label="Accepted filing methods" value={rules.filing_methods.join(', ')} />}
          {rules.filing_office && <InfoRow label="Filing office" value={rules.filing_office} />}
          {rules.filing_address && <InfoRow label="Mailing address" value={rules.filing_address} />}
          {rules.filing_phone && <InfoRow label="Phone" value={<a href={`tel:${rules.filing_phone}`} className="text-primary">{rules.filing_phone}</a>} />}
          {rules.filing_email && <InfoRow label="Email" value={<a href={`mailto:${rules.filing_email}`} className="text-primary">{rules.filing_email}</a>} />}
          <div className="border-t border-border pt-3 mt-3 space-y-2">
            <InfoRow label="Originals required" value={rules.notary_required ? 'Yes — notarized originals' : 'Confirm with county'} highlight={rules.notary_required} />
            <InfoRow label="Notarization" value={rules.notary_required ? 'Required on all documents' : 'Not required'} highlight={rules.notary_required} />
            <InfoRow label="Separate form per parcel" value={rules.requires_separate_form_per_parcel ? 'Yes — file separately for each parcel' : 'No'} highlight={rules.requires_separate_form_per_parcel} />
            <InfoRow label="Separate form per owner" value={rules.requires_separate_form_per_owner ? 'Yes — each party must file separately' : 'No'} highlight={rules.requires_separate_form_per_owner} />
          </div>
        </div>
      </Card>

      {rules.county_warnings?.length > 0 && (
        <Card className="p-5">
          <div className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Info className="w-4 h-4 text-muted-foreground" /> County Notes
          </div>
          <div className="space-y-1.5">
            {rules.county_warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-2 flex-shrink-0" />
                {w}
              </div>
            ))}
          </div>
        </Card>
      )}

      {rules.red_flags?.length > 0 && (
        <Card className="p-5">
          <div className="font-semibold text-sm mb-3 flex items-center gap-2 text-critical">
            <Shield className="w-4 h-4" /> Red Flags
          </div>
          <div className="space-y-1.5">
            {rules.red_flags.map((f, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                {typeof f === 'string' ? f : f.message}
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-warning" />
        <span>Always verify official county requirements before submitting. This information is provided as a convenience and may not reflect the most current county procedures.</span>
      </div>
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