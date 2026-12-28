import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import * as cheerio from 'npm:cheerio@1.0.0-rc.12';
import { extractText, getDocumentProxy } from 'npm:unpdf@0.12.1';
import ExcelJS from 'npm:exceljs@4.4.0';

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const CONCURRENCY = 5;
const MIN_AMOUNT = 1000;
const FETCH_TIMEOUT_MS = 20000;
// Unattended (scheduler) runs may start at most once per window, so an unauthenticated
// caller can never make scraping run more often than the schedule (or burn LLM credits).
const MIN_SCHEDULED_INTERVAL_MS = 5 * 3600e3;
// Large official lists (thousands of rows) are processed across runs: at most this many
// new leads are inserted per monitor per run; the document is only marked processed
// (content_hash saved) once every row has been handled.
const MAX_NEW_LEADS_PER_MONITOR_RUN = 600;
const INSERT_BATCH = 100;
// A run still marked "running" after this long is treated as crashed and does not block.
const STALE_RUN_MS = 2 * 3600e3;
// Identifying, honest User-Agent; set SCRAPER_CONTACT_URL to a page/email for site operators.
const USER_AGENT = `SurplusBot/1.1 (+${Deno.env.get('SCRAPER_CONTACT_URL') || 'county public-records collection'})`;

// ─── NORMALIZATION ────────────────────────────────────────────────────────────

