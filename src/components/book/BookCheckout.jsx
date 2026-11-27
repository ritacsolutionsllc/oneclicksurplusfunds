import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Loader2, Lock, Zap, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { trackBook } from '@/lib/bookAnalytics';

export default function BookCheckout() {
  const [loading, setLoading] = useState(false);

  const buy = async () => {
    trackBook('book_checkout_start');
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open('', '_blank') : null;
    if (isFramed && !tab) { toast.error('Allow popups to continue to checkout.'); return; }
    if (tab) tab.opener = null;
    setLoading(true);
    try {
      const res = await base44.functions.invoke('createBookCheckout', {});
      const url = res?.data?.url || res?.url;
      // Never navigate anywhere but Stripe's own hosted checkout.
      if (!url || !/^https:\/\/checkout\.stripe\.com\//.test(url)) {
        throw new Error(`createBookCheckout returned no usable Stripe URL (status ${res?.status ?? 'unknown'})`);
      }
      if (tab) tab.location.replace(url); else window.location.assign(url);
    } catch (error) {
      // Surface the real cause in the console — a bare toast made a 400 look like a mystery outage.
      console.error('Book checkout failed:', error?.response?.status || '', error?.response?.data || error?.message || error);
      tab?.close();
      toast.error('Could not start checkout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="buy" className="bg-sidebar text-sidebar-foreground py-16">
      <div className="max-w-xl mx-auto px-6 text-center">
        <h2 className="font-display text-3xl sm:text-4xl text-white">Get the Complete Guide</h2>
        <div className="mt-8 rounded-2xl bg-white text-slate-900 p-8 shadow-2xl border-t-4 border-accent">
          <div className="text-sm font-semibold tracking-wide text-primary">DIGITAL PDF EDITION</div>
          <div className="mt-2 font-display text-6xl text-slate-900">$19</div>
          <ul className="mt-5 space-y-2 text-left text-sm text-slate-700">
            <li className="flex gap-2"><FileText className="w-4 h-4 mt-0.5 text-primary shrink-0" /> 40-page step-by-step guide plus checklists and templates</li>
            <li className="flex gap-2"><Zap className="w-4 h-4 mt-0.5 text-primary shrink-0" /> Instant download right after payment</li>
            <li className="flex gap-2"><Lock className="w-4 h-4 mt-0.5 text-primary shrink-0" /> Secure payment processing by Stripe</li>
          </ul>
          <Button onClick={buy} disabled={loading} size="lg" className="mt-6 w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />} Buy & Download Instantly
          </Button>
          <p className="mt-3 text-xs text-slate-500">Educational use only. Not legal, tax, or financial advice.</p>
        </div>
      </div>
    </section>
  );
}