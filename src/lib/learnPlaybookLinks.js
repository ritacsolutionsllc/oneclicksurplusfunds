// Central mapping between in-app stages/tools and lesson slugs.
// Keeps recommendation logic in one place so pages stay thin.

import { currentStage, stageGuide } from '@/lib/claimStageLabels';

// Default lesson recommendations per working guide (see stageGuide).
// First slug wins as the "next recommended" call-out.
export const STAGE_TO_LESSON_SLUGS = {
  intake: ['claim-lifecycle', 'choosing-your-first-3-counties'],
  researching: ['research-checklist', 'osint-basics', 'people-search-workflow', 'verifying-the-right-owner'],
  outreach: ['outreach-scripts', 'lead-scoring'],
  packet_prep: ['how-to-verify-a-claimant', 'phone-and-email-verification'],
  submitted: ['pipeline-7-day-sprint', 'claim-stages-workflow'],
  awaiting_response: ['pipeline-7-day-sprint', 'claim-stages-workflow'],
  approved: ['from-side-hustle-to-system'],
  paid: ['from-side-hustle-to-system'],
  closed_lost: ['claim-lifecycle'],
};

// Default lesson recommendations per in-app tool / page.
export const TOOL_TO_LESSON_SLUGS = {
  leads: ['how-to-read-a-surplus-list', 'lead-scoring'],
  osint: ['osint-basics', 'people-search-workflow', 'research-completeness-scoring'],
  workspace: ['claim-lifecycle', 'pipeline-7-day-sprint', 'claim-stages-workflow'],
  claim: ['claim-lifecycle', 'how-to-verify-a-claimant', 'verifying-the-right-owner'],
  playbooks: ['choosing-your-first-3-counties', 'how-to-read-a-surplus-list', 'how-to-find-county-surplus-pages'],
  research: ['osint-basics', 'research-checklist'],
};

// Labels for the Use This In The App CTAs.
export const TOOL_CTA = {
  leads: { label: 'Open Lead Finder', to: '/leads' },
  osint: { label: 'Open OSINT Lab', to: '/osint' },
  workspace: { label: 'Open Workspace', to: '/workspace' },
  claim: { label: 'Create a claim', to: '/workspace?new=1' },
  playbooks: { label: 'Browse Playbooks', to: '/playbooks' },
  research: { label: 'Open Research Lab', to: '/research' },
};

// Pick the first lesson from a list of slugs that actually exists & is visible.
export function pickFirstAvailableLesson(slugs = [], lessons = []) {
  const bySlug = new Map(lessons.map((l) => [l.slug, l]));
  for (const slug of slugs) {
    const lesson = bySlug.get(slug);
    if (lesson && (!lesson.status || lesson.status === 'published')) return lesson;
  }
  return null;
}

// Pull lessons for a claim: priority is related_claim_stage match, then tool match.
export function recommendedLessonsForClaim(claim, lessons = []) {
  const stage = currentStage(claim);
  const guide = stageGuide(stage);
  const slugs = STAGE_TO_LESSON_SLUGS[guide] || [];
  const matched = slugs
    .map((s) => lessons.find((l) => l.slug === s))
    .filter(Boolean);

  // Add any lesson explicitly tagged to this stage.
  const tagged = lessons.filter((l) => [stage, guide].includes(l.related_claim_stage) && !matched.includes(l));
  return [...matched, ...tagged].slice(0, 4);
}

// Pick the playbook (county) most relevant for a claim — match by county slug.
export function recommendedPlaybookForClaim(claim, counties = []) {
  if (!claim) return null;
  // Prefer exact name match (claim.county_name is human-entered)
  const norm = (s) => (s || '').toString().trim().toLowerCase();
  return (
    counties.find((c) => norm(c.name) === norm(claim.county_name) && norm(c.state) === norm(claim.state)) ||
    counties.find((c) => norm(c.name) === norm(claim.county_name)) ||
    null
  );
}