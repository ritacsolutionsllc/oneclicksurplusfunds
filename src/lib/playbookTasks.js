// Generates a default task list for a claim based on its county playbook.
// Returns an array of task objects ready for base44.entities.Task.bulkCreate().
// Keeps it simple: a fixed phase template, with due_dates derived from the
// claim deadline (working backwards) when one is available.

import { addDays, format, parseISO } from 'date-fns';

// Phase template: (label, type, days_before_deadline). Order matters.
const TEMPLATE = [
  { title: 'Verify property record & sale details', type: 'research', offset: -45 },
  { title: 'Skip-trace owner / heirs (OSINT)', type: 'research', offset: -40 },
  { title: 'First outreach attempt (call + letter)', type: 'contact', offset: -35 },
  { title: 'Send fee agreement for signature', type: 'document', offset: -25 },
  { title: 'Collect signed agreement & ID', type: 'document', offset: -20 },
  { title: 'Prepare claim packet for county', type: 'document', offset: -14 },
  { title: 'File claim with county office', type: 'filing', offset: -7 },
  { title: 'Confirm receipt & set follow-up cadence', type: 'followup', offset: -3 },
];

function safeParseDate(value) {
  if (!value) return null;
  try {
    const d = typeof value === 'string' ? parseISO(value) : new Date(value);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

/**
 * Build tasks for a newly-created claim.
 * @param {object} claim - the created claim record (must have id; deadline_date optional).
 * @param {object|null} county - the matching County record (optional, may inform notes).
 * @returns {Array<object>} tasks ready for bulkCreate
 */
export function buildClaimTasks(claim, county = null) {
  if (!claim?.id) return [];
  const deadline = safeParseDate(claim.deadline_date);
  const courtNote = county?.requires_court ? ' (court motion required)' : '';

  return TEMPLATE.map((step, idx) => {
    const dueDate = deadline ? addDays(deadline, step.offset) : null;
    const due_date = dueDate ? format(dueDate, 'yyyy-MM-dd') : undefined;
    const isFiling = step.type === 'filing';
    return {
      claim_id: claim.id,
      title: isFiling ? `${step.title}${courtNote}` : step.title,
      type: step.type,
      priority: idx < 2 ? 'high' : idx < 6 ? 'medium' : 'low',
      ...(due_date ? { due_date } : {}),
      description: county?.name
        ? `Auto-generated from ${county.name}, ${county.state} playbook.`
        : 'Auto-generated from claim wizard.',
    };
  });
}

export const TASK_TEMPLATE_PREVIEW = TEMPLATE.map((t) => t.title);