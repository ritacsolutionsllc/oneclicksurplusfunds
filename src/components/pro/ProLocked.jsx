import React from 'react';
import { Link } from 'react-router-dom';
import { Crown, Sparkles, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function ProLocked() {
  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-10 py-16">
      <Card className="p-10 text-center border-accent/40 bg-gradient-to-br from-accent/5 to-background">
        <div className="w-14 h-14 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center mx-auto mb-5">
          <Crown className="w-7 h-7 text-accent-foreground" />
        </div>
        <div className="text-[11px] tracking-[0.24em] uppercase text-accent-foreground/80 mb-2">Members Only</div>
        <h1 className="font-display text-4xl leading-tight">The Pro Members area</h1>
        <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
          Advanced playbooks, OSINT Lab, claim templates, weekly Pro Tips, monthly office hours, and the private operator community — all in one place.
        </p>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-left max-w-md mx-auto mt-7">
          {[
            'Advanced county playbooks',
            'OSINT Lab + saved searches',
            'Claim templates & packet builder',
            'Weekly Pro Tips',
            'Monthly office hours',
            'Private operator community',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-accent-foreground mt-0.5 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/upgrade">
            <Button size="lg" className="gap-2">
              <Sparkles className="w-4 h-4" /> Start 7-day Pro trial
            </Button>
          </Link>
          <Link to="/upgrade">
            <Button size="lg" variant="outline">See plans</Button>
          </Link>
        </div>
        <div className="text-xs text-muted-foreground mt-4">Cancel anytime. $49/month or $470.40/year.</div>
      </Card>
    </div>
  );
}