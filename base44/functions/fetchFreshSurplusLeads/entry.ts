import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import * as cheerio from 'npm:cheerio@1.0.0-rc.12';

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const CONCURRENCY = 5;
const MIN_AMOUNT = 1000;
const FETCH_TIMEOUT_MS = 20000;

// ─── NORMALIZATION ────────────────────────────────────────────────────────────

function cleanName(s) {
  if (!s) return '';
  return s.replace(/\s+/g, ' ').trim().replace(/[^A-Za-z\s,.'&\-]/g, '').slice(0, 200);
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
    parcel_number: (raw.parcel_number || raw.parcel_id || '').trim().toUpperCase() || null,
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

  // Confidence bonus/penalty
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

// ─── HTML PARSER ─────────────────────────────────────────────────────────────

function parseHTML(html, monitor) {
  const leads = [];
  const $ = cheerio.load(html);

  // Table-based extraction (most county pages)
  $('table tr').each((_, row) => {
    const cols = $(row).find('td');
    if (cols.length < 2) return;

    const owner = $(cols[0]).text().trim();
    const lastCol = $(cols[cols.length - 1]).text().trim();
    const amount = normalizeAmount(lastCol);

    // Try parcel from 2nd or 3rd column
    let parcel = '';
    if (cols.length >= 3) parcel = $(cols[1]).text().trim();

    if (owner && amount && amount > MIN_AMOUNT) {
      leads.push({ owner_name: owner, parcel_number: parcel, surplus_amount: amount, confidence: 0.8 });
    }
  });

  // Regex fallback on raw text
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

async function parseWithAI(text, monitor, base44) {
  const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt: `Extract surplus funds or excess proceeds records from this government document.
Return ONLY records that are explicitly present — never invent or guess data.
Each record needs at minimum: owner name + dollar amount.

TEXT:
${text.slice(0, 8000)}`,
    response_json_schema: {
      type: 'object',
      properties: {
        leads: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              owner_name:    { type: 'string' },
              parcel_number: { type: 'string' },
              surplus_amount:{ type: 'number' },
              sale_date:     { type: 'string' },
              address:       { type: 'string' },
            }
          }
        }
      }
    }
  });
  return (result?.leads || [])
    .filter(l => l.owner_name && l.surplus_amount > 0)
    .map(l => ({ ...l, confidence: 0.65 }));
}

// ─── ADAPTIVE PARSER (best-parser-first + full fallback chain) ────────────────

async function adaptiveParse(text, contentType, monitor, base44) {
  // HTML/regex parser (has internal regex fallback for sparse tables)
  if (!contentType.includes('pdf')) {
    const htmlLeads = parseHTML(text, monitor);
    if (htmlLeads.length >= 3) {
      return { leads: htmlLeads, method: 'html', confidence: 0.85 };
    }
  }

  // AI fallback — always last resort (costs credits)
  try {
    const aiLeads = await parseWithAI(text, monitor, base44);
    if (aiLeads.length > 0) return { leads: aiLeads, method: 'ai', confidence: 0.65 };
  } catch (err) {
    console.warn(`AI parse failed for ${monitor.id}:`, err.message);
  }

  return { leads: [], method: 'none', confidence: 0 };
}

// ─── SELF-HEALING ─────────────────────────────────────────────────────────────

async function discoverPDFLinks(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SurplusBot/1.0)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const links = [];
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href') || '';
      if (href.toLowerCase().includes('.pdf') || href.toLowerCase().includes('surplus') || href.toLowerCase().includes('excess')) {
        try { links.push(new URL(href, url).href); } catch (_) {}
      }
    });
    return [...new Set(links)].slice(0, 8);
  } catch (_) { return []; }
}

// ─── AI SOURCE DISCOVERY (only on 404-type failures after fail_count >= 3) ────

