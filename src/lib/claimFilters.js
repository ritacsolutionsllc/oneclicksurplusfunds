// Pure helpers to filter & sort claims client-side.
// No business logic changes — UI sugar only.

export const DEFAULT_FILTERS = {
  query: '',
  status: 'all',
  priority: 'all',
  state: 'all',
  difficulty: 'all',
  sort: 'created_desc',
};

export function applyClaimFilters(claims, filters) {
  const q = (filters.query || '').trim().toLowerCase();
  let out = claims.filter((c) => {
    if (filters.status !== 'all' && c.status !== filters.status) return false;
    if (filters.priority !== 'all' && c.priority !== filters.priority) return false;
    if (filters.state !== 'all' && (c.state || '').toUpperCase() !== filters.state) return false;
    if (filters.difficulty !== 'all') {
      const r = c._county_easy_rating;
      if (filters.difficulty === 'easy' && !(r >= 4)) return false;
      if (filters.difficulty === 'medium' && !(r === 2 || r === 3)) return false;
      if (filters.difficulty === 'hard' && !(r === 1)) return false;
    }
    if (q) {
      const hay = [c.owner_name, c.county_name, c.parcel_id, c.state, c.property_addr]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const cmpDate = (a, b, key, dir) => {
    const av = a[key] ? new Date(a[key]).getTime() : null;
    const bv = b[key] ? new Date(b[key]).getTime() : null;
    if (av === null && bv === null) return 0;
    if (av === null) return 1; // nulls last
    if (bv === null) return -1;
    return dir === 'asc' ? av - bv : bv - av;
  };
  const cmpNum = (a, b, key, dir) => {
    const av = a[key] ?? null;
    const bv = b[key] ?? null;
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    return dir === 'asc' ? av - bv : bv - av;
  };

  switch (filters.sort) {
    case 'created_asc': out = [...out].sort((a, b) => cmpDate(a, b, 'created_date', 'asc')); break;
    case 'deadline_asc': out = [...out].sort((a, b) => cmpDate(a, b, 'deadline_date', 'asc')); break;
    case 'deadline_desc': out = [...out].sort((a, b) => cmpDate(a, b, 'deadline_date', 'desc')); break;
    case 'amount_desc': out = [...out].sort((a, b) => cmpNum(a, b, 'amount', 'desc')); break;
    case 'amount_asc': out = [...out].sort((a, b) => cmpNum(a, b, 'amount', 'asc')); break;
    case 'created_desc':
    default:
      out = [...out].sort((a, b) => cmpDate(a, b, 'created_date', 'desc'));
  }
  return out;
}

export function uniqueStates(claims) {
  return Array.from(new Set(claims.map((c) => (c.state || '').toUpperCase()).filter(Boolean))).sort();
}