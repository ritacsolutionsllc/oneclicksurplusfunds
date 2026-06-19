import React from 'react';
import { Card } from '@/components/ui/card';
import { ExternalLink, CheckCircle2, XCircle, FileText, Users, Scale, ClipboardList, BadgeCheck, AlertCircle } from 'lucide-react';

const CLAIM_TYPE_LABELS = {
  tax_sale_excess_proceeds: 'Tax Sale — Excess Proceeds',
  tax_deed_surplus: 'Tax Deed — Surplus Funds',
  mortgage_foreclosure_surplus: 'Mortgage Foreclosure Surplus',
  general_unclaimed: 'General Unclaimed Property',
  other: 'Other',
};

const PACKET_COLORS = {
  complete: 'text-success bg-success-soft border-success-soft',
  partial: 'text-warning bg-warning-soft border-warning-soft',
  missing: 'text-critical bg-critical-soft border-critical-soft',
  needs_review: 'text-muted-foreground bg-muted border-border',
};

function FormLink({ href, label }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-primary hover:underline text-sm"
    >
      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
      {label}
    </a>
  );
}

function YesNo({ value }) {
  return value
    ? <span className="inline-flex items-center gap-1 text-success text-sm"><CheckCircle2 className="w-4 h-4" /> Yes</span>
    : <span className="inline-flex items-center gap-1 text-muted-foreground text-sm"><XCircle className="w-4 h-4" /> No</span>;
}

export default function CountyClaimForms({ county }) {
  const hasForms = county.claim_form_url || county.instructions_url || county.county_website
    || county.has_assignment_form || county.has_heir_estate_form || county.has_lienholder_form;

  if (!hasForms && !county.deadline_rule && !county.supporting_docs && !county.form_notes) return null;

  const supportingDocs = (county.supporting_docs || '')
    .split(';').map(s => s.trim()).filter(Boolean);

  return (
    <section>
      <h2 className="font-display text-2xl mb-3 flex items-center gap-2">
        <FileText className="w-5 h-5 text-primary" /> Claim Forms & Filing
      </h2>

      <Card className="p-6 space-y-6">
        {/* Header row: claim type + packet status + verified badge */}
        <div className="flex flex-wrap items-center gap-3">
          {county.claim_type && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
              {CLAIM_TYPE_LABELS[county.claim_type] || county.claim_type}
            </span>
          )}
          {county.packet_status && (
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${PACKET_COLORS[county.packet_status] || PACKET_COLORS.needs_review}`}>
              Packet: {county.packet_status.replace('_', ' ')}
            </span>
          )}
          {county.form_verified && (
            <span className="inline-flex items-center gap-1 text-xs text-success font-medium">
              <BadgeCheck className="w-4 h-4" />
              Links verified{county.form_last_verified_at ? ` · ${county.form_last_verified_at}` : ''}
            </span>
          )}
        </div>

        {/* Primary claim form */}
        {(county.claim_form_name || county.claim_form_url) && (
          <div>
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Primary Claim Form
            </div>
            <div className="space-y-1">
              {county.claim_form_name && (
                <div className="font-medium text-foreground">{county.claim_form_name}</div>
              )}
              <FormLink href={county.claim_form_url} label="Download / view form →" />
            </div>
          </div>
        )}

        {/* Instructions & county website */}
        {(county.instructions_url || county.county_website) && (
          <div className="flex flex-wrap gap-4">
            <FormLink href={county.instructions_url} label="Filing instructions" />
            <FormLink href={county.county_website} label="County website" />
          </div>
        )}

        {/* Deadline rule */}
        {county.deadline_rule && (
          <div>
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-1">Deadline rule</div>
            <div className="text-sm text-foreground/90 font-medium">{county.deadline_rule}</div>
          </div>
        )}

        {/* Notarization */}
        <div>
          <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-1">Notarization required</div>
          <YesNo value={county.notarization_required} />
        </div>

        {/* Supporting docs */}
        {supportingDocs.length > 0 && (
          <div>
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5" /> Supporting Documents Required
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {supportingDocs.map((doc, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-foreground/90">
                  <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  {doc}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Alternate claim pathways */}
        <div>
          <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-3 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Alternate Claim Pathways
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-foreground">Assignment Form</div>
              <YesNo value={county.has_assignment_form} />
              {county.has_assignment_form && (
                <FormLink href={county.assignment_form_url} label="Download →" />
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-foreground">Heir / Estate Form</div>
              <YesNo value={county.has_heir_estate_form} />
              {county.has_heir_estate_form && (
                <FormLink href={county.heir_estate_form_url} label="Download →" />
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-foreground">Lienholder Form</div>
              <YesNo value={county.has_lienholder_form} />
              {county.has_lienholder_form && (
                <FormLink href={county.lienholder_form_url} label="Download →" />
              )}
            </div>
          </div>
        </div>

        {/* Mailing address if different */}
        {county.mailing_address && (
          <div>
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-1">Claim submission address</div>
            <div className="text-sm text-foreground/90">{county.mailing_address}</div>
          </div>
        )}

        {/* Form notes */}
        {county.form_notes && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border">
            <AlertCircle className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground">{county.form_notes}</p>
          </div>
        )}
      </Card>
    </section>
  );
}