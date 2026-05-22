import React from 'react';
import { Link } from 'react-router-dom';
import { Rocket, Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AnnouncementBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary via-primary to-[hsl(var(--status-new))] text-primary-foreground p-6 lg:p-8 shadow-lg">
      {/* Decorative blurs */}
      <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-accent/25 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex flex-col lg:flex-row lg:items-center gap-6">
        <div className="flex-1 min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-accent font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-70 animate-ping" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
            </span>
            <Rocket className="w-3.5 h-3.5" />
            Big things are coming
          </div>

          <h2 className="font-display text-3xl lg:text-4xl leading-tight mt-3">
            OneClick Surplus Funds is leveling up.
          </h2>
          <p className="text-primary-foreground/85 mt-3 max-w-2xl leading-relaxed">
            Major upgrades and powerful new features are right around the corner — we're building
            <span className="font-medium text-white"> the leading source of surplus funds intelligence on the internet</span>.
            Stay tuned, and sign up now to be part of something big.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/upgrade">
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">
                <Sparkles className="w-4 h-4 mr-1.5" />
                Get on board — Sign up
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
            <Link to="/referrals">
              <Button variant="outline" className="border-primary-foreground/40 bg-white/5 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground">
                Refer a friend — both get Pro free
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}