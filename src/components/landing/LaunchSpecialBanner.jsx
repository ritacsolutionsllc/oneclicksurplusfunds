import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import { isLifetimeOfferActive } from '@/lib/offers';

export default function LaunchSpecialBanner() {
  // Do not show a "Limited Time Offer" after it has ended: checkout already refuses it,
  // so the banner was a dead end and false urgency above the hero.
  if (!isLifetimeOfferActive()) return null;
  return (
    <section className="relative overflow-hidden px-5 lg:px-10 py-12 lg:py-16 bg-gradient-to-b from-accent/12 to-transparent border-b border-accent/20">
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      </div>
      <div className="relative max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/15 border border-accent/30 mb-6">
          <AlertTriangle className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-accent">Limited Time Offer</span>
        </div>
        
        <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3 leading-tight">
          Launch Special: Lifetime Access To One Click Surplus Funds
        </h2>
        
        <p className="text-lg lg:text-xl text-foreground/80 mb-4">
          Lock in <span className="font-semibold text-accent">Lifetime PRO for $149</span> (normally $300) or <span className="font-semibold text-accent">Lifetime Agency for $249</span> (normally $500).
        </p>
        
        <p className="text-foreground/70 mb-8 max-w-2xl mx-auto leading-relaxed">
          Run your entire surplus funds business from one platform – leads, CRM pipeline, AI-assisted follow‑up, documents, and payouts in a single, simple dashboard. No monthly subscriptions. No hidden fees. One‑time lifetime purchase.
        </p>

        {/* Pro member refund note */}
        <div className="mb-8 p-4 bg-primary/8 border border-primary/20 rounded-lg max-w-2xl mx-auto">
          <p className="text-sm text-foreground/90">
            <span className="font-medium">PRO members:</span> Upgrade to Lifetime PRO for $149 and get your current PRO membership refunded. Convert your subscription into a one‑time lifetime purchase at launch pricing.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
          <Link to="/pricing">
            <Button size="lg" className="w-full sm:w-auto">
              Claim Lifetime PRO – $149
            </Button>
          </Link>
          <Link to="/pricing">
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              Upgrade To Lifetime Agency – $249
            </Button>
          </Link>
        </div>

        <p className="text-xs text-muted-foreground">
          No subscriptions. No hidden fees. Launch pricing valid until <span className="font-semibold text-foreground">July 4 only</span> – act now to secure lifetime access.
        </p>
      </div>
    </section>
  );
}