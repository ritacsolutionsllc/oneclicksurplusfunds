import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Search, Save, ChevronDown, ChevronUp, ExternalLink, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const CLAIM_TYPES = [
  { value: 'tax_sale_excess_proceeds', label: 'Tax Sale — Excess Proceeds' },
  { value: 'tax_deed_surplus', label: 'Tax Deed — Surplus Funds' },
  { value: 'mortgage_foreclosure_surplus', label: 'Mortgage Foreclosure Surplus' },
  { value: 'general_unclaimed', label: 'General Unclaimed Property' },
  { value: 'other', label: 'Other' },
];

const PACKET_STATUSES = [
  { value: 'complete', label: 'Complete' },
  { value: 'partial', label: 'Partial' },
  { value: 'missing', label: 'Missing' },
  { value: 'needs_review', label: 'Needs Review' },
];

function FieldRow({ label, hint, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start py-3 border-b border-border last:border-0">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>}
      </div>
      <div className="sm:col-span-2">{children}</div>
    </div>
  );
}

export default function CountyFormsEditor() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState({});
  const [expanded, setExpanded] = useState(true);

  const { data: counties = [], isLoading } = useQuery({
    queryKey: ['admin-counties'],
    queryFn: () => base44.entities.County.list('state', 500),
  });

  const filtered = counties.filter(c =>
    !search || `${c.name} ${c.state}`.toLowerCase().includes(search.toLowerCase())
  );

  const county = counties.find(c => c.id === selectedId);

  useEffect(() => {
    if (county) {
      setForm({
        county_website: county.county_website || '',
        claim_form_name: county.claim_form_name || '',
        claim_form_url: county.claim_form_url || '',
        instructions_url: county.instructions_url || '',
        deadline_rule: county.deadline_rule || '',
        notarization_required: county.notarization_required || false,
        supporting_docs: county.supporting_docs || '',
        has_assignment_form: county.has_assignment_form || false,
        assignment_form_url: county.assignment_form_url || '',
        has_heir_estate_form: county.has_heir_estate_form || false,
        heir_estate_form_url: county.heir_estate_form_url || '',
        has_lienholder_form: county.has_lienholder_form || false,
        lienholder_form_url: county.lienholder_form_url || '',
        claim_type: county.claim_type || '',
        mailing_address: county.mailing_address || '',
        form_verified: county.form_verified || false,
        form_last_verified_at: county.form_last_verified_at || '',
        packet_status: county.packet_status || '',
        form_notes: county.form_notes || '',
      });
      setExpanded(true);
    }
  }, [selectedId, county]);

  const saveMutation = useMutation({
    mutationFn: (data) => base44.entities.County.update(selectedId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-counties'] });
      qc.invalidateQueries({ queryKey: ['counties'] });
      toast({ title: 'Saved', description: `${county?.name} forms updated.` });
    },
    onError: () => toast({ title: 'Error', description: 'Could not save. Try again.', variant: 'destructive' }),
  });

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* County list */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search counties…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4 text-center">Loading…</div>
        ) : (
          <div className="space-y-1 max-h-[60vh] overflow-y-auto pr-1">
            {filtered.map(c => {
              const hasData = c.claim_form_url || c.county_website;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
                    selectedId === c.id
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'hover:bg-muted/60 text-foreground'
                  }`}
                >
                  <span>{c.name}, {c.state}</span>
                  {hasData && <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-6">No counties found</div>
            )}
          </div>
        )}
      </div>

      {/* Editor */}
      <div className="lg:col-span-2">
        {!selectedId ? (
          <Card className="p-10 text-center text-muted-foreground">
            Select a county to edit its claim forms and filing info
          </Card>
        ) : (
          <Card className="p-0 overflow-hidden">
            <div
              className="flex items-center justify-between px-6 py-4 border-b border-border cursor-pointer"
              onClick={() => setExpanded(e => !e)}
            >
              <div>
                <div className="font-semibold">{county?.name}, {county?.state}</div>
                <div className="text-xs text-muted-foreground">Claim Forms & Filing Info</div>
              </div>
              {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </div>

            {expanded && (
              <div className="px-6 pb-6 pt-2 space-y-1">
                <FieldRow label="County Website" hint="Official county site URL">
                  <Input value={form.county_website} onChange={e => set('county_website', e.target.value)} placeholder="https://" />
                </FieldRow>

                <FieldRow label="Claim Type" hint="Type of surplus this county handles">
                  <Select value={form.claim_type} onValueChange={v => set('claim_type', v)}>
                    <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                    <SelectContent>
                      {CLAIM_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FieldRow>

                <FieldRow label="Claim Form Name" hint="Display name, e.g. 'Claim for Excess Proceeds'">
                  <Input value={form.claim_form_name} onChange={e => set('claim_form_name', e.target.value)} placeholder="Claim for Excess Proceeds" />
                </FieldRow>

                <FieldRow label="Claim Form URL" hint="Direct PDF download link">
                  <div className="flex gap-2">
                    <Input value={form.claim_form_url} onChange={e => set('claim_form_url', e.target.value)} placeholder="https://…/form.pdf" />
                    {form.claim_form_url && (
                      <a href={form.claim_form_url} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon"><ExternalLink className="w-4 h-4" /></Button>
                      </a>
                    )}
                  </div>
                </FieldRow>

                <FieldRow label="Instructions URL" hint="County's filing instructions page">
                  <Input value={form.instructions_url} onChange={e => set('instructions_url', e.target.value)} placeholder="https://…" />
                </FieldRow>

                <FieldRow label="Deadline Rule" hint="Written out, e.g. '1 year after recordation'">
                  <Input value={form.deadline_rule} onChange={e => set('deadline_rule', e.target.value)} placeholder="1 year after recordation" />
                </FieldRow>

                <FieldRow label="Notarization Required?">
                  <div className="flex items-center gap-2 h-9">
                    <Switch checked={form.notarization_required} onCheckedChange={v => set('notarization_required', v)} />
                    <span className="text-sm">{form.notarization_required ? 'Yes' : 'No'}</span>
                  </div>
                </FieldRow>

                <FieldRow label="Supporting Docs" hint="Semicolon-separated list (e.g. ID; Proof of interest; Death certificate)">
                  <Textarea
                    value={form.supporting_docs}
                    onChange={e => set('supporting_docs', e.target.value)}
                    placeholder="Government-issued ID; Proof of interest; Certified title/lien records"
                    rows={3}
                  />
                </FieldRow>

                <FieldRow label="Assignment Form?" hint="County provides assignment-of-rights form">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 h-9">
                      <Switch checked={form.has_assignment_form} onCheckedChange={v => set('has_assignment_form', v)} />
                      <span className="text-sm">{form.has_assignment_form ? 'Yes' : 'No'}</span>
                    </div>
                    {form.has_assignment_form && (
                      <Input value={form.assignment_form_url} onChange={e => set('assignment_form_url', e.target.value)} placeholder="Assignment form URL (optional)" />
                    )}
                  </div>
                </FieldRow>

                <FieldRow label="Heir / Estate Form?" hint="County has separate heir or estate affidavit">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 h-9">
                      <Switch checked={form.has_heir_estate_form} onCheckedChange={v => set('has_heir_estate_form', v)} />
                      <span className="text-sm">{form.has_heir_estate_form ? 'Yes' : 'No'}</span>
                    </div>
                    {form.has_heir_estate_form && (
                      <Input value={form.heir_estate_form_url} onChange={e => set('heir_estate_form_url', e.target.value)} placeholder="Heir/estate form URL (optional)" />
                    )}
                  </div>
                </FieldRow>

                <FieldRow label="Lienholder Form?" hint="County has separate lienholder claim form">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 h-9">
                      <Switch checked={form.has_lienholder_form} onCheckedChange={v => set('has_lienholder_form', v)} />
                      <span className="text-sm">{form.has_lienholder_form ? 'Yes' : 'No'}</span>
                    </div>
                    {form.has_lienholder_form && (
                      <Input value={form.lienholder_form_url} onChange={e => set('lienholder_form_url', e.target.value)} placeholder="Lienholder form URL (optional)" />
                    )}
                  </div>
                </FieldRow>

                <FieldRow label="Mailing Address" hint="For submitting the claim packet (if separate from office)">
                  <Input value={form.mailing_address} onChange={e => set('mailing_address', e.target.value)} placeholder="123 Main St, City, ST 00000" />
                </FieldRow>

                <FieldRow label="Packet Status" hint="How complete is our data for this county?">
                  <Select value={form.packet_status} onValueChange={v => set('packet_status', v)}>
                    <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                    <SelectContent>
                      {PACKET_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FieldRow>

                <FieldRow label="Links Verified?" hint="Manually confirmed all links are live">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Switch checked={form.form_verified} onCheckedChange={v => set('form_verified', v)} />
                      <span className="text-sm">{form.form_verified ? 'Verified' : 'Unverified'}</span>
                    </div>
                    {form.form_verified && (
                      <Input
                        type="date"
                        className="w-44"
                        value={form.form_last_verified_at}
                        onChange={e => set('form_last_verified_at', e.target.value)}
                      />
                    )}
                  </div>
                </FieldRow>

                <FieldRow label="Form Notes" hint="Special quirks or filing instructions">
                  <Textarea
                    value={form.form_notes}
                    onChange={e => set('form_notes', e.target.value)}
                    placeholder="e.g. Claims must be received (not postmarked) by the deadline."
                    rows={3}
                  />
                </FieldRow>

                <div className="pt-4 flex justify-end">
                  <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {saveMutation.isPending ? 'Saving…' : 'Save county forms'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}