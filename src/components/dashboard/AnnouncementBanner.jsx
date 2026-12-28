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
Built for surplus-funds operators
          </div>

          <h2 className="font-display text-3xl lg:text-4xl leading-tight mt-3">
            Replace spreadsheets with a repeatable recovery workflow.
          </h2>
          <p className="text-primary-foreground/85 mt-3 max-w-2xl leading-relaxed">
            OneClick Surplus Funds helps you move from county research to claimant outreach, document prep,
            filing reminders, and case tracking — with the structure generic CRMs do not provide.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/upgrade">
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">
                <Sparkles className="w-4 h-4 mr-1.5" />
                Start trial
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" className="border-primary-foreground/40 bg-white/5 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground">
                Request onboarding
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}