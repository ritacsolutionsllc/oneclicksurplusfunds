import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  USER_AGENT, SURPLUS_TERMS, isGovHost, hostOf, sameSite, normalizeUrl, robotsAllows,
  stripHtml, countDollarAmounts, mapLimit, sleep,
} from '../../shared/countyCrawl.ts';
import { listAllRecords } from '../../shared/entityPaging.ts';

/**
 * Admin-only: crawls each county's official website and writes what it finds into the app.
 *
 * This is the app-native replacement for the standalone county_scraper.py / link_checker.py
 * crawl. It closes the gap left by bootstrapCountySources, which only ever used list_url or
 * AI discovery and therefore skipped every county that has a county_website but no list_url.
 *
 * Two writes per county:
 *   County               claim_form_url, claim_form_name, instructions_url, mailing_address,
 *                        notarization_required, supporting_docs, form_verified,
 *                        form_last_verified_at, form_notes
 *   CountySourceMonitor  the surplus list page or PDF, authority=official when it sits on a
 *                        government/county host, so fetchFreshSurplusLeads picks it up on the
 *                        next scheduled run.
 *
 * Nothing is written on trust:
 *   - robots.txt is honoured per host (cached once per invocation)
 *   - a form link is only marked verified when the response body actually starts with %PDF
 *   - a monitor is only created when the page really reads like a surplus/excess-proceeds
 *     list (surplus wording plus dollar amounts or record columns) or is a document
 *   - fields that were not found are never overwritten
 */

const FETCH_TIMEOUT_MS = 12000;
const MAX_BODY_BYTES = 1_500_000;
const CONCURRENCY = 3;
const MAX_LIMIT = 8;
const DEFAULT_LIMIT = 4;
const TIME_BUDGET_MS = 100_000;
const POLITE_DELAY_MS = 400;

const LIST_PATH_TERMS = /surplus|excess|unclaimed|overbid|overage/i;
const FORM_TERMS = /claim\s*form|excess\s*proceeds|surplus\s*funds?|application\s+for|petition|affidavit|claim\s*for/i;
const NOISE_PATH = /(login|sign-?in|news|press|calendar|agenda|minutes|budget|careers|jobs|contact|privacy|terms|sitemap|search|translate|facebook|twitter|x\.com|linkedin|youtube|instagram|rss)/i;
const SOCIAL_HOST = /(facebook|twitter|x\.com|linkedin|youtube|instagram|tiktok|google)\.[a-z.]+$/i;

const DOC_PATTERNS: Array<[RegExp, string]> = [
  [/\bphoto\s*(id|identification)\b|driver'?s?\s*licen[cs]e|government[- ]issued\s+(photo\s+)?id/i, 'Government-issued photo ID'],
  [/\bdeath\s+certificate\b/i, 'Death certificate'],
  [/\b(letters?\s+(testamentary|of\s+administration)|probate\s+(documents?|papers?|order))/i, 'Probate / letters testamentary'],
  [/\b(recorded\s+deed|copy\s+of\s+(the\s+)?deed|proof\s+of\s+ownership|deed\s+to\s+the\s+property)\b/i, 'Proof of ownership (recorded deed)'],
  [/\bw-?9\b/i, 'W-9'],
  [/\bpower\s+of\s+attorney\b|\bpoa\b/i, 'Power of attorney'],
  [/\bassignment\s+(of\s+(rights|interest)|agreement|form)\b/i, 'Assignment of rights'],
  [/\b(lienholder|lien\s+release|mortgagee)\b/i, 'Lienholder documentation'],
  [/\b(proof\s+of\s+(address|mailing)|utility\s+bill)\b/i, 'Proof of address'],
  [/\b(signed|completed)\s+(claim|application)\s+form\b/i, 'Signed claim form'],
];

const US_STATES = 'AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY';
const ADDRESS_RE = new RegExp(
  '\\b\\d{1,6}\\s+(?:[A-Z0-9][\\w.\'-]*\\s+){1,6}' +
    '(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Boulevard|Blvd|Lane|Ln|Way|Place|Pl|Court|Ct|Highway|Hwy|Parkway|Pkwy)\\b\\.?' +
    '(?:,?\\s*(?:Suite|Ste|Room|Rm|Unit|#)\\s*[\\w-]+)?,?\\s*' +
    '[A-Za-z][A-Za-z .\'-]{1,30},?\\s*' +
    `(?:${US_STATES})\\s+\\d{5}(?:-\\d{4})?`,
  'i'
);

interface Fetched {
  ok: boolean;
  status: number;
  finalUrl: string;
  contentType: string;
  text: string;
  isPdf: boolean;
  pdfVerified: boolean;
  error?: string;
}

async function fetchPage(url: string): Promise<Fetched> {
  const empty: Fetched = {
    ok: false, status: 0, finalUrl: url, contentType: '', text: '', isPdf: false, pdfVerified: false,
  };

  if (!(await robotsAllows(url))) return { ...empty, error: 'robots_disallowed' };

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: '*/*' },
      redirect: 'follow',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const buf = new Uint8Array(await res.arrayBuffer()).slice(0, MAX_BODY_BYTES);

    // A real PDF is only a PDF if the bytes say so — a 200 HTML soft-404 is not.
    const head = new TextDecoder('utf-8', { fatal: false }).decode(buf.slice(0, 1024));
    const pdfVerified = head.trimStart().startsWith('%PDF');
    const isPdf = pdfVerified || contentType.includes('pdf') || /\.pdf($|\?)/i.test(url);

    if (!res.ok) {
      return { ...empty, status: res.status, finalUrl: res.url || url, contentType, isPdf, pdfVerified, error: `http_${res.status}` };
    }

    // Binary documents are recorded by URL; their bytes are not decoded as text.
    const text = isPdf ? '' : new TextDecoder('utf-8', { fatal: false }).decode(buf);

    return { ok: true, status: res.status, finalUrl: res.url || url, contentType, text, isPdf, pdfVerified };
  } catch (err) {
    return { ...empty, error: String((err as Error)?.message || err) };
  }
}