function cleanName(s) {
  if (!s) return '';
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[^A-Za-z\s,.'&\-]/g, '')
    .slice(0, 200);
}

function normalizeAmount(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseFloat(String(val).replace(/[$,\s]/g, ''));
  return isNaN(n) || n <= 0 ? null : n;
}

function normalizeDate(val) {
  if (!val) return null;
  try {
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
  } catch (_) { return null; }
}

function normalizeLead(raw, source) {
  return {
    owner_name:    cleanName(raw.owner_name),
    parcel_number: (raw.parcel_number || raw.parcel_id || '').replace(/\s+/g, '').toUpperCase() || null,
    surplus_amount: normalizeAmount(raw.surplus_amount ?? raw.amount),
    sale_date:     normalizeDate(raw.sale_date),
    address:       (raw.address || '').trim().slice(0, 300),
    county_slug:   source.county_slug || '',
    county_name:   source.county_name || '',
    state:         source.state || '',
  };
}

function isValidLead(lead) {
  return !!(
    lead.owner_name &&
    lead.owner_name.length >= 3 &&
    lead.surplus_amount &&
    lead.surplus_amount > MIN_AMOUNT &&
    lead.county_slug
  );
}

// ─── DEDUPLICATION HASH ───────────────────────────────────────────────────────

function makeHash(lead) {
  const str = [
    (lead.parcel_number || '').toLowerCase(),
    (lead.county_slug || '').toLowerCase(),
    Math.round(lead.surplus_amount || 0),
  ].join('|');
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(16);
}

// ─── REPEAT CHECK (same list entry, number read differently) ─────────────────

// A lead with a sale date is keyed by amount (in cents) + date; one without, by amount + owner.
// Stored leads are indexed under both, because either reading may be missing the date.
function repeatKeys(l) {
  const cents = Math.round(Number(l.surplus_amount ?? l.amount ?? 0) * 100);
  if (!cents) return [];
  const owner = String(l.owner_name || '').toUpperCase().replace(/[^A-Z]/g, '');
  return [
    ...(l.sale_date ? [`d|${cents}|${String(l.sale_date).slice(0, 10)}`] : []),
    ...(owner ? [`o|${cents}|${owner}`] : []),
  ];
}

// Uses up one stored lead that matches this row. Returns false when none is left.
function useStored(counts, lead) {
  const keys = repeatKeys(lead);
  const hit = keys.find((k) => k.startsWith(lead.sale_date ? 'd|' : 'o|') && counts.get(k) > 0);
  if (!hit) return false;
  for (const k of keys) if (counts.get(k) > 0) counts.set(k, counts.get(k) - 1);
  return true;
}

// ─── CONTENT HASH (for change detection) ─────────────────────────────────────

function hashContent(text) {
  let h = 5381;
  const sample = (text || '').slice(0, 5000);
  for (let i = 0; i < sample.length; i++) h = ((h << 5) + h) ^ sample.charCodeAt(i);
  return (h >>> 0).toString(16);
}

// ─── ML PROBABILITY ──────────────────────────────────────────────────────────

function predictML(lead, confidence = 0.7, method = 'html') {
  const amt = lead.surplus_amount || 0;
  const saleDays = lead.sale_date
    ? (Date.now() - new Date(lead.sale_date).getTime()) / 86400000
    : 120;
  const name = (lead.owner_name || '').toUpperCase();
  const isLLC = name.includes('LLC') || name.includes('INC') || name.includes('CORP') || name.includes('TRUST');

  let z = 0;
  z += amt * 0.00005;
  z += (60 - Math.min(saleDays, 60)) * 0.02;
  z += confidence * 2;
  z -= isLLC ? 1.5 : 0;
  z -= method === 'ai' ? 1 : 0;

  const prob = 1 / (1 + Math.exp(-z));
  return Math.round(prob * 100);
}

// ─── SCORING & TAGGING ────────────────────────────────────────────────────────

function scoreLead(lead, confidence = 0.7, method = 'html') {
  let s = 0;
  const amt = lead.surplus_amount || 0;
  if (amt > 100000) s += 40;
  else if (amt > 50000) s += 30;
  else if (amt > 25000) s += 20;
  else if (amt > 10000) s += 12;
  else s += 5;

  if (lead.sale_date) {
    const days = (Date.now() - new Date(lead.sale_date).getTime()) / 86400000;
    if (days <= 30) s += 25;
    else if (days <= 90) s += 15;
    else if (days <= 180) s += 8;
    else s += 3;
  }

  const name = (lead.owner_name || '').toUpperCase();
  if (!name.includes('LLC') && !name.includes('INC') && !name.includes('CORP') && !name.includes('TRUST')) s += 15;
  else s += 5;

  if (lead.parcel_number) s += 5;
  if (lead.address) s += 3;

  if (['FL', 'GA', 'CA', 'AZ'].includes(lead.state)) s += 10;
  else if (['NC', 'OH', 'TX', 'PA', 'NJ'].includes(lead.state)) s += 6;
  else s += 3;

  if (confidence >= 0.85) s += 10;
  else if (confidence >= 0.7) s += 5;
  if (method === 'ai') s -= 10;

  return Math.min(100, Math.max(0, s));
}

function tagLead(lead, score) {
  const amt = lead.surplus_amount || 0;
  const days = lead.sale_date ? (Date.now() - new Date(lead.sale_date).getTime()) / 86400000 : 999;
  if (score >= 80) return 'high_probability';
  if (amt >= 50000) return 'high_value';
  if (days <= 30) return 'fresh';
  if (['FL', 'GA'].includes(lead.state)) return 'easy_claim';
  return 'standard';
}

function ownerType(name) {
  const u = (name || '').toUpperCase();
  if (u.includes('LLC')) return 'llc';
  if (u.includes('TRUST')) return 'trust';
  if (u.includes('ESTATE')) return 'estate';
  if (u.includes('INC') || u.includes('CORP')) return 'corporation';
  return 'individual';
}

// ─── FETCH WITH RETRY ─────────────────────────────────────────────────────────

async function fetchWithRetry(url, options, retries = 2) {
  try {
    return await fetch(url, options);
  } catch (e) {
    if (retries === 0) throw e;
    await new Promise(r => setTimeout(r, 1000));
    return fetchWithRetry(url, options, retries - 1);
  }
}

// ─── PDF PARSER ───────────────────────────────────────────────────────────────

async function parsePDF(buffer) {
  try {
    // Decode buffer to text — works for text-layer PDFs
    const text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);

    // Extract readable text segments from PDF stream
    const segments = [];
    const btRe = /BT([\s\S]*?)ET/g;
    let m;
    while ((m = btRe.exec(text)) !== null) {
      const block = m[1];
      const tjRe = /\(([^)]+)\)/g;
      let tj;
      while ((tj = tjRe.exec(block)) !== null) {
        segments.push(tj[1].replace(/\\n/g, '\n').replace(/\\r/g, ''));
      }
    }

    const fullText = segments.join(' ');
    const leads = [];

    // Primary: amount-anchored regex
    const re = /([A-Z][A-Z\s,.'&\-]{4,60})\s+([\dA-Z\-]{4,25})?\s+\$?([\d,]+\.\d{2})(?:\s+([\d\/\-]+))?/gm;
    let match;
    while ((match = re.exec(fullText)) !== null) {
      const amt = normalizeAmount(match[3]);
      if (!amt || amt < MIN_AMOUNT) continue;
      leads.push({
        owner_name: match[1].trim(),
        parcel_number: match[2] || '',
        surplus_amount: amt,
        sale_date: match[4] || null,
        confidence: 0.85,
      });
    }

    return leads;
  } catch (err) {
    console.warn('PDF parse failed:', err.message);
    return [];
  }
}

// ─── HTML PARSER ─────────────────────────────────────────────────────────────

function parseHTML(html, monitor) {
  const leads = [];
  const $ = cheerio.load(html);

  $('table tr').each((_, row) => {
    const cols = $(row).find('td');
    if (cols.length < 2) return;

    const owner = $(cols[0]).text().trim();
    const lastCol = $(cols[cols.length - 1]).text().trim();
    const amount = normalizeAmount(lastCol);

    let parcel = '';
    if (cols.length >= 3) parcel = $(cols[1]).text().trim();

    if (owner && amount && amount > MIN_AMOUNT) {
      leads.push({ owner_name: owner, parcel_number: parcel, surplus_amount: amount, confidence: 0.8 });
    }
  });

  if (leads.length < 3) {
    const text = $('body').text() || html;
    const re = /([A-Z][A-Z\s,.'&\-]{4,50})\s+([\dA-Z\-]{5,25})\s+\$?([\d,]+\.\d{2})(?:\s+([\d\/\-]+))?/gm;
    let m;
    while ((m = re.exec(text)) !== null) {
      const amt = normalizeAmount(m[3]);
      if (!amt || amt < 500) continue;
      leads.push({
        owner_name: m[1], parcel_number: m[2],
        surplus_amount: amt, sale_date: m[4] || null, confidence: 0.7,
      });
    }
  }

  return leads;
}

// ─── AI FALLBACK PARSER ───────────────────────────────────────────────────────

// Extract rows with the LLM over the FULL text in chunks (earlier versions only read the
// first 8,000 characters). Every row is kept only if its amount and owner name actually
// appear in the chunk it came from, so hallucinated rows are dropped.
const AI_CHUNK_CHARS = 6000;
const AI_MAX_CHUNKS = 15;

function amountAppearsIn(amount, haystack) {
  const fixed = Number(amount).toFixed(2);                       // 18265.70
  const withCommas = Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plain = haystack.replace(/[$\s]/g, '');
  return plain.includes(withCommas.replace(/\s/g, '')) || plain.replace(/,/g, '').includes(fixed);
}

function nameAppearsIn(name, haystack) {
  const hay = haystack.toLowerCase();
  const words = String(name || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3);
  return words.length > 0 && words.some((w) => hay.includes(w));
}

async function parseWithAI(text, base44) {
  const out = [];
  const clean = text.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ').replace(/[ \t]{2,}/g, ' ');
  for (let i = 0, n = 0; i < clean.length && n < AI_MAX_CHUNKS; i += AI_CHUNK_CHARS, n++) {
    const chunk = clean.slice(i, i + AI_CHUNK_CHARS + 300); // small overlap so rows aren't cut
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `This is part of an official county list of unclaimed tax-sale surplus funds / excess proceeds.
Extract one record per listed property/case. Rules:
- owner_name = the FORMER property owner / defendant / "formerly in the name of" party. NEVER the buyer, bidder, payor, or the county/plaintiff (in "County vs. X", the owner is X).
- surplus_amount = the remaining unclaimed balance/excess amount for that row (not the bid or taxes). Skip rows whose remaining balance is 0 or fully claimed.
- parcel_number = parcel/PIN/account/case number if shown. sale_date = the sale or deposit date if shown.
- Return ONLY rows explicitly present in the text. Never invent, merge, or guess values.

TEXT:
${chunk}`,
      response_json_schema: {
        type: 'object',
        properties: {
          leads: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                owner_name: { type: 'string' }, parcel_number: { type: 'string' },
                surplus_amount: { type: 'number' }, sale_date: { type: 'string' }, address: { type: 'string' },
              },
            },
          },
        },
      },
    });
    for (const l of result?.leads || []) {
      if (!l?.owner_name || !(l.surplus_amount > 0)) continue;
      if (!amountAppearsIn(l.surplus_amount, chunk) || !nameAppearsIn(l.owner_name, chunk)) continue;
      out.push({ ...l, confidence: 0.75 });
    }
  }
  return out;
}

