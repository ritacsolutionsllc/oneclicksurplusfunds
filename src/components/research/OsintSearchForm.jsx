import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Loader2, User, Home, Phone, Mail } from 'lucide-react';

const TYPES = [
  { id: 'person', label: 'Person', icon: User },
  { id: 'address', label: 'Address', icon: Home },
  { id: 'phone', label: 'Phone', icon: Phone },
  { id: 'email', label: 'Email', icon: Mail },
];

export default function OsintSearchForm({ onSearch, isLoading, defaultLink }) {
  const [type, setType] = useState('person');
  const [input, setInput] = useState({});
  const [linkType, setLinkType] = useState(defaultLink?.linkType || 'none');
  const [linkId, setLinkId] = useState(defaultLink?.linkId || '');

  useEffect(() => {
    if (defaultLink) {
      setLinkType(defaultLink.linkType || 'none');
      setLinkId(defaultLink.linkId || '');
      if (defaultLink.prefill) setInput(defaultLink.prefill);
    }
  }, [defaultLink]);

  const { data: claims = [] } = useQuery({
    queryKey: ['claims', 'for-osint'],
    queryFn: () => base44.entities.Claim.list('-created_date', 50),
    enabled: linkType === 'claim',
    // Link picker only — a minute of staleness cannot hide a claim the user just made.
    staleTime: 60_000,
  });
  const { data: leads = [] } = useQuery({
    queryKey: ['leads', 'for-osint'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-created_date', limit: 100 });
      return res.data.items || [];
    },
    enabled: linkType === 'lead',
  });

  const update = (key, val) => setInput((s) => ({ ...s, [key]: val }));

  const submit = (e) => {
    e.preventDefault();
    onSearch({
      search_type: type,
      input,
      linked_lead_id: linkType === 'lead' ? linkId : null,
      linked_claim_id: linkType === 'claim' ? linkId : null,
    });
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        {TYPES.map((t) => {
          const Icon = t.icon;
          const active = t.id === type;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} className="space-y-4">
        {type === 'person' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="First name"><Input value={input.first_name || ''} onChange={(e) => update('first_name', e.target.value)} /></Field>
            <Field label="Last name"><Input value={input.last_name || ''} onChange={(e) => update('last_name', e.target.value)} /></Field>
            <Field label="City"><Input value={input.city || ''} onChange={(e) => update('city', e.target.value)} /></Field>
            <Field label="State"><Input placeholder="CA" value={input.state || ''} onChange={(e) => update('state', e.target.value)} /></Field>
          </div>
        )}
        {type === 'address' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Street address" className="sm:col-span-2">
              <Input value={input.address || ''} onChange={(e) => update('address', e.target.value)} />
            </Field>
            <Field label="City"><Input value={input.city || ''} onChange={(e) => update('city', e.target.value)} /></Field>
            <Field label="State"><Input placeholder="CA" value={input.state || ''} onChange={(e) => update('state', e.target.value)} /></Field>
          </div>
        )}
        {type === 'phone' && (
          <Field label="Phone number">
            <Input placeholder="555-123-4567" value={input.phone || ''} onChange={(e) => update('phone', e.target.value)} />
          </Field>
        )}
        {type === 'email' && (
          <Field label="Email address">
            <Input type="email" value={input.email || ''} onChange={(e) => update('email', e.target.value)} />
          </Field>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t">
          <Field label="Link this search to">
            <Select value={linkType} onValueChange={(v) => { setLinkType(v); setLinkId(''); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Don't link</SelectItem>
                <SelectItem value="lead">A lead</SelectItem>
                <SelectItem value="claim">A claim</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {linkType !== 'none' && (
            <Field label={linkType === 'lead' ? 'Lead' : 'Claim'}>
              <Select value={linkId} onValueChange={setLinkId}>
                <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  {linkType === 'lead' && leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.owner_name} — {l.county_slug}</SelectItem>
                  ))}
                  {linkType === 'claim' && claims.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.owner_name} — {c.county_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </div>

        <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
          Run search
        </Button>
      </form>
    </Card>
  );
}

function Field({ label, children, className = '' }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}