async function aiDiscoverSource(base44, monitor) {
  try {
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Find the official surplus funds OR excess proceeds public list page for:

${monitor.county_name} County, ${monitor.state}

Requirements:
- Must be a government (.gov) website
- Prefer a direct PDF list or official surplus/excess proceeds page
- Return only a working, publicly accessible URL

Return JSON: { "url": "...", "type": "pdf|html" }`,
      response_json_schema: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          type: { type: 'string' },
        },
      },
    });
    return result;
  } catch (err) {
    console.warn(`AI source discovery failed for ${monitor.county_name}:`, err.message);
    return null;
  }
}

async function validateSourceUrl(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SurplusBot/1.0)' },
    });
    if (!res.ok) return false;
    const type = (res.headers.get('content-type') || '').toLowerCase();
    return type.includes('pdf') || type.includes('html') || type.includes('text');
  } catch (_) { return false; }
}

async function handleFailure(monitor, err, base44, now) {
  const failCount = (monitor.fail_count || 0) + 1;
  const health = (monitor.success_count || 0) * 2 - failCount * 5;
  const shouldDisable = health < -10;
  const is404 = err.message.includes('404') || err.message.includes('HTTP 4');

  console.warn(`Monitor ${monitor.id} (${monitor.county_name}) failure #${failCount}: ${err.message}`);

  // Step 1: Try discovering alternate links on the same domain
  const links = await discoverPDFLinks(monitor.monitor_url);
  for (const link of links) {
    try {
      const test = await fetch(link, { signal: AbortSignal.timeout(8000) });
      if (test.ok) {
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          monitor_url: link, fail_count: 0,
          last_check_status: 'partial_success', last_check_at: now.toISOString(),
          notes: `Auto-healed ${now.toISOString().split('T')[0]} → ${link}`,
        });
        console.log(`Self-healed ${monitor.county_name} → ${link}`);
        return;
      }
    } catch (_) {}
  }

  // Step 2: AI source discovery — only on 404-type errors after 3+ failures
  if (is404 && failCount >= 3 && monitor.county_name && monitor.state) {
    console.log(`Triggering AI source discovery for ${monitor.county_name} (fail #${failCount})`);
    const discovered = await aiDiscoverSource(base44, monitor);
    if (discovered?.url) {
      const valid = await validateSourceUrl(discovered.url);
      if (valid) {
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          monitor_url: discovered.url,
          fail_count: 0,
          last_check_status: 'partial_success',
          last_check_at: now.toISOString(),
          health_score: health,
          last_error: '',
          notes: `AI-recovered ${now.toISOString().split('T')[0]} (${discovered.type || 'unknown'}) → ${discovered.url}`,
        });
        console.log(`AI-recovered ${monitor.county_name} → ${discovered.url}`);
        return;
      } else {
        console.warn(`AI discovery returned invalid URL for ${monitor.county_name}: ${discovered.url}`);
      }
    }
  }

  // Step 3: Record failure
  await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
    fail_count: failCount,
    last_check_status: 'failed',
    last_check_at: now.toISOString(),
    health_score: health,
    active: shouldDisable ? false : monitor.active,
    last_error: err.message.slice(0, 500),
  });
}

// ─── BOUNDED CONCURRENCY POOL ─────────────────────────────────────────────────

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

// ─── SOURCE PROCESSOR ─────────────────────────────────────────────────────────