// ─── VISION PARSER (scanned PDFs and published images) ───────────────────────
// Many clerks publish their surplus list as a scanned PDF or a PNG/JPG image, which has
// no text layer to regex or chunk. Those documents are read by the model directly from the
// source URL. Rows are still filtered to plausible amounts and named owners.
const MAX_VISION_PARSE_PER_RUN = 8;
let visionParsesUsed = 0;

async function visionParse(url, base44) {
  if (visionParsesUsed >= MAX_VISION_PARSE_PER_RUN) {
    console.log(`Vision extraction budget reached — skipping ${url}`);
    return [];
  }
  visionParsesUsed++;
  try {
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `This file is an official county list of unclaimed tax-sale surplus funds / excess proceeds.
Extract one record per listed property/case. Rules:
- owner_name = the FORMER property owner / defendant / "formerly in the name of" party. NEVER the buyer, bidder, payor, or the county/plaintiff (in "County vs. X", the owner is X).
- surplus_amount = the remaining unclaimed balance/excess amount for that row (not the bid or taxes). Skip rows whose remaining balance is 0 or fully claimed.
- parcel_number = parcel/PIN/account/case number if shown. sale_date = the sale or deposit date if shown.
- Return ONLY rows visible in the document. Never invent, merge, or guess values.`,
      file_urls: [url],
      response_json_schema: {
        type: 'object',
        properties: {
          leads: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                owner_name: { type: 'string' }, parcel_number: { type: 'string' },
                surplus_amount: { type: 'number' }, sale_date: { type: 'string' }, address: { type: 'string' },
              },
            },
          },
        },
      },
    });
    return (result?.leads || [])
      .filter((l) => l?.owner_name && Number(l.surplus_amount) > MIN_AMOUNT)
      .map((l) => ({ ...l, confidence: 0.6 }));
  } catch (err) {
    console.warn(`Vision extraction failed for ${url}: ${err?.message || err}`);
    return [];
  }
}

async function pdfToText(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join('\n') : String(text || '');
}

// ─── ADAPTIVE PARSER ─────────────────────────────────────────────────────────

async function adaptiveParse(buffer, contentType, monitor, base44) {
  const profile = parseProfile(monitor);
  if (profile?.format === 'xlsx' || /spreadsheetml|ms-excel/.test(contentType)) {
    if (!profile) return { leads: [], method: 'none', confidence: 0 }; // never guess spreadsheet columns
    return { leads: await parseSpreadsheet(buffer, profile), method: 'sheet', confidence: 0.95 };
  }
  // Published images (PNG/JPG scans of the list) are read with vision.
  if ((contentType || '').startsWith('image/')) {
    const leads = await visionParse(monitor.monitor_url, base44);
    return leads.length ? { leads, method: 'ai', confidence: 0.6 } : { leads: [], method: 'none', confidence: 0 };
  }

  const isPdf = contentType.includes('pdf') || new TextDecoder().decode(new Uint8Array(buffer).slice(0, 5)) === '%PDF-';

  if (isPdf) {
    // Real text extraction (handles compressed streams); scanned PDFs yield no text.
    let text = '';
    try { text = await pdfToText(buffer); } catch (err) { console.warn(`PDF text extraction failed for ${monitor.id}:`, err.message); }
    if (text.trim().length < 50) {
      const leads = await visionParse(monitor.monitor_url, base44);
      return leads.length ? { leads, method: 'ai', confidence: 0.6 } : { leads: [], method: 'none', confidence: 0 };
    }
    const leads = await parseWithAI(text, base44);
    return leads.length ? { leads, method: 'ai', confidence: 0.75 } : { leads: [], method: 'none', confidence: 0 };
  }

  // HTML: simple table parser first, verified AI extraction as fallback.
  const html = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  const htmlLeads = parseHTML(html, monitor);
  if (htmlLeads.length >= 3) return { leads: htmlLeads, method: 'html', confidence: 0.85 };
  try {
    const text = cheerio.load(html)('body').text() || html;
    const aiLeads = await parseWithAI(text, base44);
    if (aiLeads.length > 0) return { leads: aiLeads, method: 'ai', confidence: 0.75 };
  } catch (err) {
    console.warn(`AI parse failed for monitor ${monitor.id}:`, err.message);
  }
  return { leads: [], method: 'none', confidence: 0 };
}

