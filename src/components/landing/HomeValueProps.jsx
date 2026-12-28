import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Fingerprint, Search } from 'lucide-react';

const BENEFITS = [
  {
    icon: Search,
    title: 'Find opportunities',
    body: 'Search surplus from tax sales and foreclosures by state, county, and amount, or import a list you already have.',
  },
  {
    icon: Fingerprint,
    title: 'Research owners',
    body: 'Look up property records and contact details, and keep what you learn attached to the claim.',
  },
  {
    icon: Briefcase,
    title: 'Manage claims',
    body: 'Track tasks, documents, deadlines, and signatures from first research through to payment.',
  },
];

export default function HomeValueProps() {
  return (
    <section className="px-5 lg:px-10 py-12 lg:py-16 bg-muted/40">
      <div className="max-w-6xl mx-auto">
        <h2 className="sr-only">What you can do</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {BENEFITS.map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <Icon className="w-6 h-6 text-primary mb-3" aria-hidden="true" />
              <h3 className="font-display text-2xl text-foreground mb-2">{title}</h3>
              <p className="text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
        <Link to="/features" className="inline-flex items-center gap-1.5 mt-8 text-primary font-medium hover:underline underline-offset-4">
          See all features <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
