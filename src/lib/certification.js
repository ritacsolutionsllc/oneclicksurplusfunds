// Defines the Certified Surplus Recovery Operator track —
// a curated subset of published lessons grouped into module milestones.

export const CERTIFICATION_MODULES = [
  {
    key: 'foundations',
    title: '1 · Foundations',
    description: 'The surplus funds opportunity, legal framework, and core terminology.',
    track_keys: ['Foundations', 'Basics'],
  },
  {
    key: 'legal',
    title: '2 · Legal & Compliance',
    description: 'Statutes, fee caps, and how to stay on the right side of the law.',
    track_keys: ['Legal & Compliance', 'Legal'],
  },
  {
    key: 'county',
    title: '3 · County Research',
    description: 'Reading playbooks, navigating county offices, and statute citations.',
    track_keys: ['County Research', 'County Playbooks'],
  },
  {
    key: 'process',
    title: '4 · Process & Workflow',
    description: 'Running a claim from intake to paid — the full lifecycle.',
    track_keys: ['Process & Workflow'],
  },
  {
    key: 'outreach',
    title: '5 · Lead & Outreach',
    description: 'Finding claimants, writing letters that convert, and ethical follow-up.',
    track_keys: ['Lead & Outreach'],
  },
  {
    key: 'osint',
    title: '6 · OSINT & Automation',
    description: 'Skip-tracing, OSINT workflows, and using the platform to scale.',
    track_keys: ['OSINT & Automation', 'OSINT', 'Advanced'],
  },
];

export function bucketLessonsByModule(lessons) {
  return CERTIFICATION_MODULES.map((m) => ({
    ...m,
    lessons: lessons.filter((l) => m.track_keys.includes(l.category) && !l.is_stub),
  }));
}

export function computeCertificationProgress(lessons, progressMap) {
  const modules = bucketLessonsByModule(lessons);
  const moduleStatus = modules.map((mod) => {
    const total = mod.lessons.length;
    const completed = mod.lessons.filter((l) => progressMap.get(l.slug)?.status === 'completed').length;
    return { ...mod, total, completed, complete: total > 0 && completed === total };
  });
  const totalLessons = moduleStatus.reduce((sum, m) => sum + m.total, 0);
  const totalCompleted = moduleStatus.reduce((sum, m) => sum + m.completed, 0);
  const pct = totalLessons === 0 ? 0 : Math.round((totalCompleted / totalLessons) * 100);
  const certified = totalLessons > 0 && totalCompleted === totalLessons;
  return { modules: moduleStatus, totalLessons, totalCompleted, pct, certified };
}