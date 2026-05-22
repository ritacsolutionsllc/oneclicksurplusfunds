import React from 'react';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { Lightbulb, GraduationCap, ArrowRight, CheckCircle2, Circle } from 'lucide-react';

/**
 * The "school" panel on the OSINT page. Anchors the tool inside the platform's
 * education layer — mini checklist + why this matters + lesson links.
 */
export default function OsintWhyAndChecklist({ hasResults, hasAttached }) {
  const steps = [
    { label: 'Run a person search', done: hasResults },
    { label: 'Pick the highest-confidence match', done: hasResults },
    { label: 'Attach phones, emails, addresses', done: hasAttached },
    { label: 'Move the claim to Outreach', done: false },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="p-4">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Lightbulb className="w-3.5 h-3.5" /> Why this matters
        </div>
        <p className="text-sm text-foreground/80 mt-2 leading-relaxed">
          Bad contact data is the #1 reason surplus claims stall. Verifying the owner before you reach out
          improves response rates, prevents wasted mailings, and protects you from contacting the wrong person.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <LessonChip slug="osint-basics" label="OSINT basics" />
          <LessonChip slug="people-search-workflow" label="People search workflow" />
          <LessonChip slug="research-completeness-scoring" label="Completeness scoring" />
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <CheckCircle2 className="w-3.5 h-3.5" /> Mini checklist
        </div>
        <ul className="mt-2 space-y-1.5">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              {s.done
                ? <CheckCircle2 className="w-4 h-4 text-success" />
                : <Circle className="w-4 h-4 text-muted-foreground/60" />}
              <span className={s.done ? 'text-foreground' : 'text-muted-foreground'}>{s.label}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function LessonChip({ slug, label }) {
  return (
    <Link
      to={`/learn/${slug}`}
      className="inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border border-border bg-muted/30 hover:bg-muted hover:border-primary/30 transition-colors text-foreground"
    >
      <GraduationCap className="w-3 h-3 text-primary" />
      {label}
      <ArrowRight className="w-3 h-3 opacity-50" />
    </Link>
  );
}