// ─── SELF-HEALING ─────────────────────────────────────────────────────────────

// Self-healing never switches a monitor to a new URL on its own. Earlier versions did,
// and monitors drifted onto unrelated documents (annual financial reports, org charts,
// agendas). A replacement is only *proposed* (candidate_url) after it passes
// looksLikeSurplusSource; an admin must approve it before it is scraped.
const SURPLUS_TERMS = /surplus\s+funds|excess\s+(proceeds|funds)|overbid|unclaimed\s+(funds|proceeds)|tax\s+deed\s+surplus/i;

function isGovernmentHost(host) {
  return /\.(gov|us)$/i.test(host);
}

async function discoverPDFLinks(url) {
  try {
    if (!(await isAllowedByRobots(url))) return [];
    const res = await fetchWithRetry(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const base = new URL(url);
    const links = [];
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const label = `${href} ${$(el).text()}`;
      if (!SURPLUS_TERMS.test(label) && !/surplus|excess/i.test(label)) return;
      try {
        const abs = new URL(href, url);
        // Same site or another government host only — never third-party/auction sites.
        if (abs.host === base.host || isGovernmentHost(abs.host)) links.push(abs.href);
      } catch (_) {}
    });
    return [...new Set(links)].slice(0, 8);
  } catch (_) { return []; }
}

async function aiDiscoverSource(base44, monitor) {
  try {
    return await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Find the official surplus funds OR excess proceeds public list page for:

${monitor.county_name} County, ${monitor.state}

Requirements:
- Must be the county's own government website (clerk, tax collector, treasurer, or sheriff)
- Must be the list of unclaimed surplus/excess proceeds — NOT surplus property auctions, NOT budgets/financial reports
- Return only a URL you are confident exists

Return JSON: { "url": "...", "type": "pdf|html" }`,
      response_json_schema: { type: 'object', properties: { url: { type: 'string' }, type: { type: 'string' } } },
    });
  } catch (err) {
    console.warn(`AI source discovery failed for ${monitor.county_name}:`, err.message);
    return null;
  }
}

// A candidate must be a government host, allowed by robots.txt, reachable, and its
// content must actually talk about surplus/excess proceeds.
async function looksLikeSurplusSource(url) {
  try {
    const u = new URL(url);
    if (!isGovernmentHost(u.host)) return false;
    if (!(await isAllowedByRobots(url))) return false;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) return false;
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (!(type.includes('pdf') || type.includes('html') || type.includes('text'))) return false;
    const buf = new Uint8Array(await res.arrayBuffer()).slice(0, 2_000_000);
    const text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    return SURPLUS_TERMS.test(text) || SURPLUS_TERMS.test(decodeURIComponent(u.pathname));
  } catch (_) { return false; }
}

// ─── COOLDOWN CALCULATOR ──────────────────────────────────────────────────────

function calcCooldown(failCount) {
  if (failCount >= 6) return new Date(Date.now() + 7 * 86400000).toISOString();  // 7 days
  if (failCount >= 3) return new Date(Date.now() + 3 * 86400000).toISOString();  // 3 days
  return null;
}

// ─── FAILURE HANDLER ──────────────────────────────────────────────────────────

async function handleFailure(monitor, err, base44, now, error_type) {
  const failCount = (monitor.fail_count || 0) + 1;
  const health = (monitor.success_count || 0) * 2 - failCount * 5;
  const shouldDisable = health < -10;
  const cooldown_until = calcCooldown(failCount);

  console.warn(`Monitor ${monitor.id} (${monitor.county_name}) failure #${failCount} [${error_type || 'unknown'}]: ${err.message}`);

  // Propose (never apply) a replacement: first same-page links, then AI discovery after 3+ 404s.
  let candidate = null;
  if (!monitor.candidate_url && error_type !== 'robots_disallowed' && error_type !== 'http_403') {
    for (const link of await discoverPDFLinks(monitor.monitor_url)) {
      if (link !== monitor.monitor_url && await looksLikeSurplusSource(link)) { candidate = link; break; }
    }
    if (!candidate && error_type === '404' && failCount >= 3 && monitor.county_name && monitor.state) {
      const discovered = await aiDiscoverSource(base44, monitor);
      if (discovered?.url && await looksLikeSurplusSource(discovered.url)) candidate = discovered.url;
    }
  }

  await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
    fail_count: failCount,
    last_check_status: candidate ? 'needs_review' : 'failed',
    last_check_at: now.toISOString(),
    health_score: health,
    cooldown_until,
    error_type: error_type || 'unknown',
    active: shouldDisable ? false : monitor.active,
    last_error: err.message.slice(0, 500),
    ...(candidate ? { candidate_url: candidate, notes: `Candidate proposed ${now.toISOString().slice(0, 10)} — review before switching` } : {}),
  });
  if (candidate) console.log(`Proposed candidate for ${monitor.county_name}: ${candidate}`);
}

