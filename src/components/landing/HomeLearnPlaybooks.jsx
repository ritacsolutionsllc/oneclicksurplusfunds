import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GraduationCap, Map, BookOpen, CheckCircle2, ArrowRight } from 'lucide-react';

const EXAMPLES = [
  { icon: BookOpen, title: 'Lesson tracks', text: 'Start with how surplus is created and who can claim it, then work up to complex cases.' },
  { icon: Map, title: 'County playbooks', text: 'Where to file, which documents to gather, and the deadlines to confirm.' },
  { icon: GraduationCap, title: 'Certification', text: 'Finish the training to earn a certification badge in the app.' },
];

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
            Follow lesson tracks and open county playbooks next to the claims you're working. Included with Pro.
          </p>
          <ul className="space-y-3 mb-8">
            {[
              'Structured lesson tracks from basics to advanced',
              'County-specific playbooks with rules & deadlines',
              'Progress tracking so you always know what\'s next',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-foreground">
                <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link to="/pricing"><Button>See Pro <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
            <Link to="/county-guides"><Button variant="outline">Read free county guides</Button></Link>
          </div>
        </div>

        <div className="space-y-4">
          {EXAMPLES.map((e) => (
            <Card key={e.title} className="p-5 flex items-start gap-3">
              <e.icon className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-medium text-foreground">{e.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{e.text}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}