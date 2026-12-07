// Allowlist sanitizer for stored claim document HTML.
//
// Generated documents are stored as HTML on ClaimDocument.generated_content and
// rendered in the claimant portal (and downloaded as .html). Values are escaped
// when a document is generated, but documents saved before that fix — or any
// record written another way — may still contain hostile markup. Everything
// rendered from storage therefore passes through here first.

const ALLOWED_TAGS = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'DIV', 'SPAN', 'STRONG', 'B', 'I', 'U',
  'EM', 'BR', 'HR', 'OL', 'UL', 'LI', 'DL', 'DT', 'DD', 'TABLE', 'THEAD', 'TBODY',
  'TFOOT', 'TR', 'TD', 'TH', 'CAPTION', 'BLOCKQUOTE', 'PRE', 'CODE', 'SMALL',
  'SUP', 'SUB', 'ADDRESS', 'CENTER', 'FONT',
]);

// Elements removed together with their contents — these can execute or load
// anything on their own.
const DROP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'APPLET',
  'SVG', 'MATH', 'IMG', 'PICTURE', 'VIDEO', 'AUDIO', 'SOURCE', 'TRACK', 'CANVAS',
  'LINK', 'META', 'BASE', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT',
  'OPTION', 'TEMPLATE', 'NOSCRIPT', 'DIALOG', 'MARQUEE', 'PORTAL',
]);

const ALLOWED_ATTRS = new Set(['class', 'style', 'colspan', 'rowspan', 'align', 'width']);

// CSS that can load remote resources or run script.
const UNSAFE_STYLE = /url\s*\(|expression\s*\(|javascript:|vbscript:|@import|behavior\s*:|-moz-binding/i;

function escapeAll(html) {
  return String(html)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeElement(el) {
  Array.from(el.children).forEach(sanitizeElement);

  const tag = el.tagName.toUpperCase();

  if (DROP_TAGS.has(tag)) {
    el.remove();
    return;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    // Unknown but harmless wrapper: keep its (already sanitized) contents.
    el.replaceWith(...Array.from(el.childNodes));
    return;
  }

  Array.from(el.attributes).forEach((attr) => {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) {
      el.removeAttribute(attr.name);
      return;
    }
    if (name === 'style' && UNSAFE_STYLE.test(attr.value)) {
      el.removeAttribute(attr.name);
    }
  });
}

export function sanitizeHtml(html) {
  if (!html) return '';
  if (typeof window === 'undefined' || typeof window.DOMParser === 'undefined') {
    // No DOM available: fall back to plain text rather than emitting markup.
    return escapeAll(html);
  }
  const parsed = new window.DOMParser().parseFromString(String(html), 'text/html');
  Array.from(parsed.body.children).forEach(sanitizeElement);
  return parsed.body.innerHTML;
}