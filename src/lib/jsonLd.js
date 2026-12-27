// Serialize a value for embedding inside <script type="application/ld+json">.
//
// JSON.stringify does not escape "<" or "/", so a value containing "</script>"
// would close the script element and turn the rest into live HTML. Escaping the
// three HTML-significant characters as JSON \u sequences keeps the payload valid
// JSON (search engines still parse it) while making a tag break-out impossible.
export function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

// Route params reach SEO copy, so only accept the slug shape the app generates.
export const SAFE_SLUG_RE = /^[a-z0-9-]{2,80}$/;

export function safeSlug(value) {
  const s = String(value || '').trim().toLowerCase();
  return SAFE_SLUG_RE.test(s) ? s : '';
}