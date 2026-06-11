import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const TEMPLATE_CATEGORY_OPTIONS = [
  { value: 'initial_outreach', label: 'Initial outreach' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'document_request', label: 'Document request' },
  { value: 'status_update', label: 'Status update' },
  { value: 'other', label: 'Other' },
];

const EMPTY = { name: '', category: 'initial_outreach', subject: '', body: '' };

// Create/edit dialog for a personal outreach template.
export default function TemplateEditorDialog({ open, onOpenChange, template, onSave, isPending }) {
  const [form, setForm] = useState(EMPTY);
  useEffect(() => {
    if (open) setForm(template ? { name: template.name || '', category: template.category || 'initial_outreach', subject: template.subject || '', body: template.body || '' } : EMPTY);
  }, [open, template]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{template ? 'Edit template' : 'New template'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Name</Label>
              <Input className="mt-1.5" value={form.name} onChange={(e) => set('name')(e.target.value)} placeholder="First contact — tax sale" />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={set('category')}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TEMPLATE_CATEGORY_OPTIONS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Subject (optional)</Label>
            <Input className="mt-1.5" value={form.subject} onChange={(e) => set('subject')(e.target.value)} placeholder="Funds being held in your name — {{county}}" />
          </div>
          <div>
            <Label>Body</Label>
            <Textarea
              className="mt-1.5 font-mono text-sm"
              rows={8}
              value={form.body}
              onChange={(e) => set('body')(e.target.value)}
              placeholder={'Hi {{owner_name}},\n\nI work with property owners in {{county}}...'}
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Placeholders: {'{{owner_name}}'}, {'{{county}}'}, {'{{amount}}'} — auto-filled when used on a claim.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onSave(form)} disabled={!form.name.trim() || !form.body.trim() || isPending}>
            {isPending ? 'Saving…' : 'Save template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}