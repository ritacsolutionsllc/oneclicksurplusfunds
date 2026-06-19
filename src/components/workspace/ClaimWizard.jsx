import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import MobileSelect from '@/components/common/MobileSelect';
import { Textarea } from '@/components/ui/textarea';
import { Check, ChevronRight, ChevronLeft, Sparkles, MapPin, User, Calendar, ListChecks, FileCheck2 } from 'lucide-react';
import { format } from 'date-fns';
import { TASK_TEMPLATE_PREVIEW } from '@/lib/playbookTasks';

// Dynamically build steps — insert county docs step if county has supporting_docs
function buildSteps(county) {
  const base = [
    { key: 'property', label: 'Property', icon: MapPin },
    { key: 'claimant', label: 'Claimant', icon: User },
    { key: 'deadlines', label: 'Deadlines', icon: Calendar },
  ];
  const docs = parseCountyDocs(county);
  if (docs.length > 0) base.push({ key: 'county_docs', label: 'County Docs', icon: FileCheck2 });
  base.push({ key: 'review', label: 'Review', icon: ListChecks });
  return base;
}

function parseCountyDocs(county) {
  const raw = county?.supporting_docs || '';
  return raw.split(';').map(s => s.trim()).filter(Boolean);
}

const emptyForm = {
  county_name: '',
  state: '',
  property_addr: '',
  parcel_id: '',
  owner_name: '',
  amount: '',
  deadline_date: '',
  priority: 'medium',
  notes: '',
};