// ─── CONCURRENCY POOL ─────────────────────────────────────────────────────────

async function runWithLimit(tasks, limit) {
  const results = [];
  const executing = new Set();
  for (const task of tasks) {
    const p = Promise.resolve()
      .then(task)
      .then(r => { results.push(r); executing.delete(p); })
      .catch(e => { results.push({ created: 0, error: e.message }); executing.delete(p); });
    executing.add(p);
    if (executing.size >= limit) await Promise.race(executing);
  }
  await Promise.all(executing);
  return results;
}

// ─── URL TEMPLATES (counties that rename the file every update) ───────────────
// monitor.url_template tokens: {MM} {M} {DD} {YY} {YYYY} {Month} {Mon}. The first day of
// the current month and the previous 12 months are tried, newest first; the first URL that
// returns a document wins. Multiple templates may be separated by " || ".
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function expandTemplate(tpl, d) {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return tpl
    .replaceAll('{MM}', mm).replaceAll('{M}', String(d.getMonth() + 1))
    .replaceAll('{DD}', String(d.getDate()).padStart(2, '0'))
    .replaceAll('{YYYY}', String(d.getFullYear())).replaceAll('{YY}', String(d.getFullYear()).slice(-2))
    .replaceAll('{Month}', MONTHS[d.getMonth()]).replaceAll('{Mon}', MONTHS[d.getMonth()].slice(0, 3));
}

async function resolveTemplateUrl(monitor) {
  const templates = String(monitor.url_template || '').split('||').map((t) => t.trim()).filter(Boolean);
  if (!templates.length) return null;
  const now = new Date();
  for (let back = 0; back <= 12; back++) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    for (const tpl of templates) {
      const url = expandTemplate(tpl, d);
      try {
        if (!(await isAllowedByRobots(url))) continue;
        const res = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(10000) });
        const type = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && !type.includes('html')) return url;
      } catch (_) { /* try next candidate */ }
    }
  }
  return null;
}

// ─── LINK DISCOVERY (county index page that links the current file) ─────────────
// monitor.discovery_url + monitor.link_pattern (regex tested against link href + text).
// Among matching links, the one with the largest embedded date/number wins (newest).
async function resolveDiscoveredUrl(monitor) {
  if (!monitor.discovery_url || !monitor.link_pattern) return null;
  if (!(await isAllowedByRobots(monitor.discovery_url))) return null;
  let pattern;
  try { pattern = new RegExp(monitor.link_pattern, 'i'); } catch (_) { return null; }
  const res = await fetchWithRetry(monitor.discovery_url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) return null;
  const $ = cheerio.load(await res.text());
  const found = [];
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href') || '';
    if (!pattern.test(`${href} ${$(a).text()}`)) return;
    try {
      const abs = new URL(href, monitor.discovery_url);
      if (abs.protocol === 'https:' || abs.protocol === 'http:') found.push(abs.href);
    } catch (_) { /* ignore bad links */ }
  });
  const key = (u) => (decodeURIComponent(u).match(/\d{6,8}/g) || ['0']).join('');
  found.sort((a, b) => key(b).localeCompare(key(a)));
  return found[0] || null;
}

// ─── SPREADSHEET PARSER (deterministic, per-county column profile) ──────────────
// monitor.extraction_profile (JSON): { "format":"xlsx", "sheet":"Foreclosure", "amount":"Deposit",
//   "owner":["Defendant/Last","Defendant/First"], "owner_format":"last_first",
//   "case":"Case Number", "date":"Disp Date", "address":"Situs" }
function parseProfile(monitor) {
  try { return monitor.extraction_profile ? JSON.parse(monitor.extraction_profile) : null; } catch (_) { return null; }
}

async function parseSpreadsheet(buffer, profile) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = profile.sheet === '__last__' ? wb.worksheets[wb.worksheets.length - 1]
    : profile.sheet ? wb.getWorksheet(profile.sheet) : wb.worksheets[0];
  if (!ws) throw new Error(`Sheet not found: ${profile.sheet || '(first)'}`);
  const excludeIf = Array.isArray(profile.exclude_if_present) ? profile.exclude_if_present : [];
  const cellVal = (c) => {
    const v = c?.value;
    if (v == null) return '';
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v === 'object') return v.result ?? v.text ?? (v.richText ? v.richText.map((t) => t.text).join('') : '');
    return v;
  };
  let header = null;
  const out = [];
  ws.eachRow((row) => {
    const vals = row.values.slice(1).map((_, i) => cellVal(row.getCell(i + 1)));
    if (!header) { if (vals.map(String).includes(profile.amount)) header = vals.map(String); return; }
    const rec = Object.fromEntries(header.map((h, i) => [h, vals[i]]));
    // Skip rows already paid out (e.g. Pasco's DATE PAID / AMOUNT PAID columns).
    if (excludeIf.some((col) => String(rec[col] ?? '').trim() !== '')) return;
    const parts = (profile.owner || []).map((f) => String(rec[f] || '').trim()).filter(Boolean);
    const owner = profile.owner_format === 'last_first' && parts.length > 1 ? `${parts[0]}, ${parts.slice(1).join(' ')}` : parts.join(' ');
    out.push({
      owner_name: owner,
      surplus_amount: Number(String(rec[profile.amount] ?? '').replace(/[$,\s]/g, '')),
      parcel_number: profile.case ? String(rec[profile.case] || '') : '',
      sale_date: profile.date ? rec[profile.date] || null : null,
      address: profile.address ? String(rec[profile.address] || '') : '',
      confidence: 0.95,
    });
  });
  if (!header) throw new Error(`Header row with "${profile.amount}" not found`);
  return out;
}

