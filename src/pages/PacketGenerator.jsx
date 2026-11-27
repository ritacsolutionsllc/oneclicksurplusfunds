import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  FileText, ChevronRight, ChevronLeft, CheckCircle2, AlertTriangle,
  MapPin, Info, Send, FlaskConical, CalendarClock, XCircle
} from 'lucide-react';
import {
  resolveCountyRules, computeChecklist, computeRedFlags, SEED_RULES, DEFAULT_RULES
} from '@/lib/packetRulesEngine';
import {
  resolveTemplate, getGenerationCapability, SEED_TEMPLATES
} from '@/lib/pdfTemplateEngine';
import PacketOutput from '@/components/packet/PacketOutput';
import PacketQAPanel from '@/components/packet/PacketQAPanel';
import CountyTemplateCard from '@/components/packet/CountyTemplateCard';

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_ROLES = [
  { value: 'owner', label: 'Former owner / titleholder', desc: 'You held title to the property at the time of sale' },
  { value: 'heir', label: 'Heir / estate representative', desc: 'The former owner is deceased — you represent the estate' },
  { value: 'assignee', label: 'Assignee', desc: 'The owner or heir assigned their claim rights to you' },
  { value: 'lienholder', label: 'Lienholder / creditor', desc: 'You held a recorded mortgage, lien, or judgment on the property' },
  { value: 'poa', label: 'Attorney-in-fact (POA)', desc: 'You are authorized to act on behalf of the owner or heir via Power of Attorney' },
];

const STEPS = ['Jurisdiction', 'Your Role', 'Basis of Claim', 'Packet'];

const EMPTY_FORM = {
  state: '', county_slug: '',
  claimant_role: '',
  owner_deceased: '', has_probate: '',
  ownership_recorded: '', lien_recorded: '',
  claim_assigned: '', is_homestead: '', has_poa: '',
};

// ─── Main component ───────────────────────────────────────────────────────────

