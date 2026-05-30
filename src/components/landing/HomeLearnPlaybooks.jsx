import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GraduationCap, Map, BookOpen, CheckCircle2, ArrowRight } from 'lucide-react';

export default function HomeLearnPlaybooks() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24 bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-primary mb-4">
            <GraduationCap className="w-4 h-4" /> Learn while you work
          </div>
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-4 leading-tight">
            Training that turns into action.
          </h2>
          <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
            Most competitors split education into separate coaching or courses. We build it in.
            Follow structured lesson tracks, open county-specific playbooks, and get contextual
            help right inside the claim you're working.
          </p>
          <ul className="space-y-3 mb-8">
            {[
              'Structured lesson tracks from basics to advanced',
              'County-specific playbooks with rules & deadlines',
              'In-context help on every claim stage',
              'Progress tracking so you always know what\'s next',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-foreground">
                <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link to="/learn"><Button>Explore lessons <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
            <Link to="/playbooks"><Button variant="outline">Browse playbooks</Button></Link>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-5 hover-lift">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-info-soft text-info flex items-center justify-center"><BookOpen className="w-5 h-5" /></div>
              <div>
                <div className="font-medium text-foreground">Foundations track</div>
                <div className="text-xs text-muted-foreground">6 lessons · Beginner</div>
              </div>
              <span className="ml-auto text-xs font-medium text-success">75% complete</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden"><div className="h-full w-3/4 bg-gradient-success rounded-full" /></div>
          </Card>
          <Card className="p-5 hover-lift">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-warning-soft text-warning flex items-center justify-center"><Map className="w-5 h-5" /></div>
              <div>
                <div className="font-medium text-foreground">Inyo County, CA — Playbook</div>
                <div className="text-xs text-muted-foreground">Tax sale · Deadline 1 year · Easy rating 4/5</div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">Pro tip: file the assignment with the recorder before contacting the claimant to lock priority.</p>
          </Card>
          <Card className="p-5 hover-lift border-primary/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-new-soft text-status-new flex items-center justify-center"><GraduationCap className="w-5 h-5" /></div>
              <div>
                <div className="font-medium text-foreground">In-claim help</div>
                <div className="text-xs text-muted-foreground">"What should I verify before submitting in this county?"</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}