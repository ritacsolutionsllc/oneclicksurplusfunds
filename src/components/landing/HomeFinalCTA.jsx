import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, GraduationCap, CalendarDays } from 'lucide-react';

export default function HomeFinalCTA() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="font-display text-3xl lg:text-5xl text-foreground mb-4 leading-tight">
          Run your surplus-funds business like an operation, not a spreadsheet.
        </h2>
        <p className="text-lg text-muted-foreground mb-9 max-w-2xl mx-auto">
          Start free, learn the workflow, and upgrade when you're ready to convert leads into recoveries.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/signup">
            <Button size="lg" className="h-12 px-7 text-base">Start free <ArrowRight className="w-5 h-5 ml-2" /></Button>
          </Link>
          <Link to="/learn">
            <Button size="lg" variant="outline" className="h-12 px-7 text-base"><GraduationCap className="w-5 h-5 mr-2" /> Explore lessons</Button>
          </Link>
          <Link to="/contact">
            <Button size="lg" variant="ghost" className="h-12 px-7 text-base"><CalendarDays className="w-5 h-5 mr-2" /> Book a demo</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}