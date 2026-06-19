import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, X, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';

const DEADLINE = new Date('2026-07-04T23:59:59-07:00'); // July 4th Pacific

function useCountdown(target) {
  const calc = () => {
    const diff = target - Date.now();
    if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { expired: false, days, hours, minutes, seconds };
  };
  const [time, setTime] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setTime(calc()), 1000);
    return () => clearInterval(t);
  }, []);
  return time;
}

function Digit({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <div className="bg-white/15 border border-white/20 rounded-lg px-3 py-2 min-w-[52px] text-center">
        <span className="font-display text-3xl leading-none">{String(value).padStart(2, '0')}</span>
      </div>
      <span className="text-[9px] tracking-widest uppercase text-primary-foreground/60 mt-1">{label}</span>
    </div>
  );
}

export default function LifetimeOfferBanner({ user }) {
  const { expired, days, hours, minutes, seconds } = useCountdown(DEADLINE);
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem('lifetime_banner_dismissed') === '1'; } catch { return false; }
  });

  // Don't show if dismissed, expired, or user already has lifetime/pro plan
  if (dismissed || expired) return null;
  const plan = user?.plan || '';
  if (plan === 'lifetime_pro' || plan === 'lifetime_agency') return null;

  const handleDismiss = () => {
    try { localStorage.setItem('lifetime_banner_dismissed', '1'); } catch {}
    setDismissed(true);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 text-white p-6 lg:p-8 shadow-xl">
      {/* Decorative blurs */}
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-12 w-64 h-64 rounded-full bg-black/10 blur-3xl pointer-events-none" />

      <button
        onClick={handleDismiss}
        className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="relative flex flex-col lg:flex-row lg:items-center gap-6">
        {/* Copy */}
        <div className="flex-1 min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-amber-200 font-semibold mb-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-amber-200 opacity-70 animate-ping" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-200" />
            </span>
            <Timer className="w-3.5 h-3.5" />
            July 4th Special · Ends midnight
          </div>
          <h2 className="font-display text-3xl lg:text-4xl leading-tight">
            Lifetime PRO — one payment, forever.
          </h2>
          <p className="text-white/85 mt-2 max-w-lg text-sm leading-relaxed">
            Lock in full Pro access permanently for <span className="font-bold text-amber-200">$99</span> — no monthly fees, ever.
            Unlimited claims, OSINT lab, enrichment, playbooks, and priority support included.
          </p>
          <div className="mt-4">
            <Link to="/upgrade?offer=lifetime">
              <Button className="bg-white text-orange-600 hover:bg-amber-50 font-bold shadow-lg">
                <Sparkles className="w-4 h-4 mr-1.5" />
                Get Lifetime PRO for $99
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Countdown */}
        <div className="flex-shrink-0">
          <div className="text-[10px] tracking-widest uppercase text-white/60 text-center mb-3">Offer expires in</div>
          <div className="flex items-end gap-2">
            <Digit value={days} label="days" />
            <span className="font-display text-2xl mb-3 text-white/50">:</span>
            <Digit value={hours} label="hrs" />
            <span className="font-display text-2xl mb-3 text-white/50">:</span>
            <Digit value={minutes} label="min" />
            <span className="font-display text-2xl mb-3 text-white/50">:</span>
            <Digit value={seconds} label="sec" />
          </div>
        </div>
      </div>
    </div>
  );
}