import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Search, Send, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'leads', label: 'Find leads', icon: Search },
  { id: 'claims', label: 'Manage claims', icon: Briefcase },
  { id: 'outreach', label: 'Reach owners', icon: Send },
];

const SAMPLE_LEADS = [
  { place: 'Example County, FL', type: 'Tax deed sale', amount: '$18,400', note: 'Deadline set' },
  { place: 'Sample County, CA', type: 'Tax sale', amount: '$9,750', note: 'Needs owner research' },
  { place: 'Demo County, GA', type: 'Foreclosure sale', amount: '$31,200', note: 'New' },
];

const SAMPLE_PHASES = [
  { title: 'Research', cards: ['Example County, FL', 'Demo County, GA'] },
  { title: 'Contact', cards: ['Sample County, CA'] },
  { title: 'Submission', cards: ['Test County, TX'] },
  { title: 'Recovered', cards: [] },
];

const SAMPLE_TASKS = [
  { label: 'Confirm the surplus amount with the county', done: true },
  { label: 'Verify who is entitled to the funds', done: true },
  { label: 'Send the introduction letter', done: false },
  { label: 'Send the fee agreement for signature', done: false },
];

/** Interactive illustration of the three main screens. All data is made up and labelled as such. */
export default function ProductDemo() {
  const [active, setActive] = useState('leads');

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const index = TABS.findIndex((t) => t.id === active);
    const next = TABS[(index + step + TABS.length) % TABS.length];
    setActive(next.id);
    document.getElementById(`demo-tab-${next.id}`)?.focus();
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-border bg-muted/40 px-3 py-2">
        <div role="tablist" aria-label="Product preview" onKeyDown={onKeyDown} className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`demo-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              aria-controls="demo-panel"
              tabIndex={active === t.id ? 0 : -1}
              onClick={() => setActive(t.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active === t.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <t.icon className="w-4 h-4" aria-hidden="true" /> {t.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground px-2">Sample data</span>
      </div>
      <div id="demo-panel" role="tabpanel" aria-labelledby={`demo-tab-${active}`} className="p-4 sm:p-6 min-h-[270px]">
        {active === 'leads' && <LeadsPanel />}
        {active === 'claims' && <ClaimsPanel />}
        {active === 'outreach' && <OutreachPanel />}
      </div>
    </div>
  );
}

function LeadsPanel() {
  return (
    <ul className="divide-y divide-border">
      {SAMPLE_LEADS.map((l) => (
        <li key={l.place} className="py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-medium text-foreground">{l.place}</div>
            <div className="text-sm text-muted-foreground">{l.type} · {l.note}</div>
          </div>
          <div className="font-semibold text-foreground tabular-nums">{l.amount}</div>
        </li>
      ))}
    </ul>
  );
}

function ClaimsPanel() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {SAMPLE_PHASES.map((p) => (
        <div key={p.title} className="rounded-xl bg-muted/50 p-3 min-h-[180px]">
          <div className="text-sm font-medium text-foreground mb-2">
            {p.title} <span className="text-muted-foreground font-normal">{p.cards.length}</span>
          </div>
          <div className="space-y-2">
            {p.cards.map((c) => (
              <div key={c} className="rounded-lg border border-border bg-card p-2.5 text-sm text-foreground">{c}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function OutreachPanel() {
  return (
    <div className="grid sm:grid-cols-2 gap-6">
      <div>
        <div className="font-medium text-foreground mb-3">Next steps for this claim</div>
        <ul className="space-y-2.5">
          {SAMPLE_TASKS.map((t) => {
            const Icon = t.done ? CheckCircle2 : Circle;
            return (
              <li key={t.label} className="flex items-start gap-2 text-sm">
                <Icon className={cn('w-4 h-4 mt-0.5 shrink-0', t.done ? 'text-success' : 'text-muted-foreground')} aria-hidden="true" />
                <span className={t.done ? 'text-muted-foreground' : 'text-foreground'}>
                  {t.label}{t.done && <span className="sr-only"> (done)</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rounded-xl border border-border p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
          <CalendarDays className="w-4 h-4 text-primary" aria-hidden="true" /> Contact history
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Letters, calls, and emails are logged on the claim, so anyone on your team can see who was contacted, when,
          and what was said.
        </p>
      </div>
    </div>
  );
}