async function processSource(base44, monitor, now) {
  try {
    const res = await fetch(monitor.monitor_url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SurplusBot/1.0)' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const contentType = res.headers.get('content-type') || '';

    // Skip binary PDFs — we can't parse them without pdf-parse
    if (contentType.includes('application/pdf')) {
      await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
        last_check_status: 'partial_success',
        last_check_at: now.toISOString(),
        notes: 'PDF binary — skipped (html scrape only)',
      });
      return { created: 0, skipped: 0 };
    }

    const text = await res.text();

    // Change detection — skip if content unchanged
    const contentHash = hashContent(text);
    if (contentHash === monitor.content_hash) {
      await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
        last_check_status: 'success', last_check_at: now.toISOString(),
      });
      return { created: 0, skipped: 0 };
    }

    const { leads: rawLeads, method, confidence } = await adaptiveParse(text, contentType, monitor, base44);

    if (rawLeads.length === 0) {
      throw new Error(`No leads extracted (method: ${method})`);
    }

    console.log(`Monitor ${monitor.id} (${monitor.county_name}): ${rawLeads.length} candidates via ${method}`);

    let created = 0, dupes = 0;

    for (const raw of rawLeads) {
      const lead = normalizeLead(raw, monitor);
      if (!isValidLead(lead)) continue;

      const dedupe_hash = makeHash(lead);

      // Fast dedupe check before insert
      const existing = await base44.asServiceRole.entities.SurplusLead.filter({ dedupe_hash });
      if (existing.length > 0) { dupes++; continue; }

      const score = scoreLead(lead, confidence, method);
      const probability = predictML(lead, confidence, method);
      try {
        await base44.asServiceRole.entities.SurplusLead.create({
          ...lead,
          owner_type:         ownerType(lead.owner_name),
          is_fresh:           true,
          status:             'new',
          source_url:         monitor.monitor_url,
          source:             monitor.monitor_url,
          scraped_at:         now.toISOString(),
          dedupe_hash,
          confidence_score:   confidence,
          score,
          probability,
          tag:                tagLead(lead, score),
        });
        created++;
      } catch (e) {
        // Concurrent duplicate — safe ignore
        if (!e.message?.toLowerCase().includes('duplicate') && !e.message?.toLowerCase().includes('unique')) {
          console.warn(`Insert error (${lead.owner_name}):`, e.message);
        }
        dupes++;
      }
    }

    // Mark monitor success — track parse stats and best parser
    const successCount = (monitor.success_count || 0) + 1;
    const parseAttempts = (monitor.parse_attempts || 0) + 1;
    const parseSuccess = (monitor.parse_success || 0) + (rawLeads.length > 0 ? 1 : 0);
    await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
      last_check_status: 'success',
      last_check_at:     now.toISOString(),
      last_success_at:   now.toISOString(),
      fail_count:        0,
      success_count:     successCount,
      content_hash:      contentHash,
      health_score:      successCount * 2,
      last_error:        '',
      parse_attempts:    parseAttempts,
      parse_success:     parseSuccess,
      best_parser:       method !== 'none' ? method : (monitor.best_parser || null),
    });

    return { created, dupes };

  } catch (err) {
    console.error(`Monitor ${monitor.id} (${monitor.county_name}):`, err.message);
    // Track parse attempt even on failure
    const parseAttempts = (monitor.parse_attempts || 0) + 1;
    await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
      parse_attempts: parseAttempts,
    }).catch(() => {});
    await handleFailure(monitor, err, base44, now).catch(() => {});
    return { created: 0, error: err.message };
  }
}

// ─── MAIN ENTRY ───────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date();
    const runStart = Date.now();

    // 1. Cycle stale fresh leads → available
    const oneWeekAgo = new Date(now.getTime() - 7 * 86400000);
    const freshLeads = await base44.asServiceRole.entities.SurplusLead.filter({ is_fresh: true });
    const toExpire = freshLeads.filter(l => new Date(l.created_date) <= oneWeekAgo);
    if (toExpire.length > 0) {
      await Promise.all(
        toExpire.map(l =>
          base44.asServiceRole.entities.SurplusLead.update(l.id, { is_fresh: false, status: 'new' })
        )
      );
      console.log(`Cycled ${toExpire.length} stale leads`);
    }

    // 2. Pull active monitors — skip ones in cooldown (fail_count >= 3 checked within last 3 days)
    const allMonitors = await base44.asServiceRole.entities.CountySourceMonitor.filter({ active: true });
    const monitors = allMonitors.filter(m => {
      if (!m.last_check_at || (m.fail_count || 0) < 3) return true;
      const lastCheck = new Date(m.last_check_at).getTime();
      const cooldownHours = m.fail_count >= 6 ? 168 : 72; // 7 days vs 3 days
      return Date.now() - lastCheck > cooldownHours * 3600000;
    });
    console.log(`Processing ${monitors.length}/${allMonitors.length} monitors (${allMonitors.length - monitors.length} in cooldown, concurrency: ${CONCURRENCY})`);

    // 3. Run with bounded concurrency
    const results = await runWithLimit(
      monitors.map(m => () => processSource(base44, m, now)),
      CONCURRENCY
    );

    const created = results.reduce((s, r) => s + (r?.created || 0), 0);
    const dupes   = results.reduce((s, r) => s + (r?.dupes || 0), 0);
    const errors  = results.filter(r => r?.error).length;
    const duration_ms = Date.now() - runStart;

    console.log(`Done in ${duration_ms}ms — created: ${created}, dupes: ${dupes}, errors: ${errors}`);

    return Response.json({
      success: true,
      cycled: toExpire.length,
      created,
      dupes,
      errors,
      monitors_processed: monitors.length,
      duration_ms,
    });

  } catch (error) {
    console.error('Fatal ingestion error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});