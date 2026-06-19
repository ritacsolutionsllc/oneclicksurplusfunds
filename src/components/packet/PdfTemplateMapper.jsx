import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Save, Play, CheckCircle2, XCircle, AlertTriangle, Plus, Trash2,
  ChevronDown, ChevronRight, FlaskConical, ClipboardCheck
} from 'lucide-react';
import {
  TEMPLATE_TYPES, QA_STATUSES, SOURCE_KEYS, FIELD_TYPES,
  validateTemplate, simulateTestFill
} from '@/lib/pdfTemplateEngine';

const QA_STATUS_OPTIONS = Object.entries(QA_STATUSES).map(([k, v]) => ({ value: k, label: v.label }));
const SIGNATURE_MODES = [
  { value: 'wet_signature_required', label: 'Wet signature required' },
  { value: 'digital_signature_accepted', label: 'Digital signature accepted' },
  { value: 'no_signature_required', label: 'No signature required' },
  { value: 'notary_acknowledgment_required', label: 'Notary acknowledgment required' },
];

export default function PdfTemplateMapper({ county, template, onSave }) {
  const [draft, setDraft] = useState(() => template ? JSON.parse(JSON.stringify(template)) : {});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [expanded, setExpanded] = useState({ meta: true, fieldmap: false, overlay: false, testvalues: false, validation: false, qa: false });

  useEffect(() => {
    setDraft(template ? JSON.parse(JSON.stringify(template)) : {});
    setTestResult(null);
  }, [county?.id]);

  const set = (key, val) => setDraft(d => ({ ...d, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    await onSave(draft);
    setSaving(false);
    setSaveMsg('Saved!');
    setTimeout(() => setSaveMsg(''), 2000);
  };

  const handleTestFill = () => {
    const result = simulateTestFill(draft);
    setTestResult(result);
    setExpanded(e => ({ ...e, validation: true }));
  };

  // Field map CRUD
  const addField = () => set('field_map', [...(draft.field_map || []), { pdf_field: '', source_key: '', type: 'text' }]);
  const updateField = (i, key, val) => {
    const updated = [...(draft.field_map || [])];
    updated[i] = { ...updated[i], [key]: val };
    set('field_map', updated);
  };
  const removeField = (i) => set('field_map', (draft.field_map || []).filter((_, idx) => idx !== i));

  // Overlay fields CRUD
  const addOverlay = () => set('overlay_fields', [...(draft.overlay_fields || []), { page: 1, x: 0, y: 0, source_key: '', font_size: 11, type: 'text' }]);
  const updateOverlay = (i, key, val) => {
    const updated = [...(draft.overlay_fields || [])];
    updated[i] = { ...updated[i], [key]: val };
    set('overlay_fields', updated);
  };
  const removeOverlay = (i) => set('overlay_fields', (draft.overlay_fields || []).filter((_, idx) => idx !== i));

  const validationChecks = validateTemplate(draft);
  const passCount = validationChecks.filter(c => c.status === 'pass').length;
  const warnCount = validationChecks.filter(c => c.status === 'warning').length;
  const failCount = validationChecks.filter(c => c.status === 'fail').length;

  const toggle = (key) => setExpanded(e => ({ ...e, [key]: !e[key] }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-foreground">{county?.name}, {county?.state} — PDF Template Mapper</div>
          <div className="text-xs text-muted-foreground mt-0.5">Admin only · Configure how county PDFs are mapped and generated</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-xs flex gap-2">
            <span className="text-success">{passCount}✓</span>
            <span className="text-warning">{warnCount}!</span>
            <span className="text-critical">{failCount}✗</span>
          </div>
          <Badge className="bg-pro-soft text-pro border-pro-soft text-[10px]">Admin</Badge>
        </div>
      </div>

      {/* 1. Template metadata */}
      <MapperSection title="Template Metadata" open={expanded.meta} onToggle={() => toggle('meta')}>
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledField label="Template name">
              <Input value={draft.template_name || ''} onChange={e => set('template_name', e.target.value)} placeholder="e.g. Claim for Excess Proceeds" className="text-sm" />
            </LabeledField>
            <LabeledField label="Version">
              <Input value={draft.template_version || ''} onChange={e => set('template_version', e.target.value)} placeholder="v1" className="text-sm" />
            </LabeledField>
          </div>
          <LabeledField label="Template source URL">
            <Input value={draft.template_source_url || ''} onChange={e => set('template_source_url', e.target.value)} placeholder="https://..." className="text-sm" />
          </LabeledField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledField label="Template type">
              <Select value={draft.template_type || ''} onValueChange={v => set('template_type', v)}>
                <SelectTrigger className="text-sm"><SelectValue placeholder="Select type…" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TEMPLATE_TYPES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </LabeledField>
            <LabeledField label="Signature mode">
              <Select value={draft.signature_mode || ''} onValueChange={v => set('signature_mode', v)}>
                <SelectTrigger className="text-sm"><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {SIGNATURE_MODES.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </LabeledField>
          </div>
          <LabeledField label="Output filename pattern">
            <Input value={draft.output_file_name_pattern || ''} onChange={e => set('output_file_name_pattern', e.target.value)} placeholder="{{county_name}}-{{claimant_last_name}}-claim.pdf" className="text-sm font-mono" />
          </LabeledField>
          <div className="flex items-center gap-6 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={!!draft.flatten_after_fill} onChange={e => set('flatten_after_fill', e.target.checked)} className="w-4 h-4" />
              Flatten after fill
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={!!draft.enabled} onChange={e => set('enabled', e.target.checked)} className="w-4 h-4" />
              Template enabled
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={!!draft.requires_notary_block} onChange={e => set('requires_notary_block', e.target.checked)} className="w-4 h-4" />
              Requires notary block
            </label>
          </div>
        </div>
      </MapperSection>

      {/* 2. Field map */}
      <MapperSection title={`Field Map (${draft.field_map?.length || 0} fields)`} open={expanded.fieldmap} onToggle={() => toggle('fieldmap')}>
        <div className="space-y-2">
          {(draft.field_map || []).map((f, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-4">
                <Input value={f.pdf_field || ''} onChange={e => updateField(i, 'pdf_field', e.target.value)} placeholder="PDF field name" className="text-xs font-mono" />
              </div>
              <div className="col-span-4">
                <Select value={f.source_key || ''} onValueChange={v => updateField(i, 'source_key', v)}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="Source key…" /></SelectTrigger>
                  <SelectContent>
                    {SOURCE_KEYS.map(s => <SelectItem key={s.key} value={s.key} className="text-xs">{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-3">
                <Select value={f.type || 'text'} onValueChange={v => updateField(i, 'type', v)}>
                  <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FIELD_TYPES.map(t => <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-1 flex justify-center pt-1">
                <button onClick={() => removeField(i)} className="text-muted-foreground hover:text-critical">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          <div className="text-[10px] text-muted-foreground grid grid-cols-12 gap-2 px-0.5">
            <span className="col-span-4">PDF field name</span>
            <span className="col-span-4">Source key</span>
            <span className="col-span-3">Type</span>
          </div>
          <Button size="sm" variant="outline" onClick={addField} className="mt-1 text-xs">
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Add field mapping
          </Button>
        </div>
      </MapperSection>

      {/* 3. Overlay fields */}
      <MapperSection title={`Overlay Fields (${draft.overlay_fields?.length || 0} fields)`} open={expanded.overlay} onToggle={() => toggle('overlay')}>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">For scanned or non-fillable PDFs — place text at specific coordinates on the page.</p>
          {(draft.overlay_fields || []).map((o, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-1">
                <Input value={o.page || 1} onChange={e => updateOverlay(i, 'page', parseInt(e.target.value) || 1)} placeholder="Pg" className="text-xs" type="number" min={1} />
              </div>
              <div className="col-span-1">
                <Input value={o.x || ''} onChange={e => updateOverlay(i, 'x', parseFloat(e.target.value) || 0)} placeholder="X" className="text-xs" type="number" />
              </div>
              <div className="col-span-1">
                <Input value={o.y || ''} onChange={e => updateOverlay(i, 'y', parseFloat(e.target.value) || 0)} placeholder="Y" className="text-xs" type="number" />
              </div>
              <div className="col-span-4">
                <Select value={o.source_key || ''} onValueChange={v => updateOverlay(i, 'source_key', v)}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="Source key…" /></SelectTrigger>
                  <SelectContent>
                    {SOURCE_KEYS.map(s => <SelectItem key={s.key} value={s.key} className="text-xs">{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Input value={o.font_size || 11} onChange={e => updateOverlay(i, 'font_size', parseInt(e.target.value) || 11)} placeholder="Size" className="text-xs" type="number" min={6} max={24} />
              </div>
              <div className="col-span-2">
                <Select value={o.type || 'text'} onValueChange={v => updateOverlay(i, 'type', v)}>
                  <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text" className="text-xs">text</SelectItem>
                    <SelectItem value="checkbox" className="text-xs">checkbox</SelectItem>
                    <SelectItem value="static_value" className="text-xs">static</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-1 flex justify-center pt-1">
                <button onClick={() => removeOverlay(i)} className="text-muted-foreground hover:text-critical">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {(draft.overlay_fields || []).length > 0 && (
            <div className="text-[10px] text-muted-foreground grid grid-cols-12 gap-2 px-0.5">
              <span className="col-span-1">Pg</span><span className="col-span-1">X</span><span className="col-span-1">Y</span>
              <span className="col-span-4">Source key</span><span className="col-span-2">Font</span><span className="col-span-2">Type</span>
            </div>
          )}
          <Button size="sm" variant="outline" onClick={addOverlay} className="mt-1 text-xs">
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Add overlay field
          </Button>
        </div>
      </MapperSection>

      {/* 4. Admin test values */}
      <MapperSection title="Admin Test Values" open={expanded.testvalues} onToggle={() => toggle('testvalues')}>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Sample values used when running a test fill. Edit to test edge cases.</p>
          <Textarea
            value={JSON.stringify(draft.admin_test_values || {}, null, 2)}
            onChange={e => {
              try { set('admin_test_values', JSON.parse(e.target.value)); } catch {}
            }}
            className="font-mono text-xs resize-none"
            rows={8}
          />
        </div>
      </MapperSection>

      {/* 5. Validation + test fill */}
      <MapperSection title="Validation & Test Fill" icon={<ClipboardCheck className="w-4 h-4" />} open={expanded.validation} onToggle={() => toggle('validation')}>
        <div className="space-y-4">
          <div className="space-y-2">
            {validationChecks.map((check, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                {check.status === 'pass' && <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />}
                {check.status === 'warning' && <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />}
                {check.status === 'fail' && <XCircle className="w-4 h-4 text-critical flex-shrink-0 mt-0.5" />}
                <div className="flex-1">
                  <span className={`font-medium ${check.status === 'pass' ? 'text-foreground' : check.status === 'warning' ? 'text-warning' : 'text-critical'}`}>{check.label}</span>
                  {check.note && <div className="text-xs text-muted-foreground mt-0.5">{check.note}</div>}
                </div>
                <Badge variant="outline" className={`text-[10px] ${check.status === 'pass' ? 'border-success text-success' : check.status === 'warning' ? 'border-warning text-warning' : 'border-critical text-critical'}`}>
                  {check.status}
                </Badge>
              </div>
            ))}
          </div>

          <Button size="sm" variant="outline" onClick={handleTestFill}>
            <Play className="w-3.5 h-3.5 mr-1.5" /> Run Test Fill
          </Button>

          {testResult && (
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-sm">
              <div className="font-semibold text-xs uppercase tracking-widest text-muted-foreground mb-2">Test Fill Result — {testResult.timestamp}</div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
                <span><span className="text-foreground">Template type:</span> {testResult.template_type}</span>
                <span><span className="text-foreground">Fields mapped:</span> <span className="text-success">{testResult.fields_mapped}</span> / {testResult.fields_total}</span>
                <span><span className="text-foreground">Fields failed:</span> <span className={testResult.fields_failed > 0 ? 'text-critical' : 'text-success'}>{testResult.fields_failed}</span></span>
                <span><span className="text-foreground">Output produced:</span> {testResult.output_produced ? <span className="text-success">Yes</span> : <span className="text-critical">No</span>}</span>
                <span><span className="text-foreground">Flattened:</span> {testResult.flattened ? 'Yes' : 'No'}</span>
                <span><span className="text-foreground">Signature mode:</span> {testResult.signature_mode}</span>
              </div>
              {testResult.missing_source_keys?.length > 0 && (
                <div className="text-xs text-warning">Missing source keys: {testResult.missing_source_keys.join(', ')}</div>
              )}
              <div className={`text-xs font-medium mt-2 ${testResult.fields_failed === 0 ? 'text-success' : 'text-warning'}`}>
                ↳ {testResult.qa_recommendation}
              </div>
            </div>
          )}
        </div>
      </MapperSection>

      {/* 6. QA status */}
      <MapperSection title="QA Status & Notes" icon={<FlaskConical className="w-4 h-4" />} open={expanded.qa} onToggle={() => toggle('qa')}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <LabeledField label="QA status">
              <Select value={draft.qa_status || 'draft'} onValueChange={v => set('qa_status', v)}>
                <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QA_STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </LabeledField>
            <LabeledField label="Last tested at">
              <Input value={draft.last_tested_at || ''} onChange={e => set('last_tested_at', e.target.value)} placeholder="YYYY-MM-DD" className="text-sm" />
            </LabeledField>
          </div>
          <LabeledField label="Last tested by">
            <Input value={draft.last_tested_by || ''} onChange={e => set('last_tested_by', e.target.value)} placeholder="Your name or team" className="text-sm" />
          </LabeledField>
          <LabeledField label="QA notes">
            <Textarea value={draft.qa_notes || ''} onChange={e => set('qa_notes', e.target.value)} className="text-sm resize-none" rows={3} placeholder="Issues found, pending tasks, upgrade notes…" />
          </LabeledField>
        </div>
      </MapperSection>

      {/* Save */}
      <div className="flex gap-2 pt-2">
        <Button onClick={handleSave} disabled={saving}>
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Saving…' : saveMsg || 'Save Template to County Record'}
        </Button>
      </div>
    </div>
  );
}

function MapperSection({ title, icon, open, onToggle, children }) {
  return (
    <Card className="overflow-hidden">
      <button className="w-full flex items-center gap-2 p-4 text-sm font-medium text-left hover:bg-muted/30 transition-colors" onClick={onToggle}>
        {icon}
        <span>{title}</span>
        <span className="ml-auto">
          {open ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </span>
      </button>
      {open && <div className="px-4 pb-4 border-t border-border pt-4">{children}</div>}
    </Card>
  );
}

function LabeledField({ label, children }) {
  return (
    <div>
      <label className="text-[10px] tracking-widest uppercase text-muted-foreground block mb-1">{label}</label>
      {children}
    </div>
  );
}