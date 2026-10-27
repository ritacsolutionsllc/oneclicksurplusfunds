// Display metadata for the county knowledge base (labels, colors, explanations).
export const DIFFICULTY = {
  easy: { label: 'Easy', className: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30', blurb: 'Administrative claim by mail or email to the county office. No court.' },
  moderate: { label: 'Moderate', className: 'bg-amber-500/10 text-amber-700 border-amber-500/30', blurb: 'Administrative, but heavy documentation, strict deadlines, or the list must be requested.' },
  hard: { label: 'Hard', className: 'bg-rose-500/10 text-rose-700 border-rose-500/30', blurb: 'Requires a court petition or motion, service on parties, and a hearing.' },
};

export const AGENT_ACCESS = {
  open: { label: 'Agents accepted', note: 'Authorized representatives/assignees are accepted with the required paperwork.' },
  attorney_only: { label: 'Attorney only', note: 'Third parties may file only if they are licensed attorneys.' },
  no_third_parties: { label: 'Owner files directly', note: 'The office does not work with third-party recovery firms or POAs.' },
  restricted_by_statute: { label: 'Restricted by statute', note: 'State law limits fees, assignments, or transfers.' },
  not_stated: { label: 'Not stated', note: 'The office does not publish a rule on third parties — confirm before filing.' },
};

export const CLAIM_ROUTE = {
  administrative: 'Administrative claim',
  court_petition: 'Court petition',
  court_motion: 'Court motion',
  notice_then_court_motion: 'Notice + court motion',
};

export const LIST_FORMAT = {
  pdf: 'Published list (PDF)', xlsx: 'Published list (Excel)', html: 'Published list (web page)',
  online_search: 'Online case search', request_only: 'By records request', none_found: 'No public list found',
};