// ─── ROBOTS.TXT ──────────────────────────────────────────────────────────────
// Honors Disallow rules for `*` and `SurplusBot`. Cached per host for the run.
// If robots.txt is missing/unreachable, fetching is allowed (standard behavior).
const robotsCache = new Map();
let robotsBlocked = 0;

// RFC 9309: the most specific (longest) matching rule wins; Allow wins ties.
// Supports '*' wildcards and a trailing '$' end anchor.
function robotsRuleMatches(pattern, path) {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  let re;
  try {
    re = new RegExp('^' + body.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
  } catch (_) {
    return false; // unparseable rule: ignore it rather than crash the run
  }
  return re.test(path);
}
function robotsBlocks(rules, path) {
  let best = null;
  for (const r of rules) {
    if (!robotsRuleMatches(r.pattern, path)) continue;
    if (!best || r.pattern.length > best.pattern.length || (r.pattern.length === best.pattern.length && r.allow)) best = r;
  }
  return !!best && !best.allow;
}

async function isAllowedByRobots(rawUrl) {
  let u;
  try { u = new URL(rawUrl); } catch (_) { return false; }
  if (!robotsCache.has(u.host)) {
    robotsCache.set(u.host, (async () => {
      try {
        const res = await fetch(`${u.protocol}//${u.host}/robots.txt`, {
          headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000),
        });
        // RFC 9309: 4xx = no restrictions; 5xx = treat the whole site as disallowed.
        if (res.status >= 500) {
          console.warn(`robots.txt for ${u.host} returned ${res.status}; treating site as disallowed`);
          return [{ allow: false, pattern: '/' }];
        }
        if (!res.ok) return [];
        const rules = [];
        let applies = false;
        let prevWasAgent = false; // consecutive User-agent lines form one group
        for (const line of (await res.text()).split(/\r?\n/)) {
          const [k, ...rest] = line.split('#')[0].split(':');
          const key = (k || '').trim().toLowerCase();
          const val = rest.join(':').trim();
          if (!key) continue;
          if (key === 'user-agent') {
            const match = val === '*' || val.toLowerCase().includes('surplusbot');
            applies = prevWasAgent ? (applies || match) : match;
            prevWasAgent = true;
            continue;
          }
          prevWasAgent = false;
          if (applies && (key === 'disallow' || key === 'allow') && val) rules.push({ allow: key === 'allow', pattern: val });
        }
        return rules;
      } catch (e) {
        // Unreachable robots.txt (network error/timeout): be conservative and skip the site this run.
        console.warn(`robots.txt for ${u.host} unreachable (${e?.message || e}); treating site as disallowed`);
        return [{ allow: false, pattern: '/' }];
      }
    })());
  }
  const rules = await robotsCache.get(u.host);
  const path = u.pathname + u.search;
  const blocked = robotsBlocks(rules, path);
  if (blocked) robotsBlocked++;
  return !blocked;
}

// ─── SOURCE PROCESSOR ─────────────────────────────────────────────────────────

