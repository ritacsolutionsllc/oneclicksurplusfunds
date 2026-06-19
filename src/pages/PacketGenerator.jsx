import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  FileText, ChevronRight, ChevronLeft, CheckCircle2, AlertTriangle,
  Clock, MapPin, User, Gavel, Download, ExternalLink, Shield, Info,
  CalendarClock, HelpCircle, Send
} from 'lucide-react';
import { Link } from 'react-router-dom';
import UpgradeCTA from '@/components/common/UpgradeCTA';

// ─── County-specific packet rules ────────────────────────────────────────────

const COUNTY_RULES = {
  'fresno-ca': {
    last_verified_at: '2026-06-18',
    deadline_rule: '1 year from the date of the tax sale',
    deadline_days: 365,
    notarization_required: true,
    requires_separate_form_per_parcel: false,
    photo_id_required: true,
    filing_method: 'Mail or in-person',
    filing_office: 'Fresno County Tax Collector — Excess Proceeds',
    mailing_address: '2281 Tulare St, Hall of Records Rm 105, Fresno, CA 93721',
    office_phone: '(559) 600-3482',
    office_email: null,
    claim_form_name: 'Claim for Excess Proceeds of Tax Sale',
    claim_form_url: 'https://www.co.fresno.ca.us/departments/treasurer-tax-collector/property-tax/tax-defaulted-property/excess-proceeds',
    instructions_url: 'https://www.co.fresno.ca.us/departments/treasurer-tax-collector/property-tax/tax-defaulted-property/excess-proceeds',
    claim_type: 'tax_sale_excess_proceeds',
    process_type: 'tax_sale',
    state_law: 'California Revenue & Taxation Code §4674–4676',
    red_flags: [
      'Filing window is strictly 1 year from tax sale date — no extensions',
      'Notarization required on the claim form',
      'Each party of interest must file a separate claim',
      'Lienholder must provide recorded lien documentation',
    ],
    role_docs: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county before any disbursement' },
        { doc: 'Recorded deed showing ownership', why: 'Proves your legal interest in the property at the time of the tax sale' },
        { doc: 'Completed Excess Proceeds claim form (notarized)', why: 'Fresno County requires notarization on the claim form — unnotarized submissions are rejected' },
        { doc: 'W-9 form', why: 'Required for IRS reporting on any funds paid out by the county' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county before any disbursement' },
        { doc: 'Death certificate of former owner', why: 'Establishes that the original owner is deceased and you have standing as heir' },
        { doc: 'Letters Testamentary or Letters of Administration from probate court', why: 'Proves you are the court-authorized representative of the estate' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form — unnotarized submissions are rejected' },
        { doc: 'W-9 form', why: 'Required for IRS reporting on any funds paid out by the county' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county before any disbursement' },
        { doc: 'Original notarized assignment agreement from the owner/heir', why: 'Without a notarized assignment, the county will not recognize your right to claim on behalf of the original party' },
        { doc: "Assignor's proof of ownership or lien", why: 'The county must verify that the assignor had a valid interest to assign' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form — unnotarized submissions are rejected' },
        { doc: 'W-9 form', why: 'Required for IRS reporting on any funds paid out by the county' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county before any disbursement' },
        { doc: 'Recorded deed of trust or mortgage', why: 'Proves your recorded interest in the property — unrecorded liens are not eligible' },
        { doc: 'Statement of amount due (payoff statement)', why: 'County disburses only up to the outstanding lien balance — you must document the amount owed' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form — unnotarized submissions are rejected' },
        { doc: 'W-9 form', why: 'Required for IRS reporting on any funds paid out by the county' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the county before any disbursement' },
        { doc: 'Original or certified copy of Power of Attorney', why: 'County must verify your legal authority to act on behalf of the principal' },
        { doc: "Principal's proof of interest (deed or lien)", why: 'Proves the principal has a valid claim that you are authorized to pursue' },
        { doc: 'Completed claim form (notarized)', why: 'Fresno County requires notarization on the claim form — unnotarized submissions are rejected' },
        { doc: 'W-9 form', why: 'Required for IRS reporting on any funds paid out by the county' },
      ],
    },
  },
  'kern-ca': {
    last_verified_at: '2026-06-18',
    deadline_rule: '1 year from the date of the tax sale',
    deadline_days: 365,
    notarization_required: true,
    requires_separate_form_per_parcel: false,
    photo_id_required: true,
    filing_method: 'Mail or in-person',
    filing_office: 'Kern County Treasurer-Tax Collector',
    mailing_address: '1115 Truxtun Ave, Bakersfield, CA 93301',
    office_phone: '(661) 868-3490',
    office_email: null,
    claim_form_name: 'Claim for Excess Proceeds',
    claim_form_url: 'https://www.kerncounty.com/government/tax-collector/excess-proceeds',
    instructions_url: 'https://www.kerncounty.com/government/tax-collector/excess-proceeds',
    claim_type: 'tax_sale_excess_proceeds',
    process_type: 'tax_sale',
    state_law: 'California Revenue & Taxation Code §4674–4676',
    red_flags: [
      '1-year hard deadline from date of sale',
      'Notarization is mandatory for all filers',
      'Lienholders must submit recorded proof of lien',
      'No online filing — mail or in-person only',
    ],
    role_docs: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded deed (chain of title)', why: 'Proves your ownership interest in the property at the time of sale' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Death certificate', why: 'Establishes that the former owner is deceased and you have standing as an heir' },
        { doc: 'Probate court order or Letters Testamentary', why: 'Proves your authority to represent the estate — required if estate has gone through probate' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Notarized assignment from original party of interest', why: 'Kern County will not recognize an assignment that is not notarized' },
        { doc: 'Underlying proof of interest', why: 'The assignor must have had a valid claim — the county will verify this' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded lien or deed of trust', why: 'Only recorded liens qualify — verify recording before filing' },
        { doc: 'Current payoff/amount-due statement', why: 'County disburses only up to your documented lien balance' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded or certified Power of Attorney', why: 'County must verify your legal authority to act on behalf of the principal' },
        { doc: "Principal's interest documentation", why: 'Shows the principal has a valid underlying claim you are authorized to pursue' },
        { doc: 'Completed claim form (notarized)', why: 'Kern County mandates notarization — unnotarized forms will be returned' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
    },
  },
  'orange-ca': {
    last_verified_at: '2026-06-18',
    deadline_rule: '1 year from the date the tax deed is recorded',
    deadline_days: 365,
    notarization_required: true,
    requires_separate_form_per_parcel: true,
    photo_id_required: true,
    filing_method: 'Mail or in-person',
    filing_office: 'Orange County Treasurer-Tax Collector',
    mailing_address: '12 Civic Center Plaza, Room 104, Santa Ana, CA 92701',
    office_phone: '(714) 834-3411',
    office_email: 'ttc@ttc.ocgov.com',
    claim_form_name: 'Excess Proceeds Claim Form for Parties of Interest',
    claim_form_url: 'https://www.octreasurer.com/ttc/property-tax/defaulted-property-tax-sale/excess-proceeds-claim',
    instructions_url: 'https://www.octreasurer.com/ttc/property-tax/defaulted-property-tax-sale/excess-proceeds-claim',
    claim_type: 'tax_sale_excess_proceeds',
    process_type: 'tax_sale',
    state_law: 'California Revenue & Taxation Code §4674–4676',
    red_flags: [
      '1-year deadline runs from deed recordation, not the sale date',
      'County uses their own specific form — generic forms not accepted',
      'Notarization required for all roles',
      'Contact office first to confirm current form version',
    ],
    role_docs: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded deed or other title evidence', why: 'Proves your legal ownership interest at the time of sale' },
        { doc: 'Orange County\'s "Excess Proceeds Claim Form for Parties of Interest" (notarized)', why: 'Orange County does NOT accept generic forms — use only their specific form, notarized' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Death certificate', why: 'Establishes that the former owner is deceased and you have heirship standing' },
        { doc: 'Letters Testamentary or probate documentation', why: 'Proves court-authorized authority to represent the estate' },
        { doc: 'County claim form (notarized)', why: 'Orange County does NOT accept generic forms — use only their specific form, notarized' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Notarized assignment agreement', why: 'Assignment must be notarized — county will reject unsigned or unnotarized transfers' },
        { doc: "Assignor's original proof of interest", why: 'Proves the assignor had a valid claim that can legally be transferred' },
        { doc: 'County claim form (notarized)', why: 'Orange County does NOT accept generic forms — use only their specific form, notarized' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Recorded deed of trust or judgment lien', why: 'Only recorded liens qualify — confirm recording date precedes the tax sale' },
        { doc: 'Beneficiary statement or amount-due statement', why: 'County disburses only up to your documented lien balance' },
        { doc: 'County claim form (notarized)', why: 'Orange County does NOT accept generic forms — use only their specific form, notarized' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required before any county disbursement' },
        { doc: 'Durable Power of Attorney (recorded or certified)', why: 'County must verify your authority to act — a non-durable POA may be rejected' },
        { doc: "Principal's proof of interest", why: 'Proves the principal has a valid underlying claim you are authorized to pursue' },
        { doc: 'County claim form (notarized)', why: 'Orange County does NOT accept generic forms — use only their specific form, notarized' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds' },
      ],
    },
  },
  'brevard-fl': {
    last_verified_at: '2026-06-18',
    deadline_rule: '120 days from the date the tax deed is issued',
    deadline_days: 120,
    notarization_required: true,
    requires_separate_form_per_parcel: true,
    photo_id_required: true,
    filing_method: 'In-person or mail to Clerk of Court',
    filing_office: "Brevard County Clerk of Courts",
    mailing_address: '700 S. Park Ave, Titusville, FL 32780',
    office_phone: '(321) 637-5413',
    office_email: null,
    claim_form_name: 'Claim for Surplus Funds (Tax Deed)',
    claim_form_url: 'https://www.brevardclerk.us/tax-deeds',
    instructions_url: 'https://www.brevardclerk.us/tax-deeds',
    claim_type: 'tax_deed_surplus',
    process_type: 'tax_deed',
    state_law: 'Florida Statute §197.582',
    red_flags: [
      'Florida has a strict 120-day window from tax deed issuance — much shorter than CA',
      'Surplus is held by the Clerk of Courts, not the Tax Collector',
      'Competing claims are adjudicated — lienholders and owners may both have claims',
      'Court may be required if multiple parties file — budget for legal costs',
      'Notarization required; originals may be required in person',
    ],
    role_docs: {
      owner: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts before any disbursement' },
        { doc: 'Evidence of ownership (recorded deed or title search)', why: 'Establishes your legal interest in the property at the time the tax deed was issued' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim — the Clerk will reject unnotarized submissions' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds paid by the Clerk' },
        { doc: 'Certificate showing homestead status (if applicable)', why: 'Homestead status may affect priority in competing claims — document it if applicable' },
      ],
      heir: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts before any disbursement' },
        { doc: 'Death certificate', why: 'Establishes that the former owner is deceased and you have heirship standing' },
        { doc: 'Letters of Administration or court order establishing heirship', why: 'Florida courts require formal authority to act for an estate — informal heirship claims are typically rejected' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim — the Clerk will reject unnotarized submissions' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds paid by the Clerk' },
      ],
      assignee: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts before any disbursement' },
        { doc: 'Notarized assignment of rights from former owner or heir', why: 'The Clerk requires a notarized assignment — verbal or unsigned transfers are not recognized' },
        { doc: "Assignor's proof of ownership", why: 'The Clerk must verify the assignor had a valid, transferable interest' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim — the Clerk will reject unnotarized submissions' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds paid by the Clerk' },
      ],
      lienholder: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts before any disbursement' },
        { doc: 'Recorded mortgage, lien, or judgment', why: 'Only recorded liens qualify — the recording date must precede the tax deed issuance' },
        { doc: 'Amount-due statement / payoff figure', why: 'Clerk disburses only up to your documented lien balance — competing claimants may challenge a higher figure' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim — the Clerk will reject unnotarized submissions' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds paid by the Clerk' },
      ],
      poa: [
        { doc: 'Government-issued photo ID', why: 'Identity verification required by the Clerk of Courts before any disbursement' },
        { doc: 'Original Power of Attorney (durable, notarized)', why: 'Florida courts require a durable, notarized POA — non-durable or unnotarized POAs will be rejected' },
        { doc: "Principal's evidence of interest", why: 'Proves the principal has a valid underlying claim you are authorized to pursue' },
        { doc: 'Completed claim form (notarized)', why: 'Florida Statute §197.582 requires a notarized claim — the Clerk will reject unnotarized submissions' },
        { doc: 'W-9 form', why: 'Required for IRS 1099 reporting on surplus proceeds paid by the Clerk' },
      ],
    },
  },
};

// ─── Intake step config ───────────────────────────────────────────────────────

const CLAIMANT_ROLES = [
  { value: 'owner', label: 'Former owner / titleholder', desc: 'You held title to the property at the time of sale' },
  { value: 'heir', label: 'Heir / estate representative', desc: 'The former owner is deceased — you represent the estate' },
  { value: 'assignee', label: 'Assignee', desc: 'The owner or heir assigned their claim rights to you' },
  { value: 'lienholder', label: 'Lienholder / creditor', desc: 'You held a recorded mortgage, lien, or judgment on the property' },
  { value: 'poa', label: 'Attorney-in-fact (POA)', desc: 'You are authorized to act on behalf of the owner or heir via Power of Attorney' },
];

// ─── Steps ────────────────────────────────────────────────────────────────────

const STEPS = ['Jurisdiction', 'Your Role', 'Basis of Claim', 'Packet'];

// ─── Main component ───────────────────────────────────────────────────────────

export default function PacketGenerator() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);

  const { data: counties = [] } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
  });

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    state: '',
    county_slug: '',
    claim_type: '',
    parcel_number: '',
    sale_date: '',
    claimant_role: '',
    ownership_recorded: '',
    lien_recorded: '',
    owner_deceased: '',
    has_probate: '',
    claim_assigned: '',
    is_homestead: '',
    has_poa: '',
  });

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const availableStates = useMemo(() => {
    const supported = Object.keys(COUNTY_RULES).map(slug => {
      const [, st] = slug.split('-');
      return st.toUpperCase();
    });
    return [...new Set(supported)].sort();
  }, []);

  const availableCounties = useMemo(() => {
    return counties.filter(c => {
      const slug = c.slug;
      return COUNTY_RULES[slug] && (!form.state || c.state === form.state);
    });
  }, [counties, form.state]);

  const selectedCountyRules = form.county_slug ? COUNTY_RULES[form.county_slug] : null;
  const selectedCounty = counties.find(c => c.slug === form.county_slug);

  const canProceedStep0 = form.state && form.county_slug;
  const canProceedStep1 = !!form.claimant_role;
  const canProceedStep2 = true; // basis questions are optional enrichment

  const requiredDocs = useMemo(() => {
    if (!selectedCountyRules || !form.claimant_role) return [];
    const base = selectedCountyRules.role_docs[form.claimant_role] || [];
    const extras = [];
    if (form.owner_deceased === 'yes' && !base.some(d => d.doc?.includes('Death certificate'))) {
      extras.push({ doc: 'Death certificate of former owner', why: 'Owner is deceased — required to establish heirship standing' });
    }
    if (form.has_probate === 'yes' && !base.some(d => d.doc?.includes('Letters'))) {
      extras.push({ doc: 'Letters Testamentary or Letters of Administration', why: 'Probate has been opened — court authority document required' });
    }
    if (form.is_homestead === 'yes') {
      extras.push({ doc: 'Documentation supporting homestead exemption claim', why: 'Homestead status may affect priority in competing claims' });
    }
    return [...base, ...extras];
  }, [selectedCountyRules, form]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Document Generator"
        title="County Packet Generator"
        description="Answer a few questions and get a county-specific document checklist, filing instructions, and submission guide."
      />

      <div className="max-w-3xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        {/* Step indicator */}
        <div className="flex items-center gap-2">
          {STEPS.map((label, i) => (
            <React.Fragment key={label}>
              <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                i === step ? 'text-primary' : i < step ? 'text-success' : 'text-muted-foreground'
              }`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  i === step ? 'bg-primary text-primary-foreground' :
                  i < step ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground'
                }`}>
                  {i < step ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <span className="hidden sm:inline">{label}</span>
              </div>
              {i < STEPS.length - 1 && <div className={`flex-1 h-px ${i < step ? 'bg-success/40' : 'bg-border'}`} />}
            </React.Fragment>
          ))}
        </div>

        {/* ── Step 0: Jurisdiction ── */}
        {step === 0 && (
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl mb-1">Where is the property located?</h2>
              <p className="text-sm text-muted-foreground">Select the state and county to load county-specific rules.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1.5">State</label>
                <Select value={form.state} onValueChange={v => { set('state', v); set('county_slug', ''); }}>
                  <SelectTrigger><SelectValue placeholder="Select state…" /></SelectTrigger>
                  <SelectContent>
                    {availableStates.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1.5">County</label>
                <Select value={form.county_slug} onValueChange={v => set('county_slug', v)} disabled={!form.state}>
                  <SelectTrigger><SelectValue placeholder={form.state ? 'Select county…' : 'Select state first'} /></SelectTrigger>
                  <SelectContent>
                    {availableCounties.map(c => <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedCountyRules && (
              <div className="space-y-3">
                <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    <MapPin className="w-4 h-4 text-primary" />
                    {selectedCounty?.name}, {selectedCounty?.state} — County rules loaded
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-muted-foreground text-xs mt-2">
                    <span><span className="text-foreground font-medium">Claim type:</span> {selectedCountyRules.claim_type.replace(/_/g, ' ')}</span>
                    <span><span className="text-foreground font-medium">Deadline:</span> {selectedCountyRules.deadline_rule}</span>
                    <span><span className="text-foreground font-medium">Notarization:</span> {selectedCountyRules.notarization_required ? 'Required' : 'Not required'}</span>
                    <span><span className="text-foreground font-medium">Filing:</span> {selectedCountyRules.filing_method}</span>
                  </div>
                  {selectedCountyRules.last_verified_at && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1 border-t border-border mt-2">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Rules last verified: <span className="font-medium text-foreground">{selectedCountyRules.last_verified_at}</span>
                      <span className="mx-1">·</span>
                      Always confirm the current form and instructions directly with the county office before filing.
                    </div>
                  )}
                </div>
                {selectedCountyRules.notarization_required && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-warning-soft bg-warning-soft px-4 py-3">
                    <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-foreground">
                      <span className="font-semibold">Notarization required.</span> You must have your claim form notarized before submission. Contact a licensed notary before filing — the county will reject unnotarized forms without appeal.
                    </div>
                  </div>
                )}
                {selectedCountyRules.requires_separate_form_per_parcel && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-critical-soft bg-critical-soft px-4 py-3">
                    <AlertTriangle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-foreground">
                      <span className="font-semibold">Separate form required per parcel.</span> If your claim involves more than one parcel or property, you must submit a separate, complete claim packet for each parcel. A single combined form will be rejected.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={() => setStep(1)} disabled={!canProceedStep0}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </Card>
        )}

        {/* ── Step 1: Claimant Role ── */}
        {step === 1 && (
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl mb-1">What is your role in this claim?</h2>
              <p className="text-sm text-muted-foreground">Your role determines which documents you need to submit.</p>
            </div>

            <div className="space-y-3">
              {CLAIMANT_ROLES.map(role => (
                <button
                  key={role.value}
                  onClick={() => set('claimant_role', role.value)}
                  className={`w-full text-left rounded-lg border p-4 transition-colors ${
                    form.claimant_role === role.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/40 hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                      form.claimant_role === role.value ? 'border-primary bg-primary' : 'border-muted-foreground'
                    }`} />
                    <div>
                      <div className="font-medium text-sm">{role.label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{role.desc}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(0)}><ChevronLeft className="w-4 h-4 mr-1" /> Back</Button>
              <Button onClick={() => setStep(2)} disabled={!canProceedStep1}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </Card>
        )}

        {/* ── Step 2: Basis of Claim ── */}
        {step === 2 && (
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl mb-1">Tell us more about your claim</h2>
              <p className="text-sm text-muted-foreground">These answers help customize your document checklist. All optional.</p>
            </div>

            <div className="space-y-4">
              {(form.claimant_role === 'heir' || form.claimant_role === 'poa') && (
                <BasisQuestion
                  label="Is the original owner deceased?"
                  value={form.owner_deceased}
                  onChange={v => set('owner_deceased', v)}
                />
              )}
              {(form.claimant_role === 'heir') && (
                <BasisQuestion
                  label="Has probate been opened for the estate?"
                  value={form.has_probate}
                  onChange={v => set('has_probate', v)}
                />
              )}
              {form.claimant_role === 'owner' && (
                <BasisQuestion
                  label="Was your ownership interest recorded (deed on file)?"
                  value={form.ownership_recorded}
                  onChange={v => set('ownership_recorded', v)}
                />
              )}
              {form.claimant_role === 'lienholder' && (
                <BasisQuestion
                  label="Was the lien or mortgage recorded with the county?"
                  value={form.lien_recorded}
                  onChange={v => set('lien_recorded', v)}
                />
              )}
              {form.claimant_role === 'assignee' && (
                <BasisQuestion
                  label="Has the assignment agreement been notarized?"
                  value={form.claim_assigned}
                  onChange={v => set('claim_assigned', v)}
                />
              )}
              <BasisQuestion
                label="Was the property a primary residence / homestead?"
                value={form.is_homestead}
                onChange={v => set('is_homestead', v)}
              />
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}><ChevronLeft className="w-4 h-4 mr-1" /> Back</Button>
              <Button onClick={() => setStep(3)}>
                Generate Packet <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </Card>
        )}

        {/* ── Step 3: Packet Output ── */}
        {step === 3 && selectedCountyRules && (
          <div className="space-y-5">
            {/* Header summary */}
            <Card className="p-5 border-primary/30 bg-primary/5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <div className="text-[10px] tracking-widest uppercase text-primary mb-1">Packet Generated</div>
                  <h2 className="font-display text-2xl">{selectedCounty?.name}, {selectedCounty?.state}</h2>
                  <div className="text-sm text-muted-foreground mt-1">
                    {CLAIMANT_ROLES.find(r => r.value === form.claimant_role)?.label} · {selectedCountyRules.claim_type.replace(/_/g, ' ')}
                  </div>
                </div>
                <Badge className="bg-success-soft text-success border-success-soft text-xs px-3 py-1">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Checklist ready
                </Badge>
              </div>
            </Card>

            {/* Filing deadline */}
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">Filing Deadline</div>
                  <div className="text-sm text-muted-foreground mt-1">{selectedCountyRules.deadline_rule}</div>
                  <div className="text-xs text-muted-foreground mt-1 italic">{selectedCountyRules.state_law}</div>
                </div>
              </div>
            </Card>

            {/* Notarization warning */}
            {selectedCountyRules.notarization_required && (
              <div className="flex items-start gap-3 rounded-lg border border-warning-soft bg-warning-soft p-4">
                <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <span className="font-semibold text-foreground">Notarization required.</span>{' '}
                  <span className="text-muted-foreground">Your claim form must be signed and notarized before submission. Do not submit an unnotarized form — it will be rejected.</span>
                </div>
              </div>
            )}

            {/* Red flags */}
            {selectedCountyRules.red_flags?.length > 0 && (
              <Card className="p-5">
                <div className="flex items-center gap-2 font-semibold text-sm mb-3">
                  <Shield className="w-4 h-4 text-critical" />
                  Red Flags Before You File
                </div>
                <ul className="space-y-2">
                  {selectedCountyRules.red_flags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="w-1.5 h-1.5 rounded-full bg-critical mt-2 flex-shrink-0" />
                      {flag}
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* Notarization + parcel warnings on packet output too */}
            {selectedCountyRules.requires_separate_form_per_parcel && (
              <div className="flex items-start gap-3 rounded-lg border border-critical-soft bg-critical-soft p-4">
                <AlertTriangle className="w-5 h-5 text-critical flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <span className="font-semibold text-foreground">Separate packet required per parcel.</span>{' '}
                  <span className="text-muted-foreground">If your claim covers more than one parcel, file a complete, separate packet for each one. Combining parcels into one submission will result in rejection.</span>
                </div>
              </div>
            )}

            {/* Required documents checklist */}
            <Card className="p-5">
              <div className="flex items-center gap-2 font-semibold text-sm mb-4">
                <FileText className="w-4 h-4 text-primary" />
                Required Documents Checklist
                <Badge variant="secondary" className="ml-auto text-[10px]">{requiredDocs.length} items</Badge>
              </div>
              <div className="space-y-3">
                {requiredDocs.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm">
                    <div className="w-5 h-5 rounded border-2 border-border flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="text-foreground font-medium">{item.doc}</div>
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

            {/* County form link */}
            <Card className="p-5">
              <div className="flex items-center gap-2 font-semibold text-sm mb-4">
                <Gavel className="w-4 h-4 text-primary" />
                Official County Form
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Form name</span>
                  <span className="font-medium text-foreground">{selectedCountyRules.claim_form_name}</span>
                </div>
                <a
                  href={selectedCountyRules.claim_form_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors"
                >
                  <span className="text-sm font-medium text-primary">Download / View County Claim Form</span>
                  <ExternalLink className="w-4 h-4 text-muted-foreground" />
                </a>
                {selectedCountyRules.instructions_url !== selectedCountyRules.claim_form_url && (
                  <a
                    href={selectedCountyRules.instructions_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/50 transition-colors"
                  >
                    <span className="text-sm font-medium text-primary">County Filing Instructions</span>
                    <ExternalLink className="w-4 h-4 text-muted-foreground" />
                  </a>
                )}
              </div>
            </Card>

            {/* Filing instructions */}
            <Card className="p-5">
              <div className="flex items-center gap-2 font-semibold text-sm mb-4">
                <MapPin className="w-4 h-4 text-primary" />
                Where to File
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Office</span>
                  <span className="font-medium">{selectedCountyRules.filing_office}</span>
                </div>
                {selectedCountyRules.mailing_address && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Address</span>
                    <span className="font-medium text-right max-w-xs">{selectedCountyRules.mailing_address}</span>
                  </div>
                )}
                {selectedCountyRules.office_phone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phone</span>
                    <a href={`tel:${selectedCountyRules.office_phone}`} className="font-medium text-primary">{selectedCountyRules.office_phone}</a>
                  </div>
                )}
                {selectedCountyRules.office_email && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Email</span>
                    <a href={`mailto:${selectedCountyRules.office_email}`} className="font-medium text-primary">{selectedCountyRules.office_email}</a>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Filing method</span>
                  <span className="font-medium">{selectedCountyRules.filing_method}</span>
                </div>
              </div>
            </Card>

            {/* Pro CTA or print */}
            {userIsPro ? (
              <div className="flex gap-3 flex-wrap">
                <Button className="flex-1" onClick={() => window.print()}>
                  <Download className="w-4 h-4 mr-2" /> Print / Save Checklist
                </Button>
                <Link to="/workspace" className="flex-1">
                  <Button variant="outline" className="w-full">
                    Open a Claim in Workspace
                  </Button>
                </Link>
              </div>
            ) : (
              <UpgradeCTA
                title="Save this packet and track the claim"
                description="Upgrade to Pro to save your checklist, open a claim file, track deadlines, and get document templates pre-filled for this county."
                compact={false}
              />
            )}

            {/* Last verified disclaimer */}
            {selectedCountyRules.last_verified_at && (
              <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                <CalendarClock className="w-4 h-4 flex-shrink-0 mt-0.5 text-muted-foreground" />
                <span>
                  <span className="font-semibold text-foreground">Disclaimer:</span> County forms and filing instructions change over time. These rules were last verified on <span className="font-medium text-foreground">{selectedCountyRules.last_verified_at}</span>. You must confirm the current form version, mailing address, and deadline directly with the county office before submitting any claim. OneClickSurplusFunds is not responsible for rejections due to outdated form versions or changed procedures.
                </span>
              </div>
            )}

            <div className="flex justify-start">
              <Button variant="ghost" size="sm" onClick={() => { setStep(0); setForm({ state: '', county_slug: '', claimant_role: '', ownership_recorded: '', lien_recorded: '', owner_deceased: '', has_probate: '', claim_assigned: '', is_homestead: '', has_poa: '' }); }}>
                Start over
              </Button>
            </div>
          </div>
        )}

        {/* Info callout */}
        {step < 3 && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span>County rules shown here are based on verified sources. Always confirm current form versions and deadlines directly with the county office before filing.</span>
          </div>
        )}

        {/* Request unsupported county */}
        <RequestCountyForm />
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function RequestCountyForm() {
  const [open, setOpen] = useState(false);
  const [county, setCounty] = useState('');
  const [state, setState] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!county || !state) return;
    await base44.entities.SuggestionSubmission.create({
      title: `County packet request: ${county}, ${state}`,
      description: `User requested county packet support for ${county} County, ${state}.${note ? '\n\nAdditional notes: ' + note : ''}`,
      user_email: 'anonymous',
    }).catch(() => {});
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="flex items-center gap-2 text-sm text-success bg-success-soft border border-success-soft rounded-lg px-4 py-3">
        <CheckCircle2 className="w-4 h-4" />
        Request received — we'll prioritize {county}, {state} in the next county expansion.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-5">
      <button
        className="w-full flex items-center justify-between text-sm font-medium text-left"
        onClick={() => setOpen(o => !o)}
      >
        <span className="flex items-center gap-2 text-muted-foreground">
          <MapPin className="w-4 h-4" />
          Don't see your county? Request it.
        </span>
        <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1">County name</label>
              <Input placeholder="e.g. San Diego" value={county} onChange={e => setCounty(e.target.value)} className="text-sm" />
            </div>
            <div>
              <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1">State</label>
              <Input placeholder="e.g. CA" value={state} onChange={e => setState(e.target.value)} className="text-sm" maxLength={2} />
            </div>
          </div>
          <div>
            <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1">Notes (optional)</label>
            <Textarea
              placeholder="How many claims do you have there? Any specific requirements you already know about?"
              value={note}
              onChange={e => setNote(e.target.value)}
              className="text-sm resize-none"
              rows={2}
            />
          </div>
          <Button size="sm" onClick={handleSubmit} disabled={!county || !state}>
            <Send className="w-3.5 h-3.5 mr-2" /> Submit Request
          </Button>
        </div>
      )}
    </div>
  );
}

function BasisQuestion({ label, value, onChange }) {
  return (
    <div>
      <div className="text-sm font-medium mb-2">{label}</div>
      <div className="flex gap-2">
        {[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }, { v: 'unknown', l: 'Not sure' }].map(opt => (
          <button
            key={opt.v}
            onClick={() => onChange(opt.v)}
            className={`px-4 py-2 text-sm rounded-md border transition-colors ${
              value === opt.v ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-border hover:bg-muted/50'
            }`}
          >
            {opt.l}
          </button>
        ))}
      </div>
    </div>
  );
}