export default function PacketGenerator() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const isAdmin = user?.role === 'admin';
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showQA, setShowQA] = useState(false);
  // Stable session ID per wizard run — groups docs uploaded together
  const [sessionId] = useState(() => `pg-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const { data: counties = [] } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
    staleTime: 5 * 60 * 1000,
  });

  // Counties that either have packet_rules_json OR are in the SEED_RULES fallback
  const availableCounties = useMemo(() => {
    return counties.filter(c => c.packet_rules_json || SEED_RULES[c.slug]);
  }, [counties]);

  const availableStates = useMemo(() => {
    const states = availableCounties.map(c => c.state).filter(Boolean);
    return [...new Set(states)].sort();
  }, [availableCounties]);

  const filteredCounties = useMemo(() => {
    return availableCounties.filter(c => !form.state || c.state === form.state);
  }, [availableCounties, form.state]);

  const selectedCounty = counties.find(c => c.slug === form.county_slug);

  // Resolve rules: county JSON first, then seed fallback, then null
  const { rules, jsonError } = useMemo(() => {
    if (!selectedCounty) return { rules: null, jsonError: null };
    const result = resolveCountyRules(selectedCounty);
    if (result.rules) return result;
    // Fallback to seeded rules if county has no JSON yet
    if (SEED_RULES[selectedCounty.slug]) {
      return { rules: SEED_RULES[selectedCounty.slug], jsonError: null };
    }
    return { rules: null, jsonError: result.error };
  }, [selectedCounty]);

  // Filter roles by county's allowed_roles
  const availableRoles = useMemo(() => {
    if (!rules?.allowed_roles?.length) return ALL_ROLES;
    return ALL_ROLES.filter(r => rules.allowed_roles.includes(r.value));
  }, [rules]);

  const checklist = useMemo(() => {
    if (!rules || !form.claimant_role) return [];
    return computeChecklist(rules, form.claimant_role, form);
  }, [rules, form]);

  const redFlags = useMemo(() => {
    if (!rules || !form.claimant_role) return [];
    return computeRedFlags(rules, form.claimant_role, form);
  }, [rules, form]);

  // Resolve template from county record (falls back to seed)
  const { template } = useMemo(() => {
    if (!selectedCounty) return { template: null };
    const result = resolveTemplate(selectedCounty);
    if (result.template) return { template: result.template };
    if (SEED_TEMPLATES[selectedCounty.slug]) return { template: SEED_TEMPLATES[selectedCounty.slug] };
    return { template: null };
  }, [selectedCounty]);

  // Generation capability driven by template + rules
  const capability = useMemo(() => getGenerationCapability(template, rules), [template, rules]);

  // Admin: save rules JSON back to county record
  const saveJsonMutation = useMutation({
    mutationFn: async (jsonText) => {
      const parsed = JSON.parse(jsonText);
      await base44.entities.County.update(selectedCounty.id, { packet_rules_json: parsed });
    },
    onSuccess: () => queryClient.invalidateQueries(['counties']),
  });

  // Admin: save template JSON back to county record
  const saveTemplateMutation = useMutation({
    mutationFn: async (templateDraft) => {
      await base44.entities.County.update(selectedCounty.id, { pdf_template_json: templateDraft });
    },
    onSuccess: () => queryClient.invalidateQueries(['counties']),
  });

  const handleReset = () => { setStep(0); setForm(EMPTY_FORM); };

  const canNext0 = form.state && form.county_slug && rules && !jsonError;
  const canNext1 = !!form.claimant_role;

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Document Generator"
        title="County Packet Generator"
        description="Answer a few questions and get a county-specific document checklist, filing instructions, and submission guide."
        actions={isAdmin && (
          <Button variant="outline" size="sm" onClick={() => setShowQA(q => !q)}>
            <FlaskConical className="w-4 h-4 mr-2" />
            {showQA ? 'Hide QA Mode' : 'Open QA Mode'}
          </Button>
        )}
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
                    {filteredCounties.map(c => <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* JSON parse error — admin only */}
            {jsonError && isAdmin && (
              <div className="flex items-start gap-2 rounded-lg border border-critical-soft bg-critical-soft px-4 py-3 text-sm">
                <XCircle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
                <span><span className="font-semibold text-critical">Admin:</span> Invalid packet_rules_json — {jsonError}. Use QA Mode to fix.</span>
              </div>
            )}

            {/* County not configured */}
            {selectedCounty && !rules && !jsonError && (
              <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                This county has not been fully configured yet. Please contact support or request county activation below.
              </div>
            )}

            {/* County preview card */}
            {rules && selectedCounty && (
              <div className="space-y-3">
                <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    <MapPin className="w-4 h-4 text-primary" />
                    {selectedCounty.name}, {selectedCounty.state} — Rules loaded
                    {rules.enabled ? (
                      <Badge className="ml-auto bg-success-soft text-success border-success-soft text-[10px]">Active</Badge>
                    ) : (
                      <Badge className="ml-auto bg-warning-soft text-warning border-warning-soft text-[10px]">Preview only</Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-muted-foreground text-xs mt-2">
                    <span><span className="text-foreground font-medium">Type:</span> {rules.claim_type?.replace(/_/g, ' ')}</span>
                    <span><span className="text-foreground font-medium">Deadline:</span> {rules.deadline_rule || 'Manual review required'}</span>
                    <span><span className="text-foreground font-medium">Notarization:</span> {rules.notary_required ? 'Required' : 'Not required'}</span>
                    <span><span className="text-foreground font-medium">Filing:</span> {rules.filing_methods?.join(', ') || 'Mail'}</span>
                  </div>
                  {rules.last_verified_at && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1 border-t border-border mt-2">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Last verified: <span className="font-medium text-foreground">{rules.last_verified_at}</span>
                      <span className="mx-1">·</span>
                      Always confirm current forms with the county office before filing.
                    </div>
                  )}
                </div>
                {rules.notary_required && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-warning-soft bg-warning-soft px-4 py-3">
                    <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-foreground">
                      <span className="font-semibold">Notarization required.</span> Have your claim form notarized before submission — unnotarized forms are rejected without appeal.
                    </div>
                  </div>
                )}
                {rules.requires_separate_form_per_parcel && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-critical-soft bg-critical-soft px-4 py-3">
                    <AlertTriangle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-foreground">
                      <span className="font-semibold">Separate packet required per parcel.</span> File a complete, separate packet for each parcel — a single combined submission will be rejected.
                    </div>
                  </div>
                )}
                {rules.requires_separate_form_per_owner && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-critical-soft bg-critical-soft px-4 py-3">
                    <AlertTriangle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-foreground">
                      <span className="font-semibold">Each party of interest must file separately.</span> One combined filing on behalf of multiple parties is not accepted.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={() => setStep(1)} disabled={!canNext0}>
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
              <p className="text-sm text-muted-foreground">Your role determines which documents are required.</p>
            </div>

            <div className="space-y-3">
              {availableRoles.map(role => {
                const isRestricted = rules?.restricted_roles?.includes(role.value);
                return (
                  <button
                    key={role.value}
                    onClick={() => !isRestricted && set('claimant_role', role.value)}
                    disabled={isRestricted}
                    className={`w-full text-left rounded-lg border p-4 transition-colors ${
                      isRestricted ? 'opacity-50 cursor-not-allowed border-border' :
                      form.claimant_role === role.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40 hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                        form.claimant_role === role.value ? 'border-primary bg-primary' : 'border-muted-foreground'
                      }`} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{role.label}</span>
                          {isRestricted && <Badge variant="outline" className="text-[10px] text-critical border-critical">Restricted</Badge>}
                          {role.value === 'assignee' && !rules?.allows_assignment && (
                            <Badge variant="outline" className="text-[10px] text-warning border-warning">Check county rules</Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">{role.desc}</div>
                        {isRestricted && rules?.restricted_roles_notes && (
                          <div className="text-xs text-critical mt-1">{rules.restricted_roles_notes}</div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {rules?.allows_assignment === false && form.claimant_role === 'assignee' && (
              <div className="flex items-start gap-2 bg-critical-soft border border-critical-soft rounded-lg px-4 py-3 text-xs text-critical">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                This county does not allow assignment claims. Consult an attorney before proceeding.
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(0)}><ChevronLeft className="w-4 h-4 mr-1" /> Back</Button>
              <Button onClick={() => setStep(2)} disabled={!canNext1}>Next <ChevronRight className="w-4 h-4 ml-1" /></Button>
            </div>
          </Card>
        )}

        {/* ── Step 2: Basis questions ── */}
        {step === 2 && (
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl mb-1">Tell us more about your claim</h2>
              <p className="text-sm text-muted-foreground">These answers customize your checklist. All optional.</p>
            </div>

            <div className="space-y-4">
              {(form.claimant_role === 'heir' || form.claimant_role === 'poa') && (
                <BasisQuestion label="Is the original owner deceased?" value={form.owner_deceased} onChange={v => set('owner_deceased', v)} />
              )}
              {form.claimant_role === 'heir' && (
                <BasisQuestion label="Has probate been opened for the estate?" value={form.has_probate} onChange={v => set('has_probate', v)} />
              )}
              {form.claimant_role === 'owner' && (
                <BasisQuestion label="Was your ownership interest recorded (deed on file)?" value={form.ownership_recorded} onChange={v => set('ownership_recorded', v)} />
              )}
              {form.claimant_role === 'lienholder' && (
                <BasisQuestion label="Was the lien or mortgage recorded with the county?" value={form.lien_recorded} onChange={v => set('lien_recorded', v)} />
              )}
              {form.claimant_role === 'assignee' && (
                <BasisQuestion label="Has the assignment agreement been notarized?" value={form.claim_assigned} onChange={v => set('claim_assigned', v)} />
              )}
              {form.claimant_role === 'poa' && (
                <BasisQuestion label="Is the Power of Attorney document signed and notarized?" value={form.has_poa} onChange={v => set('has_poa', v)} />
              )}
              <BasisQuestion label="Was the property a primary residence / homestead?" value={form.is_homestead} onChange={v => set('is_homestead', v)} />
            </div>

            {rules?.field_help?.assignment_note && form.claimant_role === 'assignee' && (
              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                {rules.field_help.assignment_note}
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}><ChevronLeft className="w-4 h-4 mr-1" /> Back</Button>
              <Button onClick={() => setStep(3)}>Generate Packet <ChevronRight className="w-4 h-4 ml-1" /></Button>
            </div>
          </Card>
        )}

        {/* ── Step 3: Packet Output ── */}
        {step === 3 && rules && (
          <PacketOutput
            rules={rules}
            county={selectedCounty}
            role={form.claimant_role}
            checklist={checklist}
            redFlags={redFlags}
            userIsPro={userIsPro}
            onStartOver={handleReset}
            template={template}
            capability={capability}
            sessionId={sessionId}
            isAdmin={isAdmin}
          />
        )}

        {/* Info footer */}
        {step < 3 && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span>County rules shown here are based on verified sources. Always confirm current form versions and deadlines directly with the county office before filing.</span>
          </div>
        )}

        {/* Request unsupported county */}
        <RequestCountyForm user={user} />

        {/* Admin: county template cards (when no county selected yet) */}
        {isAdmin && showQA && !selectedCounty && availableCounties.length > 0 && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">County Template Status</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableCounties.slice(0, 8).map(c => {
                const { rules: cRules } = resolveCountyRules(c) || {};
                const { template: cTemplate } = resolveTemplate(c) || {};
                const seedTemplate = SEED_TEMPLATES[c.slug];
                const effectiveTemplate = cTemplate || seedTemplate;
                const cap = getGenerationCapability(effectiveTemplate, cRules || (SEED_RULES[c.slug]));
                return (
                  <CountyTemplateCard
                    key={c.id}
                    county={c}
                    template={effectiveTemplate}
                    capability={cap}
                    rules={cRules || SEED_RULES[c.slug]}
                    onOpenMapper={() => { set('state', c.state); set('county_slug', c.slug); }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Admin QA panel */}
        {isAdmin && showQA && selectedCounty && (
          <PacketQAPanel
            county={selectedCounty}
            rules={rules}
            template={template}
            onSaveRulesJson={(json) => saveJsonMutation.mutateAsync(json)}
            onSaveTemplate={(tpl) => saveTemplateMutation.mutateAsync(tpl)}
          />
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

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

function RequestCountyForm({ user }) {
  const [open, setOpen] = useState(false);
  const [county, setCounty] = useState('');
  const [state, setState] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!county || !state) return;
    await base44.entities.SuggestionSubmission.create({
      title: `County packet request: ${county}, ${state}`,
      description: `County packet support requested for ${county} County, ${state}.${note ? '\n\nNotes: ' + note : ''}`,
      user_email: user?.email || 'anonymous',
    }).catch(() => {});
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="flex items-center gap-2 text-sm text-success bg-success-soft border border-success-soft rounded-lg px-4 py-3">
        <CheckCircle2 className="w-4 h-4" />
        Request received — we'll prioritize {county}, {state} in the next expansion.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-5">
      <button className="w-full flex items-center justify-between text-sm font-medium text-left" onClick={() => setOpen(o => !o)}>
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