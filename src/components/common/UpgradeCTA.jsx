import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function UpgradeCTA({ title = 'Unlock the full platform', description = 'County playbooks, full lead feed, unlimited claims, OSINT tools, templates, and CSV export.', compact = false }) {
  if (compact) {
    return (
      <Link to="/upgrade">
        <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Upgrade to Pro
        </Button>
      </Link>
    );
  }
  return (
    <div className="rounded-xl border border-border bg-gradient-to-br from-primary to-primary/90 text-primary-foreground p-8 lg:p-10 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-3xl -translate-y-20 translate-x-20" />
      <div className="relative">
        <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-accent">
          <Sparkles className="w-3.5 h-3.5" /> Go Pro
        </div>
        <h3 className="font-display text-3xl mt-3">{title}</h3>
        <p className="text-primary-foreground/80 mt-3 max-w-xl leading-relaxed">{description}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/upgrade">
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
              Start 7-day free trial <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
          <Link to="/upgrade">
            <Button variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
              See plans
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}