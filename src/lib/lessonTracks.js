// Track definitions for the Learn catalog.
// Maps both the new CSV-defined categories and the legacy ones onto a unified
// set of tracks so the page renders cleanly without breaking existing content.

import { BookOpen, Scale, MapPin, ListChecks, Megaphone, Search, Building2 } from 'lucide-react';

export const TRACKS = [
  {
    key: 'foundations',
    label: 'Foundations',
    icon: BookOpen,
    blurb: 'Start here. The vocabulary, the lifecycle, and why this business exists.',
    categories: ['Foundations', 'Basics'],
  },
  {
    key: 'legal',
    label: 'Legal & Compliance',
    icon: Scale,
    blurb: 'Deadlines, fee caps, ethics, and when to bring in an attorney.',
    categories: ['Legal & Compliance', 'Legal'],
  },
  {
    key: 'county',
    label: 'County Research',
    icon: MapPin,
    blurb: 'Find lists, verify sources, and pick counties you can actually win in.',
    categories: ['County Research', 'County Playbooks', 'Advanced'],
  },
  {
    key: 'process',
    label: 'Process & Workflow',
    icon: ListChecks,
    blurb: 'Repeatable systems — from first 3 counties to a 7-day claim sprint.',
    categories: ['Process & Workflow'],
  },
  {
    key: 'leads',
    label: 'Lead & Outreach',
    icon: Megaphone,
    blurb: 'Scoring, scripts, objection handling, and the system that scales.',
    categories: ['Lead & Outreach'],
  },
  {
    key: 'osint',
    label: 'OSINT & Automation',
    icon: Search,
    blurb: 'People, phone, email, and address research — done quickly and cheaply.',
    categories: ['OSINT & Automation', 'OSINT'],
  },
  {
    key: 'business',
    label: 'Business',
    icon: Building2,
    blurb: 'Turn surplus work into a system: pricing, ops, and growth.',
    categories: ['Business'],
  },
];

// Returns the track a lesson belongs to (falls back to Foundations).
export function trackForLesson(lesson) {
  const cat = lesson?.category;
  return TRACKS.find((t) => t.categories.includes(cat)) || TRACKS[0];
}

// Groups lessons by track, preserving each lesson's `order`.
export function groupByTrack(lessons = []) {
  const grouped = TRACKS.map((t) => ({ ...t, lessons: [] }));
  for (const l of lessons) {
    const t = trackForLesson(l);
    const target = grouped.find((g) => g.key === t.key);
    if (target) target.lessons.push(l);
  }
  for (const g of grouped) {
    g.lessons.sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  return grouped;
}