export default function ClaimWizard({ open, onOpenChange, prefill, county, onSubmit, isSubmitting }) {
  const STEPS = useMemo(() => buildSteps(county), [county]);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ ...emptyForm, ...(prefill || {}) });
  const [docChecks, setDocChecks] = useState({});

  // Reset form whenever the dialog opens (and apply latest prefill).
  React.useEffect(() => {
    if (open) {
      setForm({ ...emptyForm, ...(prefill || {}) });
      setStep(0);
      setDocChecks({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const update = (patch) => setForm((f) => ({ ...f, ...patch }));

  const canProceed = useMemo(() => {
    if (step === 0) return !!form.county_name.trim();
    if (step === 1) return !!form.owner_name.trim();
    return true;
  }, [step, form]);

  const handleNext = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSubmit = () => {
    onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">New claim</DialogTitle>
          <DialogDescription>
            We'll set up the claim and auto-generate a task list from the county playbook.
          </DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <div className="flex items-center gap-2 mt-1 mb-4">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const active = i === step;
            const done = i < step;
            return (
              <React.Fragment key={s.key}>
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : done
                      ? 'bg-accent/15 border-accent/40 text-accent-foreground'
                      : 'border-border text-muted-foreground'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
                  {s.label}
                </div>
                {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Step body */}
        <div className="min-h-[260px]">
          {STEPS[step]?.key === 'property' && <PropertyStep form={form} update={update} county={county} />}
          {STEPS[step]?.key === 'claimant' && <ClaimantStep form={form} update={update} />}
          {STEPS[step]?.key === 'deadlines' && <DeadlinesStep form={form} update={update} county={county} />}
          {STEPS[step]?.key === 'county_docs' && (
            <CountyDocsStep county={county} docChecks={docChecks} setDocChecks={setDocChecks} />
          )}
          {STEPS[step]?.key === 'review' && <ReviewStep form={form} county={county} docChecks={docChecks} />}
        </div>

        {/* Nav */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            onClick={step === 0 ? () => onOpenChange(false) : handleBack}
          >
            {step === 0 ? 'Cancel' : (<><ChevronLeft className="w-4 h-4 mr-1" /> Back</>)}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={handleNext} disabled={!canProceed}>
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : (<>Create claim & tasks <Sparkles className="w-4 h-4 ml-1" /></>)}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PropertyStep({ form, update, county }) {
  return (
    <div className="space-y-3 animate-fade-in">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>County *</Label>
          <Input value={form.county_name} onChange={(e) => update({ county_name: e.target.value })} placeholder="Inyo" />
        </div>
        <div className="space-y-1.5">
          <Label>State</Label>
          <Input value={form.state} onChange={(e) => update({ state: e.target.value.toUpperCase() })} maxLength={2} placeholder="CA" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Property address</Label>
        <Input value={form.property_addr} onChange={(e) => update({ property_addr: e.target.value })} placeholder="123 Sage Brush Ln, Bishop, CA" />
      </div>
      <div className="space-y-1.5">
        <Label>Parcel ID</Label>
        <Input value={form.parcel_id} onChange={(e) => update({ parcel_id: e.target.value })} placeholder="APN-001-234-567" />
      </div>
      {county && (
        <div className="text-xs bg-muted/40 border border-border rounded-md p-3 space-y-1.5">
          <div className="font-medium text-foreground">
            📋 {county.name}, {county.state} county playbook linked
          </div>
          <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
            {county.fee_cap && <span>Fee cap: <strong className="text-foreground">{county.fee_cap}%</strong></span>}
            {county.deadline_days && <span>Filing window: <strong className="text-foreground">{county.deadline_days} days</strong></span>}
            {county.requires_court && <span className="text-warning font-medium">⚠ Court required</span>}
            {county.notarization_required && <span className="text-warning font-medium">⚠ Notarization required</span>}
          </div>
          {county.claim_form_url && (
            <a href={county.claim_form_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              📄 Official claim form ↗
            </a>
          )}
          {county.instructions_url && (
            <a href={county.instructions_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline ml-3">
              📖 Filing instructions ↗
            </a>
          )}
          {county.mailing_address && (
            <div className="text-muted-foreground">📬 Mail to: <span className="text-foreground">{county.mailing_address}</span></div>
          )}
          {county.office_phone && (
            <div className="text-muted-foreground">📞 {county.office_phone}</div>
          )}
        </div>
      )}
    </div>
  );
}

function ClaimantStep({ form, update }) {
  return (
    <div className="space-y-3 animate-fade-in">
      <div className="space-y-1.5">
        <Label>Owner / claimant name *</Label>
        <Input value={form.owner_name} onChange={(e) => update({ owner_name: e.target.value })} placeholder="Jane Doe" />
      </div>
      <div className="space-y-1.5">
        <Label>Surplus amount</Label>
        <Input type="number" step="0.01" value={form.amount} onChange={(e) => update({ amount: e.target.value })} placeholder="12500" />
      </div>
      <div className="space-y-1.5">
        <Label>Priority</Label>
        <MobileSelect
          value={form.priority}
          onValueChange={(v) => update({ priority: v })}
          label="Priority"
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
          ]}
        />
      </div>
      <p className="text-xs text-muted-foreground">You can add full claimant contact details (phone, email, address) from the claim page after creation.</p>
    </div>
  );
}

function CountyDocsStep({ county, docChecks, setDocChecks }) {
  const docs = parseCountyDocs(county);
  const toggle = (doc) => setDocChecks(prev => ({ ...prev, [doc]: !prev[doc] }));
  const checkedCount = Object.values(docChecks).filter(Boolean).length;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary font-semibold mb-1">
          <FileCheck2 className="w-3.5 h-3.5" /> {county?.name} county requires these documents
        </div>
        <p className="text-xs text-muted-foreground">
          Check off what you have ready. You can still create the claim and gather documents later.
          {county?.notarization_required && (
            <span className="ml-1 font-medium text-warning">Notarization required.</span>
          )}
        </p>
      </div>

      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
        {docs.map((doc) => (
          <label
            key={doc}
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
              docChecks[doc]
                ? 'border-primary/40 bg-primary/5'
                : 'border-border hover:bg-muted/40'
            }`}
          >
            <input
              type="checkbox"
              className="mt-0.5 accent-primary"
              checked={!!docChecks[doc]}
              onChange={() => toggle(doc)}
            />
            <span className="text-sm text-foreground/90">{doc}</span>
            {docChecks[doc] && <Check className="w-4 h-4 text-primary ml-auto flex-shrink-0" />}
          </label>
        ))}
      </div>

      {docs.length > 0 && (
        <div className="text-xs text-muted-foreground text-right">
          {checkedCount} of {docs.length} ready
        </div>
      )}
    </div>
  );
}

function DeadlinesStep({ form, update, county }) {
  return (
    <div className="space-y-3 animate-fade-in">
      <div className="space-y-1.5">
        <Label>Claim filing deadline</Label>
        <Input type="date" value={form.deadline_date} onChange={(e) => update({ deadline_date: e.target.value })} />
      </div>
      {county?.deadline_days && (
        <div className="text-xs text-muted-foreground bg-muted/40 border border-border rounded-md p-3">
          {county.name} typically allows <span className="font-medium text-foreground">{county.deadline_days} days</span> from sale date. Tasks will be scheduled working backward from this deadline.
        </div>
      )}
      <div className="space-y-1.5">
        <Label>Notes</Label>
        <Textarea
          rows={4}
          value={form.notes}
          onChange={(e) => update({ notes: e.target.value })}
          placeholder="Anything specific about this claim — heirs, liens, prior contact, etc."
        />
      </div>
    </div>
  );
}

function ReviewStep({ form, county, docChecks = {} }) {
  const docs = parseCountyDocs(county);
  const readyDocs = docs.filter(d => docChecks[d]);
  const missingDocs = docs.filter(d => !docChecks[d]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <ReviewRow label="County" value={`${form.county_name || '—'}${form.state ? `, ${form.state}` : ''}`} />
        <ReviewRow label="Claimant" value={form.owner_name || '—'} />
        <ReviewRow label="Amount" value={form.amount ? `$${Number(form.amount).toLocaleString()}` : '—'} />
        <ReviewRow label="Deadline" value={form.deadline_date ? format(new Date(form.deadline_date), 'MMM d, yyyy') : '—'} />
        <ReviewRow label="Priority" value={form.priority} />
        {form.property_addr && <ReviewRow label="Address" value={form.property_addr} />}
      </div>

      {docs.length > 0 && (
        <div className="rounded-md border border-border p-3 space-y-1.5">
          <div className="text-[10px] tracking-widest uppercase text-muted-foreground mb-2">County document checklist</div>
          {readyDocs.map(d => (
            <div key={d} className="flex items-center gap-2 text-xs text-success">
              <Check className="w-3.5 h-3.5" /> {d}
            </div>
          ))}
          {missingDocs.map(d => (
            <div key={d} className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-border inline-block" /> {d}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-md border border-accent/40 bg-accent/5 p-3">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-accent-foreground">
          <Sparkles className="w-3.5 h-3.5 text-accent" /> Auto-generated tasks
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          We'll create the following task checklist
          {form.deadline_date ? ', back-scheduled from your deadline' : ' (no due dates — set a deadline to schedule them)'}
          {county?.name ? ` and link it to the ${county.name} playbook.` : '.'}
        </p>
        <ul className="text-xs mt-2 space-y-1 text-foreground/85">
          {TASK_TEMPLATE_PREVIEW.map((title) => (
            <li key={title} className="flex items-start gap-1.5">
              <Check className="w-3 h-3 text-accent mt-0.5 flex-shrink-0" />
              <span>{title}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div>
      <div className="text-[10px] tracking-widest uppercase text-muted-foreground">{label}</div>
      <div className="font-medium mt-0.5 break-words">{value}</div>
    </div>
  );
}