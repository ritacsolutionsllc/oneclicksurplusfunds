import React from 'react';
import { Star } from 'lucide-react';

const QUOTES = [
  ['The vetting checklist alone saved me from chasing a lead that was already spoken for.', 'Sample reader, real estate investor'],
  ['Finally a plain-English explanation of liens, deadlines, and fee caps. Clear and honest.', 'Sample reader, paralegal'],
  ['I started with one county like the book suggests and learned the process without overspending.', 'Sample reader, side hustler'],
];

export default function BookProof() {
  return (
    <section className="bg-secondary py-16">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="font-display text-3xl sm:text-4xl text-center text-foreground">What Readers Are Saying</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {QUOTES.map(([quote, who]) => (
            <figure key={who} className="rounded-xl bg-card border p-6 shadow-sm">
              <div className="flex gap-0.5 text-accent mb-3" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <blockquote className="text-foreground">"{quote}"</blockquote>
              <figcaption className="mt-3 text-sm text-muted-foreground">{who}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Sample testimonials for illustration. Results vary; surplus funds recovery is not guaranteed income.
        </p>
      </div>
    </section>
  );
}