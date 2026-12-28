import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const TASKS = [
  { label: 'Set up my account', category: 'getting-started' },
  { label: 'Choose or change a plan', category: 'plans-billing' },
  { label: 'Create and file a claim', category: 'claims-workflow' },
  { label: 'Find and research leads', category: 'leads-research' },
  { label: 'Add my team', category: 'agency-teams' },
  { label: 'Look up a county', to: '/county-guides' },
];

const CARD_CLASS = 'flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-left font-medium text-foreground hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Task-based way into the knowledge base: "what do you want to do?" */
export default function TaskCards({ onPick }) {
  return (
    <section className="mb-12">
      <h2 className="font-display text-2xl text-foreground mb-4">What do you want to do?</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {TASKS.map((t) => t.to ? (
          <Link key={t.label} to={t.to} className={CARD_CLASS}>
            {t.label} <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
          </Link>
        ) : (
          <button key={t.label} type="button" onClick={() => onPick(t.category)} className={CARD_CLASS}>
            {t.label} <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}
