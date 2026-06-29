import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, GraduationCap, CalendarDays } from 'lucide-react';

export default function HomeFinalCTA() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="font-display text-3xl lg:text-5xl text-foreground mb-4 leading-tight">
          You're one deal away.
        </h2>
        <p className="text-lg text-muted-foreground mb-3 max-w-xl mx-auto">
          You don't need 100 leads. You need one good one.
        </p>
        <p className="text-base text-muted-foreground mb-9 max-w-xl mx-auto">
          Start free and see today's best opportunities.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/signup">
            <Button size="lg" className="h-12 px-7 text-base">Start Free <ArrowRight className="w-5 h-5 ml-2" /></Button>
          </Link>
          <Link to="/top-surplus-leads-today">
            <Button size="lg" variant="outline" className="h-12 px-7 text-base">See Today's Best Leads</Button>
          </Link>
        </div>
        <p className="text-sm text-muted-foreground mt-5">No credit card needed · Cancel anytime</p>
      </div>
    </section>
  );
}