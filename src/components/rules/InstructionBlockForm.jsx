import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { INSTRUCTION_TYPE_LABELS } from '@/lib/ruleEngineEnums';

export default function InstructionBlockForm({ block, ruleSetId, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({ instruction_type: 'general', title: '', body: '', display_order: 0, active: true });

  useEffect(() => { if (block) setForm({ ...block }); }, [block]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Instruction Type</Label>
          <Select value={form.instruction_type} onValueChange={v => setForm(f => ({ ...f, instruction_type: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(INSTRUCTION_TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Display Order</Label>
          <Input type="number" className="mt-1" value={form.display_order} onChange={e => setForm(f => ({ ...f, display_order: parseInt(e.target.value) || 0 }))} />
        </div>
        <div className="flex items-center gap-3 pt-5">
          <Switch checked={form.active} onCheckedChange={v => setForm(f => ({ ...f, active: v }))} />
          <Label>Active</Label>
        </div>
      </div>
      <div>
        <Label>Title *</Label>
        <Input className="mt-1" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Mailing Instructions" />
      </div>
      <div>
        <Label>Body *</Label>
        <Textarea className="mt-1" rows={4} value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Full instruction text…" />
      </div>
      <div className="flex gap-2">
        <Button onClick={() => onSave({ ...form, rule_set_id: ruleSetId })} disabled={isSaving || !form.title || !form.body}>
          {isSaving ? 'Saving…' : block?.id ? 'Update Block' : 'Add Block'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}