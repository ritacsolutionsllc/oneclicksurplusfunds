import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  REQUIREMENT_TYPE_LABELS, REQUIREMENT_STATUS_LABELS, RULE_PRIORITY_LABELS, REQUIREMENT_KEY_LABELS, CONDITION_FIELDS, RULE_OPERATOR_LABELS
} from '@/lib/ruleEngineEnums';
import { Card } from '@/components/ui/card';

const EMPTY_OUTPUT = {
  display_label: '',
  help_text: '',
  blocking: false,
  show_in_checklist: true,
  show_in_packet: true,
  show_in_intake: true,
  notarization_required: false,
  separate_per_parcel: false,
  warning_text: '',
};

const EMPTY_CONDITION = { mode: 'none', items: [] };

export default function RequirementRuleForm({ rule, ruleSetId, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({
    rule_name: '', requirement_type: 'document', requirement_key: 'claim_form',
    status: 'required', priority: 'normal', active: true, notes: '', source_reference: '', sort_order: 0,
  });
  const [output, setOutput] = useState({ ...EMPTY_OUTPUT });
  const [condMode, setCondMode] = useState('none');
  const [condItems, setCondItems] = useState([]);
  const [jsonError, setJsonError] = useState('');

  useEffect(() => {
    if (rule) {
      setForm({ ...rule });
      try { setOutput({ ...EMPTY_OUTPUT, ...JSON.parse(rule.output_json || '{}') }); } catch {}
      try {
        const c = JSON.parse(rule.condition_json || 'null');
        if (c) {
          const mode = c.all ? 'all' : c.any ? 'any' : c.none ? 'none_of' : 'single';
          const items = c.all || c.any || c.none || (c.field ? [c] : []);
          setCondMode(mode); setCondItems(items);
        } else { setCondMode('none'); setCondItems([]); }
      } catch {}
    }
  }, [rule]);

  const buildConditionJson = () => {
    if (condMode === 'none' || !condItems.length) return null;
    const key = condMode === 'all' ? 'all' : condMode === 'any' ? 'any' : condMode === 'none_of' ? 'none' : null;
    if (condMode === 'single' && condItems[0]) return condItems[0];
    if (key) return { [key]: condItems };
    return null;
  };

  const handleSave = () => {
    setJsonError('');
    const condition = buildConditionJson();
    onSave({
      ...form,
      rule_set_id: ruleSetId,
      output_json: JSON.stringify(output),
      condition_json: condition ? JSON.stringify(condition) : null,
    });
  };

  const addCondItem = () => setCondItems(p => [...p, { field: 'claimant.role', operator: 'equals', value: '' }]);
  const updateCondItem = (i, key, val) => setCondItems(p => p.map((item, idx) => idx === i ? { ...item, [key]: val } : item));
  const removeCondItem = (i) => setCondItems(p => p.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Label>Rule Name *</Label>
          <Input className="mt-1" value={form.rule_name} onChange={e => setForm(f => ({ ...f, rule_name: e.target.value }))} placeholder="e.g. Photo ID Required" />
        </div>
        <div>
          <Label>Requirement Type</Label>
          <Select value={form.requirement_type} onValueChange={v => setForm(f => ({ ...f, requirement_type: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(REQUIREMENT_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Requirement Key</Label>
          <Select value={form.requirement_key} onValueChange={v => setForm(f => ({ ...f, requirement_key: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(REQUIREMENT_KEY_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(REQUIREMENT_STATUS_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(RULE_PRIORITY_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Sort Order</Label>
          <Input type="number" className="mt-1" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: parseInt(e.target.value) || 0 }))} />
        </div>
        <div className="flex items-center gap-3 pt-5">
          <Switch checked={form.active} onCheckedChange={v => setForm(f => ({ ...f, active: v }))} />
          <Label>Active</Label>
        </div>
      </div>

      {/* Output JSON builder */}
      <Card className="p-4 space-y-3">
        <div className="text-sm font-semibold">Output Configuration</div>
        <div>
          <Label>Display Label *</Label>
          <Input className="mt-1" value={output.display_label} onChange={e => setOutput(o => ({ ...o, display_label: e.target.value }))} placeholder="e.g. Government-Issued Photo ID" />
        </div>
        <div>
          <Label>Help Text</Label>
          <Textarea className="mt-1" rows={2} value={output.help_text} onChange={e => setOutput(o => ({ ...o, help_text: e.target.value }))} placeholder="Why is this required? What counts as acceptable?" />
        </div>
        <div>
          <Label>Warning Text (optional)</Label>
          <Input className="mt-1" value={output.warning_text || ''} onChange={e => setOutput(o => ({ ...o, warning_text: e.target.value }))} placeholder="Warning shown to filer" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            ['blocking', 'Blocking (gates packet)'],
            ['notarization_required', 'Notarization Required'],
            ['show_in_checklist', 'Show in Checklist'],
            ['show_in_packet', 'Show in Packet'],
            ['show_in_intake', 'Show in Intake'],
            ['separate_per_parcel', 'Separate Per Parcel'],
          ].map(([key, lbl]) => (
            <div key={key} className="flex items-center gap-2">
              <Switch checked={!!output[key]} onCheckedChange={v => setOutput(o => ({ ...o, [key]: v }))} />
              <Label className="text-xs">{lbl}</Label>
            </div>
          ))}
        </div>
      </Card>

      {/* Condition builder */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">Condition Logic</div>
          <Select value={condMode} onValueChange={v => { setCondMode(v); if (v === 'none') setCondItems([]); else if (!condItems.length) addCondItem(); }}>
            <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Always applies</SelectItem>
              <SelectItem value="all">All of (AND)</SelectItem>
              <SelectItem value="any">Any of (OR)</SelectItem>
              <SelectItem value="none_of">None of (NOT)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {condMode !== 'none' && (
          <div className="space-y-2">
            {condItems.map((item, i) => (
              <div key={i} className="flex items-center gap-2 flex-wrap">
                <Select value={item.field} onValueChange={v => updateCondItem(i, 'field', v)}>
                  <SelectTrigger className="flex-1 min-w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{CONDITION_FIELDS.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={item.operator} onValueChange={v => updateCondItem(i, 'operator', v)}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(RULE_OPERATOR_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                </Select>
                {!['exists', 'not_exists', 'boolean_true', 'boolean_false'].includes(item.operator) && (
                  <Input className="flex-1 min-w-[100px] h-8 text-xs" value={item.value || ''} onChange={e => updateCondItem(i, 'value', e.target.value)} placeholder="value" />
                )}
                <Button size="sm" variant="ghost" className="h-8 px-2 text-destructive" onClick={() => removeCondItem(i)}>✕</Button>
              </div>
            ))}
            <Button size="sm" variant="outline" className="text-xs" onClick={addCondItem}>+ Add condition</Button>
          </div>
        )}
      </Card>

      <div>
        <Label>Source Reference</Label>
        <Input className="mt-1" value={form.source_reference || ''} onChange={e => setForm(f => ({ ...f, source_reference: e.target.value }))} placeholder="URL or citation for this rule" />
      </div>
      <div>
        <Label>Admin Notes</Label>
        <Textarea className="mt-1" rows={2} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>

      {jsonError && <div className="text-xs text-destructive">{jsonError}</div>}

      <div className="flex gap-2 pt-2">
        <Button onClick={handleSave} disabled={isSaving || !form.rule_name}>
          {isSaving ? 'Saving…' : rule?.id ? 'Update Rule' : 'Add Rule'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}