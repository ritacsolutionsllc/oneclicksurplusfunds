import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, User, Phone, MapPin, Mail, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const SEARCH_TYPES = [
  { id: 'person', label: 'Person', icon: User },
  { id: 'phone', label: 'Phone', icon: Phone },
  { id: 'address', label: 'Address', icon: MapPin },
  { id: 'email', label: 'Email', icon: Mail },
];

export default function EnrichmentSearchForm({ onSubmit, loading, defaultType = 'person' }) {
  const [type, setType] = useState(defaultType);
  const [form, setForm] = useState({ first_name: '', last_name: '', city: '', state: '', address: '', phone: '', email: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {};
    if (type === 'person') {
      if (form.first_name) payload.first_name = form.first_name.trim();
      if (form.last_name) payload.last_name = form.last_name.trim();
      if (form.city) payload.city = form.city.trim();
      if (form.state) payload.state = form.state.trim().toUpperCase();
    } else if (type === 'phone') {
      payload.phone = form.phone.trim();
    } else if (type === 'address') {
      payload.address = form.address.trim();
      if (form.city) payload.city = form.city.trim();
      if (form.state) payload.state = form.state.trim().toUpperCase();
    } else if (type === 'email') {
      payload.email = form.email.trim();
    }
    onSubmit({ search_type: type, input: payload });
  };

  const canSubmit = (() => {
    if (loading) return false;
    if (type === 'person') return !!(form.first_name || form.last_name);
    if (type === 'phone') return form.phone.replace(/\D/g, '').length >= 7;
    if (type === 'address') return form.address.length >= 5;
    if (type === 'email') return form.email.includes('@');
    return false;
  })();

  return (
    <Card className="p-6">
      <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-3">Enrichment query</div>
      <div className="flex flex-wrap gap-1.5 mb-5">
        {SEARCH_TYPES.map((t) => {
          const Icon = t.icon;
          const active = type === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors border',
                active ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground/80 border-border hover:bg-secondary'
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {type === 'person' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">First name</Label>
              <Input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="James" />
            </div>
            <div>
              <Label className="text-xs">Last name</Label>
              <Input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="Whitman" />
            </div>
            <div>
              <Label className="text-xs">City</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Bishop" />
            </div>
            <div>
              <Label className="text-xs">State</Label>
              <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="CA" maxLength={2} />
            </div>
          </div>
        )}
        {type === 'phone' && (
          <div>
            <Label className="text-xs">Phone number</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(555) 123-4567" />
          </div>
        )}
        {type === 'address' && (
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Street address</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123 Main St" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">City</Label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">State</Label>
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} maxLength={2} />
              </div>
            </div>
          </div>
        )}
        {type === 'email' && (
          <div>
            <Label className="text-xs">Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
          </div>
        )}

        <div className="pt-2 flex items-center justify-between gap-3">
          <p className="text-[11px] text-muted-foreground italic">Runs paid + open-web sources in parallel. Each enrichment consumes 1 of your daily searches.</p>
          <Button type="submit" disabled={!canSubmit}>
            {loading ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Enriching…</> : <><Search className="w-4 h-4 mr-1.5" /> Run enrichment</>}
          </Button>
        </div>
      </form>
    </Card>
  );
}