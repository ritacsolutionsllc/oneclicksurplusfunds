import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const STEPS = [
  { n: 1, title: 'Search or import leads', text: 'Pull surplus opportunities from county lists or upload your own.' },
  { n: 2, title: 'Filter & prioritize', text: 'Sort by amount, urgency, county difficulty, and lead score.' },
  { n: 3, title: 'Convert to a claim', text: 'Turn a promising lead into a guided claim workspace in one click.' },
  { n: 4, title: 'Research, contact & document', text: 'Verify the claimant, send outreach, build the packet, and submit.' },
  { n: 5, title: 'Track progress & recoveries', text: 'Follow stages, agreements, and paid claims through to recovery.' },
];

export default function HomeHowItWorks() {
  return (
    <section className="px-5 lg:px-10 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl lg:text-4xl text-foreground mb-3">From lead to recovery in five steps</h2>
          <p className="text-muted-foreground text-lg">A repeatable workflow that keeps every case moving forward.</p>
        </div>

        <div className="relative grid md:grid-cols-5 gap-4">
          <div className="hidden md:block absolute top-7 left-[10%] right-[10%] h-px bg-border" />
          {STEPS.map((s) => (
            <div key={s.n} className="relative text-center md:text-left">
              <div className="w-14 h-14 rounded-full bg-card border-2 border-primary/30 text-primary font-display text-xl flex items-center justify-center mx-auto md:mx-0 mb-4 relative z-10">
                {s.n}
              </div>
              <h3 className="font-medium text-foreground mb-1.5">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Link to="/how-it-works">
            <Button variant="outline" size="lg">
              See the full workflow <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}