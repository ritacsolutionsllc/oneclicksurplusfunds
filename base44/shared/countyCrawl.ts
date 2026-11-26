/**
 * Shared primitives for county public-records crawling.
 *
 * Used by bootstrapCountySources (source discovery) and crawlCountyWebsites (website crawl)
 * so the two never drift on robots handling, host classification or list detection.
 */

export const USER_AGENT = 'SurplusBot/1.3 (county public-records collection)';

export const SURPLUS_TERMS =
  /surplus\s+funds?|excess\s+(proceeds|funds|monies)|overbid|overage|unclaimed\s+(funds|proceeds|money)|tax\s+deed\s+surplus/i;

/** robots.txt rules, cached once per host per invocation. */
const robotsCache = new Map<string, Promise<string[]>>();

export function isGovHost(host: string) {
  return /\.(gov|us)$/i.test(host || '');
}

export function hostOf(url: string) {
  try { return new URL(url).host; } catch { return ''; }
}

export function sameSite(a: string, b: string) {
  const ha = hostOf(a).replace(/^www\./i, '');
  const hb = hostOf(b).replace(/^www\./i, '');
  if (!ha || !hb) return false;
  if (ha === hb) return true;
  return ha.endsWith('.' + hb) || hb.endsWith('.' + ha);
}

export function normalizeUrl(raw: string) {
  let v = String(raw || '').trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
  try {
    const u = new URL(v);
    if (!/^https?:$/.test(u.protocol)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * True when our user agent may fetch this URL.
 * An unreachable robots.txt blocks the site rather than risk hammering it.
 */
export async function robotsAllows(url: string): Promise<boolean> {
  let u: URL;
  try { u = new URL(url); } catch { return false; }

  if (!robotsCache.has(u.host)) {
    robotsCache.set(u.host, (async () => {
      try {
        const res = await fetch(`${u.protocol}//${u.host}/robots.txt`, {
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(8000),
        });
        if (res.status >= 500) return ['/'];
        if (!res.ok) return [];
        const rules: string[] = [];
        let applies = false;
        let prevWasAgent = false;
        for (const line of (await res.text()).split(/\r?\n/)) {
          const [k, ...rest] = line.split('#')[0].split(':');
          const key = (k || '').trim().toLowerCase();
          const val = rest.join(':').trim();
          if (!key) continue;
          if (key === 'user-agent') {
            const match = val === '*' || val.toLowerCase().includes('surplusbot');
            applies = prevWasAgent ? applies || match : match;
            prevWasAgent = true;
            continue;
          }
          prevWasAgent = false;
          if (applies && key === 'disallow' && val) rules.push(val);
        }
        return rules;
      } catch {
        return ['/'];
      }
    })());
  }

  const rules = await robotsCache.get(u.host)!;
  const path = u.pathname + u.search;
  return !rules.some((p) => p !== '/' && path.startsWith(p));
}

export function stripHtml(html: string) {
  return String(html || '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Count of dollar amounts on a page — the signal that a list page carries real records. */
export function countDollarAmounts(text: string) {
  return (String(text || '').match(/\$\s?\d[\d,]*(?:\.\d{2})?/g) || []).length;
}

/** Run `fn` over `items` with at most `limit` in flight. Never throws per item. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  const executing = new Set<Promise<void>>();
  for (const item of items) {
    const p: Promise<void> = Promise.resolve()
      .then(() => fn(item))
      .then((r) => { out.push(r); })
      .catch((e) => { out.push({ error: String((e as Error)?.message || e) } as unknown as R); })
      .finally(() => { executing.delete(p); });
    executing.add(p);
    if (executing.size >= limit) await Promise.race(executing);
  }
  await Promise.all(executing);
  return out;
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}