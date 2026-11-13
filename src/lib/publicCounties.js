// Helpers for public (SEO) county pages.

const SUFFIX_RE = /\b(county|parish|borough|city|municipality|census area)$/i;

/** True if a County row may appear on public pages. */
export function isPublicCounty(c) {
  if (!c || !c.slug) return false;
  if (c.is_template || c.is_demo) return false;
  if (String(c.slug).startsWith('tpl-')) return false;
  return true;
}

/** Remove template/demo rows and de-duplicate by slug (keeps the most recently updated). */
export function publicCounties(list = []) {
  const bySlug = new Map();
  for (const c of list) {
    if (!isPublicCounty(c)) continue;
    const prev = bySlug.get(c.slug);
    if (!prev || String(c.updated_date || '') > String(prev.updated_date || '')) bySlug.set(c.slug, c);
  }
  return [...bySlug.values()].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

/** "Orange" -> "Orange County"; "Orange County" stays as is; "Orleans Parish" stays as is. */
export function countyLabel(name) {
  const n = String(name || '').trim();
  if (!n) return 'County';
  return SUFFIX_RE.test(n) ? n : `${n} County`;
}