async function processSource(base44, monitor, now) {
  let error_type = null;

  try {
    // Counties that rename the file each update: resolve the newest document first.
    if (monitor.url_template || monitor.discovery_url) {
      const resolved = monitor.url_template ? await resolveTemplateUrl(monitor) : await resolveDiscoveredUrl(monitor);
      if (!resolved) { error_type = '404'; throw new Error('No current document found (url_template/discovery)'); }
      if (resolved !== monitor.monitor_url) {
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, { monitor_url: resolved }).catch(() => {});
        monitor = { ...monitor, monitor_url: resolved };
      }
    }
    if (!(await isAllowedByRobots(monitor.monitor_url))) {
      await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
        last_check_status: 'failed', last_check_at: now.toISOString(),
        error_type: 'robots_disallowed', last_error: 'Disallowed by robots.txt — not fetched',
      }).catch(() => {});
      return { created: 0, error: 'robots_disallowed' };
    }
    const res = await fetchWithRetry(monitor.monitor_url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    // Classify HTTP errors
    if (res.status === 404) error_type = '404';
    else if (res.status >= 500) error_type = 'server_error';
    else if (!res.ok) error_type = `http_${res.status}`;

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const contentType = res.headers.get('content-type') || '';

    // Read as buffer — works for both HTML and PDF
    const buffer = await res.arrayBuffer();

    // Change detection on the raw bytes (HTML and PDF): unchanged documents are not re-parsed,
    // so AI extraction only runs when a county actually updates its list.
    const contentHash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buffer)), (b) => b.toString(16).padStart(2, '0')).join('');
    {
      if (contentHash === monitor.content_hash) {
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          last_check_status: 'success',
          last_check_at: now.toISOString(),
        });
        return { created: 0, skipped: 0 };
      }
    }

    // Track parse attempt
    const parseAttempts = (monitor.parse_attempts || 0) + 1;

    const { leads: rawLeads, method, confidence } = await adaptiveParse(buffer, contentType, monitor, base44);

    if (rawLeads.length === 0) {
      error_type = method === 'none' ? 'empty_response' : 'parse_failure';
      throw new Error(`No leads extracted (method: ${method})`);
    }

    console.log(`Monitor ${monitor.id} (${monitor.county_name}): ${rawLeads.length} candidates via ${method}`);

    let created = 0, dupes = 0, insertErrors = 0;

    // De-duplication: load this county's existing hashes once (entities have no unique
    // constraint), then de-dupe in memory — one query per 5,000 leads instead of one per row.
    const knownHashes = new Set();
    // The AI can read a parcel/case number differently each time a list is re-read, which
    // changes the hash. So also count the leads already stored per amount + sale date, and
    // only insert what the document holds beyond that count. Counting (rather than blocking
    // every match) keeps genuine cases where one owner has several parcels at one amount.
    const storedCounts = new Map();
    for (let skip = 0; ; skip += 5000) {
      const page = await base44.asServiceRole.entities.SurplusLead.filter({ county_slug: monitor.county_slug }, '-created_date', 5000, skip);
      page.forEach((l) => {
        if (l.dedupe_hash) knownHashes.add(l.dedupe_hash);
        for (const k of repeatKeys(l)) storedCounts.set(k, (storedCounts.get(k) || 0) + 1);
      });
      if (page.length < 5000) break;
    }

    const toInsert = [];
    let remaining = 0;
    // First pass: exact matches use up their stored lead, so they can't hide a new row.
    const unmatched = [];
    for (const raw of rawLeads) {
      const lead = normalizeLead(raw, monitor);
      if (!isValidLead(lead) || !lead.surplus_amount) continue;
      const dedupe_hash = makeHash(lead);
      if (knownHashes.has(dedupe_hash)) { dupes++; useStored(storedCounts, lead); continue; }
      knownHashes.add(dedupe_hash);
      unmatched.push({ lead, dedupe_hash });
    }
    for (const { lead, dedupe_hash } of unmatched) {
      if (useStored(storedCounts, lead)) { dupes++; continue; }
      if (toInsert.length >= MAX_NEW_LEADS_PER_MONITOR_RUN) { remaining++; continue; }
      const score = scoreLead(lead, confidence, method);
      toInsert.push({
        owner_name:       lead.owner_name,
        surplus_amount:   lead.surplus_amount,
        // The Lead Finder, CSV export, Convert Lead and Leads Dashboard read the
        // parcel_id / property_addr / amount names — mirrored here so scraped parcel
        // data is not invisible on those screens.
        amount:           lead.surplus_amount,
        parcel_number:    lead.parcel_number || null,
        parcel_id:        lead.parcel_number || null,
        sale_date:        lead.sale_date || null,
        address:          lead.address || null,
        property_addr:    lead.address || null,
        county_slug:      lead.county_slug,
        county_name:      lead.county_name,
        state:            lead.state,
        owner_type:       ownerType(lead.owner_name),
        is_fresh:         true,
        status:           'new',
        source_url:       monitor.monitor_url,
        source:           monitor.monitor_url,
        scraped_at:       now.toISOString(),
        dedupe_hash,
        confidence_score: confidence,
        score,
        probability:      predictML(lead, confidence, method),
        tag:              tagLead(lead, score),
      });
    }

    for (let i = 0; i < toInsert.length; i += INSERT_BATCH) {
      const batch = toInsert.slice(i, i + INSERT_BATCH);
      try {
        await base44.asServiceRole.entities.SurplusLead.bulkCreate(batch);
        created += batch.length;
      } catch (batchErr) {
        // Fall back to row-by-row so one bad row doesn't drop the whole batch.
        for (const row of batch) {
          try { await base44.asServiceRole.entities.SurplusLead.create(row); created++; }
          catch (insertErr) {
            insertErrors++;
            if (insertErrors <= 3) console.warn(`Lead insert failed (${monitor.county_name}): ${String(insertErr?.message || insertErr).slice(0, 300)}`);
          }
        }
      }
    }
    if (remaining) console.log(`Monitor ${monitor.id} (${monitor.county_name}): ${remaining} new rows deferred to the next run`);

    // Mark monitor success
    const text = !contentType.includes('pdf')
      ? new TextDecoder('utf-8', { fatal: false }).decode(buffer)
      : null;

    await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
      last_check_status:  'success',
      last_check_at:      now.toISOString(),
      last_success_at:    now.toISOString(),
      fail_count:         0,
      success_count:      (monitor.success_count || 0) + 1,
      // Leave the hash unset while rows are deferred, so the next run continues this document.
      content_hash:       remaining ? (monitor.content_hash || null) : contentHash,
      health_score:       ((monitor.success_count || 0) + 1) * 2,
      last_error:         '',
      cooldown_until:     null,
      error_type:         null,
      parse_attempts:     parseAttempts,
      parse_success:      (monitor.parse_success || 0) + 1,
      best_parser:        method !== 'none' ? method : (monitor.best_parser || null),
    });

    if (insertErrors) console.warn(`Monitor ${monitor.id}: ${insertErrors} lead inserts failed`);
    return { created, dupes, insert_errors: insertErrors, deferred: remaining };

  } catch (err) {
    console.error(`Monitor ${monitor.id} (${monitor.county_name}):`, err.message);

    // Track parse attempt even on failure
    const parseAttempts = (monitor.parse_attempts || 0) + 1;
    await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
      parse_attempts: parseAttempts,
    }).catch(() => {});

    await handleFailure(monitor, err, base44, now, error_type).catch(() => {});
    return { created: 0, error: err.message };
  }
}