interface LinkCandidate {
  url: string;
  text: string;
  score: number;
}

function extractLinks(html: string, baseUrl: string): LinkCandidate[] {
  const out: LinkCandidate[] = [];
  const seen = new Set<string>();
  const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi;
  let m: RegExpExecArray | null;

  while ((m = re.exec(html)) !== null) {
    const href = m[1];
    if (!href || /^(mailto:|tel:|javascript:|#)/i.test(href)) continue;

    let abs: string;
    try { abs = new URL(href, baseUrl).toString(); } catch { continue; }
    if (!/^https?:\/\//i.test(abs)) continue;

    const clean = abs.split('#')[0];
    if (seen.has(clean)) continue;
    seen.add(clean);

    const text = stripHtml(m[2]).slice(0, 200);
    let score = 0;
    if (SURPLUS_TERMS.test(text)) score += 40;
    if (LIST_PATH_TERMS.test(decodeURIComponent(clean))) score += 25;
    if (/\.pdf($|\?)/i.test(clean)) score += 15;
    if (FORM_TERMS.test(text)) score += 10;
    if (!sameSite(clean, baseUrl)) score -= 25;
    if (SOCIAL_HOST.test(hostOf(clean))) score -= 60;
    if (NOISE_PATH.test(clean)) score -= 20;

    out.push({ url: clean, text, score });
  }

  return out.sort((a, b) => b.score - a.score);
}

function extractMailingAddress(text: string): string | null {
  const matches: Array<{ value: string; index: number }> = [];
  const re = new RegExp(ADDRESS_RE.source, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    // A leading year ("2026 148 Martine Avenue") is context, not part of the street line.
    const value = m[0]
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(?:19|20)\d{2}\s+(?=\d{1,6}\s)/, '');
    matches.push({ value, index: m.index });
    if (matches.length > 40) break;
  }
  if (!matches.length) return null;

  const anchors: number[] = [];
  const kwRe = /surplus|excess\s+proceeds|unclaimed|claim/gi;
  let k: RegExpExecArray | null;
  while ((k = kwRe.exec(text)) !== null) {
    anchors.push(k.index);
    if (anchors.length > 60) break;
  }

  if (!anchors.length) return matches[0].value;

  let best = matches[0];
  let bestDist = Infinity;
  for (const cand of matches) {
    for (const a of anchors) {
      const d = Math.abs(cand.index - a);
      if (d < bestDist) { bestDist = d; best = cand; }
    }
  }
  // Only trust an address that actually sits near surplus/claim wording.
  return bestDist <= 1200 ? best.value : null;
}

function detectNotarization(text: string): boolean | null {
  const t = text.toLowerCase();
  if (
    /notari[sz]ation\s+(is\s+)?not\s+(required|necessary)/.test(t) ||
    /no\s+notari[sz]ation/.test(t) ||
    /(does\s+not|don't|do\s+not)\s+need\s+to\s+be\s+notari[sz]ed/.test(t) ||
    /not\s+required\s+to\s+be\s+notari[sz]ed/.test(t)
  ) {
    return false;
  }
  if (
    /must\s+be\s+notari[sz]ed/.test(t) ||
    /notari[sz](ed|ation)\s+(is\s+)?(required|necessary)/.test(t) ||
    /require[sd]?\s+notari[sz]ation/.test(t) ||
    /notari[sz]e\s+(the|your|all|each)/.test(t)
  ) {
    return true;
  }
  return null;
}

function detectSupportingDocs(text: string): string[] {
  const found: string[] = [];
  for (const [re, label] of DOC_PATTERNS) {
    if (re.test(text) && !found.includes(label)) found.push(label);
  }
  return found;
}

function looksLikeListPage(text: string) {
  if (!SURPLUS_TERMS.test(text)) return false;
  if (countDollarAmounts(text) >= 3) return true;
  return /\b(parcel|case\s*(no|number)|sale\s*date|tax\s*sale|owner\s*name|certificate\s*(no|number))\b/i.test(text);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

interface CountyUpdate {
  claim_form_url?: string;
  claim_form_name?: string;
  instructions_url?: string;
  mailing_address?: string;
  notarization_required?: boolean;
  supporting_docs?: string;
  form_verified?: boolean;
  form_last_verified_at?: string;
  form_notes?: string;
}

export default async function (req: Request): Promise<Response> {
  const started = Date.now();
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({} as any));
    const requestedSlugs: string[] = Array.isArray(body?.county_slugs)
      ? body.county_slugs.map((s: any) => String(s)).filter(Boolean).slice(0, MAX_LIMIT)
      : [];
    const limit = Math.min(Math.max(Number(body?.limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const dryRun = body?.dry_run === true;
    const stateFilter = body?.state ? String(body.state).toUpperCase() : null;

    const svc = base44.asServiceRole;
    // Both tables are read in full to build the rotation pool and the official-source
    // check, so page the cursor instead of stopping at a single read's 5,000-record cap.
    const [counties, monitors] = await Promise.all([
      listAllRecords(svc.entities.County, { sort: 'name' }),
      listAllRecords(svc.entities.CountySourceMonitor, { sort: '-created_date' }),
    ]);

    const monitorsBySlug = new Map<string, any[]>();
    for (const m of monitors) {
      const key = m.county_slug || '';
      if (!monitorsBySlug.has(key)) monitorsBySlug.set(key, []);
      monitorsBySlug.get(key)!.push(m);
    }

    const hasOfficial = (slug: string) =>
      (monitorsBySlug.get(slug) || []).some((m) => m.authority === 'official');

    let targets: any[];
    let rotationOffset = 0;
    if (requestedSlugs.length) {
      const wanted = new Set(requestedSlugs);
      targets = counties.filter((c) => wanted.has(c.slug));
    } else {
      const pool = counties
        .filter((c) => c.county_website)
        .filter((c) => !hasOfficial(c.slug))
        .filter((c) => (stateFilter ? c.state === stateFilter : true))
        .sort((a, b) => (b.population || 0) - (a.population || 0));

      // Rotate the starting point one window per day so an unattended daily run sweeps the
      // whole backlog. Without this the highest-population counties that never yield a list
      // would be re-crawled every morning and the rest of the queue would never be reached.
      if (pool.length > limit) {
        const day = body?.rotation_day != null
          ? Number(body.rotation_day) || 0
          : Math.floor(Date.now() / 86_400_000);
        rotationOffset = ((day * limit) % pool.length + pool.length) % pool.length;
      }
      targets = [...pool.slice(rotationOffset), ...pool.slice(0, rotationOffset)].slice(0, limit);
    }

    const processed: any[] = [];
    const deadline = started + TIME_BUDGET_MS;

    for (const county of targets) {
      if (Date.now() > deadline) {
        processed.push({
          slug: county.slug, name: county.name, state: county.state,
          status: 'deferred', reason: 'time_budget_exhausted',
        });
        continue;
      }

      const website = normalizeUrl(county.county_website);
      if (!website) {
        processed.push({ slug: county.slug, name: county.name, state: county.state, status: 'skipped', reason: 'invalid_website' });
        continue;
      }

      try {
        const home = await fetchPage(website);
        if (!home.ok) {
          processed.push({
            slug: county.slug, name: county.name, state: county.state,
            status: 'skipped', reason: home.error || 'unreachable', website,
          });
          continue;
        }

        const candidates = extractLinks(home.text, home.finalUrl)
          .filter((l) => l.score > 0)
          .slice(0, 5);

        const pageResults = await mapLimit(candidates, CONCURRENCY, async (cand) => {
          const page = await fetchPage(cand.url);
          if (!page.ok) return { cand, page, listPage: false, score: -1 };
          if (page.isPdf) {
            // A verified PDF is only a *list* if its name/anchor says so. A claim form or a
            // set of instructions is not a source the lead scraper can parse.
            const hay = `${cand.text} ${decodeURIComponent(cand.url)}`;
            // "List" alone is not enough — a senior-housing list is not a surplus list.
            const listish = /(surplus|excess|unclaimed|overbid|overage)/i.test(hay) &&
              !/(instruction|form|affidavit|application|petition|guide|faq|policy|certificate|notice|checklist)/i.test(hay);
            const isList = page.pdfVerified && listish;
            return { cand, page, listPage: isList, score: isList ? 60 : 10 };
          }
          const listPage = looksLikeListPage(page.text);
          const score = (listPage ? 60 : 0) + Math.min(countDollarAmounts(page.text), 20) + (SURPLUS_TERMS.test(page.text) ? 20 : 0);
          return { cand, page, listPage, score };
        });

        const analysed = (pageResults as any[])
          .filter((r) => r && !r.error && r.page)
          .sort((a, b) => (b.score || 0) - (a.score || 0));

        const listHit = analysed.find((r) => r.listPage && r.page.pdfVerified) ||
          analysed.find((r) => r.listPage);

        // When the surplus hit is a PDF its bytes carry no text, so the surrounding county
        // page is what we mine for forms, addresses and requirements.
        const pageHit = listHit && !listHit.page.isPdf ? listHit : null;
        const sourceHtmlPage = pageHit || home;
        const sourcePageUrl = sourceHtmlPage.finalUrl || home.finalUrl;
        const text = stripHtml(sourceHtmlPage.text || home.text);

        const update: CountyUpdate = {};
        const notes: string[] = [];

        // ── Claim form: only marked verified when the bytes really are a PDF ──
        // A form outranks a document that merely explains the process.
        const formRank = (l: LinkCandidate) => {
          const hay = `${l.text} ${decodeURIComponent(l.url)}`;
          let s = 0;
          if (/(claim\s*form|application|petition|affidavit|request\s+for)/i.test(hay)) s += 40;
          else if (/\bclaim\b/i.test(hay)) s += 20;
          if (/\bform\b/i.test(hay)) s += 10;
          if (/(instruction|guide|faq|procedure|process|information|notice|checklist|policy|certificate|deposit)/i.test(hay)) s -= 25;
          if (/\.pdf($|\?)/i.test(l.url)) s += 10;
          if (!sameSite(l.url, website)) s -= 30;
          return s;
        };

        const seenForm = new Set<string>();
        const formLinks = [
          ...extractLinks(sourceHtmlPage.text || '', sourcePageUrl),
          ...extractLinks(home.text, home.finalUrl),
        ]
          // Relevance must come from the anchor text or the file name — being a PDF is not
          // enough, or any document linked from the page becomes a "claim form".
          .filter((l) => FORM_TERMS.test(`${l.text} ${decodeURIComponent(l.url)}`))
          .filter((l) => !NOISE_PATH.test(l.url) || /\.pdf($|\?)/i.test(l.url))
          .filter((l) => (seenForm.has(l.url) ? false : (seenForm.add(l.url), true)))
          .sort((a, b) => formRank(b) - formRank(a))
          .slice(0, 4);

        let verifiedForm: { url: string; name: string } | null = null;
        for (const link of formLinks) {
          if (Date.now() > deadline) break;
          if (!/\.pdf($|\?)/i.test(link.url)) continue;
          const probe = await fetchPage(link.url);
          if (probe.ok && probe.pdfVerified) {
            verifiedForm = { url: probe.finalUrl || link.url, name: link.text.slice(0, 120) || 'Claim form' };
            break;
          }
        }
        if (verifiedForm) {
          update.claim_form_url = verifiedForm.url;
          update.claim_form_name = verifiedForm.name;
          update.form_verified = true;
          update.form_last_verified_at = today();
          notes.push(`Claim form verified (PDF) ${today()}`);
        } else if (formLinks.length) {
          notes.push('Claim form link found but not byte-verified — needs review');
        }

        // ── Filing instructions / surplus page ──
        if (listHit) {
          // A PDF is the document itself; the instructions live on the page that links it.
          update.instructions_url = listHit.page.pdfVerified
            ? home.finalUrl
            : (listHit.page.finalUrl || listHit.cand.url);
          notes.push(`Surplus source found: ${update.instructions_url}`);
        }

        // ── Mailing address, notarization, supporting documents ──
        const mailing = extractMailingAddress(text);
        if (mailing) update.mailing_address = mailing;

        const notary = detectNotarization(text);
        if (notary !== null) update.notarization_required = notary;

        const docs = detectSupportingDocs(text);
        if (docs.length) update.supporting_docs = docs.join('; ');

        if (notes.length) {
          update.form_notes = `Website crawl ${today()}: ${notes.join(' · ')}`.slice(0, 900);
        }

        if (!dryRun && Object.keys(update).length) {
          await svc.entities.County.update(county.id, update);
        }

        // ── Monitor: only when the page really reads like a surplus list ──
        let monitorCreated = false;
        let monitorReason: string | null = null;
        if (listHit) {
          const listUrl = listHit.page.finalUrl || listHit.cand.url;
          const official = isGovHost(hostOf(listUrl)) || sameSite(listUrl, website);
          if (!hasOfficial(county.slug)) {
            if (!dryRun) {
              await svc.entities.CountySourceMonitor.create({
                county_slug: county.slug,
                county_name: county.name,
                state: county.state,
                monitor_url: listUrl,
                target_type: listHit.page.pdfVerified ? 'county_pdf' : 'county_page',
                active: true,
                check_frequency_hours: 24,
                last_check_status: 'scheduled',
                authority: official ? 'official' : 'unverified',
                verified_at: official ? new Date().toISOString() : null,
                verification_source: official ? `website crawl: ${sourcePageUrl}` : null,
                notes: official
                  ? 'Discovered by county website crawl'
                  : 'Third-party host — needs manual review before scraping',
              });
            }
            monitorCreated = true;
          } else {
            monitorReason = 'official_monitor_exists';
          }
        } else {
          monitorReason = 'no_surplus_list_found';
        }

        processed.push({
          slug: county.slug,
          name: county.name,
          state: county.state,
          status: 'crawled',
          website,
          pages_fetched: 1 + analysed.length,
          list_page: listHit ? (listHit.page.finalUrl || listHit.cand.url) : null,
          list_page_verified: listHit ? !!listHit.page.pdfVerified : false,
          claim_form_url: update.claim_form_url || null,
          claim_form_verified: !!update.form_verified,
          instructions_url: update.instructions_url || null,
          mailing_address: update.mailing_address || null,
          notarization_required: update.notarization_required ?? null,
          supporting_docs: update.supporting_docs || null,
          monitor_created: monitorCreated,
          monitor_skipped_reason: monitorReason,
          dry_run: dryRun,
        });
      } catch (err) {
        console.error(`[crawlCountyWebsites] ${county.slug} failed:`, (err as Error)?.message);
        processed.push({
          slug: county.slug, name: county.name, state: county.state,
          status: 'error', reason: String((err as Error)?.message || err),
        });
      }

      await sleep(POLITE_DELAY_MS);
    }

    const crawled = processed.filter((p) => p.status === 'crawled');
    const summary = {
      counties_requested: targets.length,
      rotation_offset: rotationOffset,
      counties_crawled: crawled.length,
      list_pages_found: crawled.filter((p) => p.list_page).length,
      forms_found: crawled.filter((p) => p.claim_form_verified).length,
      addresses_found: crawled.filter((p) => p.mailing_address).length,
      monitors_created: crawled.filter((p) => p.monitor_created).length,
      skipped: processed.filter((p) => p.status === 'skipped').length,
      errors: processed.filter((p) => p.status === 'error').length,
      deferred: processed.filter((p) => p.status === 'deferred').length,
      dry_run: dryRun,
      duration_ms: Date.now() - started,
      generated_at: new Date().toISOString(),
    };

    console.log('[crawlCountyWebsites] done', JSON.stringify({
      crawled: summary.counties_crawled,
      forms: summary.forms_found,
      monitors: summary.monitors_created,
      duration_ms: summary.duration_ms,
    }));

    return Response.json({ summary, processed });
  } catch (error) {
    console.error('[crawlCountyWebsites] fatal', (error as Error)?.message);
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}