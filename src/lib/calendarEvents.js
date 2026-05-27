// Build a sorted list of upcoming county events (claim deadlines, sale dates)
// from County records + the user's active Claim deadlines.

import { addDays, parseISO, isValid, differenceInDays } from 'date-fns';

function safeParse(d) {
  if (!d) return null;
  try {
    const parsed = typeof d === 'string' ? parseISO(d) : new Date(d);
    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function buildCalendarEvents({ counties = [], claims = [] }) {
  const events = [];
  const now = new Date();

  // Claim-specific deadlines (most actionable)
  for (const c of claims) {
    const d = safeParse(c.deadline_date);
    if (!d) continue;
    if (d < now) continue;
    events.push({
      id: `claim-${c.id}`,
      type: 'claim_deadline',
      date: d,
      title: `${c.owner_name || 'Claim'} — filing deadline`,
      county: c.county_name,
      state: c.state,
      amount: c.amount,
      claim_id: c.id,
    });
  }

  // County-level deadline estimates (deadline_days from claim sale)
  // We only have static info, so we surface counties whose `claim_deadline`
  // text field looks like a date or counties marked with priority tier.
  for (const co of counties) {
    const d = safeParse(co.claim_deadline);
    if (d && d >= now) {
      events.push({
        id: `county-${co.slug}`,
        type: 'county_deadline',
        date: d,
        title: `${co.name} — next claim window closes`,
        county: co.name,
        state: co.state,
        slug: co.slug,
        deadline_days: co.deadline_days,
      });
    }
  }

  events.sort((a, b) => a.date - b.date);
  return events.map((e) => ({ ...e, days_out: differenceInDays(e.date, now) }));
}

export function groupByMonth(events) {
  const groups = {};
  for (const e of events) {
    const key = `${e.date.getFullYear()}-${String(e.date.getMonth() + 1).padStart(2, '0')}`;
    (groups[key] ||= { key, label: e.date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), events: [] }).events.push(e);
  }
  return Object.values(groups);
}