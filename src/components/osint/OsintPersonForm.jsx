import React from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Search, Loader2, Eraser, Wand2 } from 'lucide-react';

const SAMPLE = { first_name: 'James', last_name: 'Whitman', city: 'Bishop', state: 'CA' };

/**
 * Pure person-search form. Parent owns state.
 */
export default function OsintPersonForm({ value, onChange, onSubmit, onClear, onSample, isLoading }) {
  const update = (k, v) => onChange({ ...value, [k]: v });

  const canSubmit = (value.first_name || '').trim() && (value.last_name || '').trim();

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display text-xl">Person search</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Name, plus city/state for accuracy.</p>
        </div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (canSubmit) onSubmit(); }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="First name *">
            <Input value={value.first_name || ''} onChange={(e) => update('first_name', e.target.value)} />
          </Field>
          <Field label="Last name *">
            <Input value={value.last_name || ''} onChange={(e) => update('last_name', e.target.value)} />
          </Field>
          <Field label="City">
            <Input value={value.city || ''} onChange={(e) => update('city', e.target.value)} />
          </Field>
          <Field label="State">
            <Input placeholder="CA" maxLength={2} value={value.state || ''} onChange={(e) => update('state', e.target.value.toUpperCase())} />
          </Field>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t">
          <Button type="submit" disabled={!canSubmit || isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            Search
          </Button>
          <Button type="button" variant="outline" onClick={onClear} disabled={isLoading}>
            <Eraser className="w-4 h-4 mr-2" /> Clear
          </Button>
          <Button type="button" variant="ghost" onClick={() => { onChange(SAMPLE); onSample?.(); }} disabled={isLoading}>
            <Wand2 className="w-4 h-4 mr-2" /> Use sample
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}