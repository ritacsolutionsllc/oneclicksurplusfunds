import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Download } from 'lucide-react';
import { trackBook } from '@/lib/bookAnalytics';

export default function BookLeadForm() {
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [state, setState] = useState({ loading: false, error: '', sampleUrl: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setState({ loading: true, error: '', sampleUrl: '' });
    try {
      const res = await base44.functions.invoke('captureBookLead', form);
      trackBook('book_lead_captured', { source: 'free_chapter' });
      setState({ loading: false, error: '', sampleUrl: res.data.sample_url });
    } catch (err) {
      setState({ loading: false, error: err?.response?.data?.error || 'Something went wrong. Please try again.', sampleUrl: '' });
    }
  };

  return (
    <section id="free-chapter" className="bg-background py-16">
      <div className="max-w-2xl mx-auto px-6">
        <h2 className="font-display text-3xl sm:text-4xl text-center text-foreground">Get a Free Chapter</h2>
        <p className="mt-3 text-center text-muted-foreground">Enter your details and read the free sample now: the OneClick Method, Chapter 1, Chapter 2, and the lead-vetting chapter.</p>
        {state.sampleUrl ? (
          <div className="mt-8 rounded-xl border bg-card p-6 text-center shadow-sm">
            <p className="font-semibold text-foreground">Your free chapter is ready.</p>
            <Button asChild size="lg" className="mt-4 bg-accent text-accent-foreground hover:bg-accent/90">
              <a href={state.sampleUrl} target="_blank" rel="noreferrer"><Download className="w-4 h-4" /> Download Free Chapter</a>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 rounded-xl border bg-card p-6 shadow-sm space-y-4">
            <div><Label htmlFor="bl-name">Name</Label><Input id="bl-name" required value={form.name} onChange={set('name')} autoComplete="name" /></div>
            <div><Label htmlFor="bl-email">Email</Label><Input id="bl-email" type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></div>
            <div><Label htmlFor="bl-phone">Phone number (optional)</Label><Input id="bl-phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" /></div>
            {state.error && <p className="text-sm text-destructive">{state.error}</p>}
            <Button type="submit" size="lg" disabled={state.loading} className="w-full bg-primary text-primary-foreground">
              {state.loading && <Loader2 className="w-4 h-4 animate-spin" />} Send Me the Free Chapter
            </Button>
            <p className="text-xs text-muted-foreground">By submitting, you agree to receive emails about surplus funds education. Unsubscribe anytime.</p>
          </form>
        )}
      </div>
    </section>
  );
}