// ─── MAIN ENTRY ───────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date();
    const runStart = Date.now();

    // ── Access control + run lock ────────────────────────────────────────────
    // Signed-in callers must be admins. Calls with no user token (the workflow
    // scheduler) are allowed, but at most once per MIN_SCHEDULED_INTERVAL_MS, and
    // never while another run is in progress.
    let user = null;
    try { user = await base44.auth.me(); } catch (_) { /* scheduler: no user token */ }
    if (user && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const trigger = user ? 'admin' : 'scheduled';

    const svc = base44.asServiceRole;
    const recent = await svc.entities.IngestionRun.list('-started_at', 10);
    const running = recent.find((r) => r.status === 'running' && Date.now() - Date.parse(r.started_at) < STALE_RUN_MS);
    if (running) return Response.json({ skipped: true, reason: 'run_in_progress', run_id: running.id }, { status: 409 });
    // Close out runs that crashed without finishing, so the ledger never shows them as running forever.
    for (const stale of recent.filter((r) => r.status === 'running')) {
      await svc.entities.IngestionRun.update(stale.id, {
        status: 'failed', finished_at: now.toISOString(), error_message: 'Run did not finish (crashed or timed out)',
      }).catch(() => {});
    }
    if (trigger === 'scheduled') {
      const last = recent.find((r) => r.status !== 'skipped');
      if (last && Date.now() - Date.parse(last.started_at) < MIN_SCHEDULED_INTERVAL_MS) {
        return Response.json({ skipped: true, reason: 'too_soon', last_started_at: last.started_at }, { status: 429 });
      }
    }
    const run = await svc.entities.IngestionRun.create({ status: 'running', trigger, started_at: now.toISOString() });
    // Per-run state: module scope survives between warm invocations, so reset it here.
    robotsCache.clear();
    robotsBlocked = 0;
    visionParsesUsed = 0;
    try {

    // 1. Cycle stale fresh leads → available. One request flips up to 500 leads, so this
    // stays far under the platform's per-minute update limit however many are waiting.
    // Only is_fresh changes: a lead's status (for example "dead") is the user's to set.
    const oneWeekAgo = new Date(now.getTime() - 7 * 86400000);
    let cycled = 0;
    try {
      for (let batch = 0; batch < 40; batch++) {
        const res = await svc.entities.SurplusLead.updateMany(
          { is_fresh: true, created_date: { $lte: oneWeekAgo.toISOString() } },
          { $set: { is_fresh: false } },
        );
        cycled += res?.updated || 0;
        if (!res?.has_more || !res?.updated) break;
      }
      if (cycled) console.log(`Cycled ${cycled} stale leads`);
    } catch (e) {
      // Housekeeping only: never let it stop the import. The rest is picked up next run.
      console.warn(`Cycling stale leads stopped after ${cycled}: ${e?.message || e}`);
    }

    // 2. Pull active monitors — only sources confirmed on an official government site are scraped,
    // and that predicate now runs in the read.
    const allMonitors = await base44.asServiceRole.entities.CountySourceMonitor.filter({ active: true, authority: 'official' });
    // Cooldown is a missing-or-past date check, which the query operators can't express.
    const monitors = allMonitors.filter(m => {
      if (!m.cooldown_until) return true;
      return Date.now() > new Date(m.cooldown_until).getTime();
    });

    console.log(`Processing ${monitors.length}/${allMonitors.length} official monitors (${allMonitors.length - monitors.length} in cooldown, concurrency: ${CONCURRENCY})`);

    // 3. Run with bounded concurrency
    const results = await runWithLimit(
      monitors.map(m => () => processSource(base44, m, now)),
      CONCURRENCY
    );

    const created  = results.reduce((s, r) => s + (r?.created || 0), 0);
    const dupes    = results.reduce((s, r) => s + (r?.dupes || 0), 0);
    const errors   = results.filter(r => r?.error).length;
    const insert_errors = results.reduce((s, r) => s + (r?.insert_errors || 0), 0);
    const duration_ms = Date.now() - runStart;

    console.log(`Done in ${duration_ms}ms — created: ${created}, dupes: ${dupes}, errors: ${errors}, robots_blocked: ${robotsBlocked}`);
    await svc.entities.IngestionRun.update(run.id, {
      status: 'completed', finished_at: new Date().toISOString(), monitors_processed: monitors.length,
      leads_created: created, dupes, errors, insert_errors, robots_blocked: robotsBlocked, duration_ms,
    }).catch((e) => console.warn('IngestionRun update failed', e.message));

    return Response.json({
      success: true,
      cycled,
      created,
      dupes,
      errors,
      monitors_processed: monitors.length,
      insert_errors,
      robots_blocked: robotsBlocked,
      duration_ms,
      run_id: run.id,
    });
    } catch (runError) {
      await svc.entities.IngestionRun.update(run.id, {
        status: 'failed', finished_at: new Date().toISOString(),
        duration_ms: Date.now() - runStart, error_message: String(runError?.message || runError).slice(0, 1000),
      }).catch(() => {});
      throw runError;
    }

  } catch (error) {
    console.error('Fatal ingestion error:', error.message);
    return Response.json({ error: 'Ingestion failed' }, { status: 500 });
  }
});