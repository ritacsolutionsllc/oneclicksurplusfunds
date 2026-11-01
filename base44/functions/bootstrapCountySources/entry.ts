import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Expands the surplus-funds lead supply.
//
// Three bounded passes:
//   A. Counties that already have a known list_url but no monitor → probe and monitor.
//   B. Monitors still marked "unverified" → probe and promote to official when the URL is
//      a government host that really publishes surplus/excess-proceed records.
//   C. Counties with no source at all → ask the LLM (with web context) for the official
//      list page, then validate it the same way before monitoring it.
//
// Nothing is monitored on trust: a URL only becomes an active "official" source after it
// is robots-allowed, reachable, and its content mentions surplus/excess proceeds.
// Non-government hosts (law firms, data vendors) are recorded as unverified and never scraped.

const USER_AGENT = 'SurplusBot/1.2 (county public-records collection)';
const SURPLUS_TERMS = /surplus\s+funds|excess\s+(proceeds|funds|monies)|overbid|unclaimed\s+(funds|proceeds)|tax\s+deed\s+surplus/i;

const MAX_LIST_URL_SOURCES = 15;
const MAX_VERIFICATIONS = 30;
const AI_DISCOVERY_BUDGET = 6;
const CONCURRENCY = 5;
const FETCH_TIMEOUT_MS = 12000;
const PAGE = 2000;
const TARGET_STATES = ['FL', 'GA', 'TX', 'CA', 'OH', 'PA', 'NY', 'NC', 'AZ', 'NV', 'SC', 'TN', 'AL', 'MS', 'OK', 'MO', 'CO'];

const robotsCache = new Map();

function isGovHost(host) {
  return /\.(gov|us)$/i.test(host);
}

async function robotsAllows(url) {
  let u;
  try { u = new URL(url); } catch { return false; }
  if (!robotsCache.has(u.host)) {
    robotsCache.set(u.host, (async () => {
      try {
        const res = await fetch(`${u.protocol}//${u.host}/robots.txt`, {
          headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000),
        });
        if (res.status >= 500) return ['/'];
        if (!res.ok) return [];
        const rules = [];
        let applies = false;
        let prevWasAgent = false;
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
          if (applies && key === 'disallow' && val) rules.push(val);
        }
        return rules;
      } catch (_) {
        return ['/']; // unreachable robots.txt — skip the site rather than hammer it
      }
    })());
  }
  const rules = await robotsCache.get(u.host);
  const path = u.pathname + u.search;
  return !rules.some((p) => path.startsWith(p));
}

// A source is only accepted when it is fetchable and its content actually reads like a
// surplus/excess-proceeds list.
async function probeSource(rawUrl) {
  let u;
  try { u = new URL(rawUrl); } catch { return { ok: false, reason: 'invalid_url' }; }
  if (!/^https?:$/.test(u.protocol)) return { ok: false, reason: 'invalid_protocol' };
  if (!(await robotsAllows(rawUrl))) return { ok: false, reason: 'robots_disallowed' };

  let res;
  try {
    res = await fetch(rawUrl, {
      headers: { 'User-Agent': USER_AGENT, Accept: '*/*' },
      redirect: 'follow',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (_) {
    return { ok: false, reason: 'unreachable' };
  }
  if (!res.ok) return { ok: false, reason: `http_${res.status}` };

  const type = (res.headers.get('content-type') || '').toLowerCase();
  let text = '';
  try {
    const buf = new Uint8Array(await res.arrayBuffer()).slice(0, 1_500_000);
    text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
  } catch (_) {
    return { ok: false, reason: 'unreadable' };
  }

  const pathHit = SURPLUS_TERMS.test(decodeURIComponent(u.pathname + u.search));
  if (!SURPLUS_TERMS.test(text) && !pathHit) return { ok: false, reason: 'no_surplus_terms' };

  // Formats the ingestion pipeline cannot read: spreadsheets need a per-county column
  // profile and .docx has no parser, so they are not monitored automatically.
  if (/wordprocessingml|spreadsheetml|ms-excel|application\/vnd\.ms-word/.test(type)) {
    return { ok: false, reason: 'unsupported_format' };
  }

  // An HTML page that merely *describes* the process usually has no amounts on it.
  // Real list pages carry the dollar figures the pipeline extracts.
  const isDocument = type.includes('pdf') || type.startsWith('image/');
  if (!isDocument) {
    const amounts = (text.match(/\$\s?\d[\d,]*(?:\.\d{2})?/g) || []).length;
    if (amounts < 3) return { ok: false, reason: 'no_records' };
  }

  const finalHost = (() => { try { return new URL(res.url || rawUrl).host; } catch { return u.host; } })();
  return {
    ok: true,
    reason: isGovHost(finalHost) ? 'official' : 'third_party',
    gov: isGovHost(finalHost),
    targetType: isDocument ? 'county_pdf' : 'county_page',
    finalUrl: res.url || rawUrl,
  };
}

async function discoverWithAI(base44, county) {
  try {
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Find the official public list of unclaimed surplus funds / excess proceeds for ${county.name}, ${county.state}.

It is usually published by the county clerk, treasurer, tax collector, or sheriff as a PDF, HTML table, or spreadsheet.
It is NOT: a surplus-property auction, a budget, an annual financial report, a news article, or a private company's lead list.

Return ONLY a URL that appears verbatim in a search result you saw.
Return JSON: { "url": "...", "kind": "pdf|html|sheet|unknown" }`,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: { url: { type: 'string' }, kind: { type: 'string' } },
      },
    });
    const url = String(result?.url || '').trim();
    return /^https?:\/\//i.test(url) ? url : null;
  } catch (err) {
    console.warn(`[bootstrapCountySources] AI discovery failed for ${county.county_slug || county.slug}: ${err?.message || err}`);
    return null;
  }
}

async function mapLimit(items, limit, fn) {
  const out = [];
  const executing = new Set();
  for (const item of items) {
    const p = Promise.resolve().then(() => fn(item))
      .then((r) => out.push(r))
      .catch((e) => out.push({ error: String(e?.message || e) }))
      .finally(() => executing.delete(p));
    executing.add(p);
    if (executing.size >= limit) await Promise.race(executing);
  }
  await Promise.all(executing);
  return out;
}

async function loadAll(entity) {
  const out = [];
  for (let skip = 0; ; skip += PAGE) {
    const rows = await entity.filter({}, '-created_date', PAGE, skip);
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

Deno.serve(async (req) => {
  const started = Date.now();
  try {
    const base44 = createClientFromRequest(req);

    let user = null;
    try { user = await base44.auth.me(); } catch (_) { /* scheduled run */ }
    if (user && user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const svc = base44.asServiceRole;
    const nowIso = new Date().toISOString();

    const [counties, monitors] = await Promise.all([
      loadAll(svc.entities.County),
      loadAll(svc.entities.CountySourceMonitor),
    ]);

    const monitoredSlugs = new Set(monitors.map((m) => m.county_slug));
    const summary = {
      started_at: nowIso,
      counties_total: counties.length,
      monitors_before: monitors.length,
      created: 0,
      promoted: 0,
      rejected: 0,
      ai_attempts: 0,
      ai_found: 0,
      errors: 0,
      samples: [],
    };

    function monitorPayload(county, probe) {
      return {
        county_slug: county.slug,
        county_name: county.name,
        state: county.state,
        monitor_url: probe.finalUrl,
        target_type: probe.targetType,
        active: true,
        check_frequency_hours: 24,
        last_check_status: 'scheduled',
        authority: probe.gov ? 'official' : 'unverified',
        verified_at: probe.gov ? nowIso : null,
        verification_source: probe.gov ? 'probe: government host publishing surplus records' : null,
        notes: probe.gov ? 'Discovered by source bootstrap' : 'Third-party host — needs manual review before scraping',
      };
    }

    // ── Pass A: counties with a known list_url and no monitor ──────────────────
    const passA = counties.filter((c) => c.list_url && !monitoredSlugs.has(c.slug)).slice(0, MAX_LIST_URL_SOURCES);
    const passAResults = await mapLimit(passA, CONCURRENCY, async (county) => {
      const probe = await probeSource(county.list_url);
      if (!probe.ok) return { county, reason: probe.reason };
      try {
        await svc.entities.CountySourceMonitor.create(monitorPayload(county, probe));
        monitoredSlugs.add(county.slug);
        return { county, created: true, gov: probe.gov };
      } catch (e) {
        return { county, reason: String(e?.message || e) };
      }
    });
    for (const r of passAResults) {
      if (r?.created) {
        summary.created++;
        if (r.gov && summary.samples.length < 5) summary.samples.push(`${r.county.slug} (new source)`);
      } else if (r?.county) {
        summary.rejected++;
        console.log(`[bootstrapCountySources] list_url rejected ${r.county.slug}: ${r.reason}`);
      }
    }

    // ── Pass B: verify monitors that are still unverified / unofficial ─────────
    const passB = monitors
      .filter((m) => m.active && m.authority !== 'official' && m.monitor_url)
      .filter((m) => isGovHost((() => { try { return new URL(m.monitor_url).host; } catch { return ''; } })()))
      .slice(0, MAX_VERIFICATIONS);
    const passBResults = await mapLimit(passB, CONCURRENCY, async (monitor) => {
      const probe = await probeSource(monitor.monitor_url);
      if (!probe.ok || !probe.gov) return { monitor, reason: probe.reason || 'not_official' };
      try {
        await svc.entities.CountySourceMonitor.update(monitor.id, {
          authority: 'official',
          verified_at: nowIso,
          verification_source: 'probe: government host publishing surplus records',
          notes: `${monitor.notes ? monitor.notes + ' · ' : ''}Verified by source bootstrap`,
        });
        return { monitor, promoted: true };
      } catch (e) {
        return { monitor, reason: String(e?.message || e) };
      }
    });
    for (const r of passBResults) {
      if (r?.promoted) {
        summary.promoted++;
        if (summary.samples.length < 8) summary.samples.push(`${r.monitor.county_slug} (verified)`);
      } else if (r?.monitor) {
        console.log(`[bootstrapCountySources] not promoted ${r.monitor.county_slug}: ${r.reason}`);
      }
    }

    // ── Pass C: discover sources for the biggest uncovered counties ────────────
    const uncovered = counties
      .filter((c) => !monitoredSlugs.has(c.slug) && !c.list_url)
      .sort((a, b) => {
        const ai = TARGET_STATES.indexOf(a.state);
        const bi = TARGET_STATES.indexOf(b.state);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      })
      .slice(0, AI_DISCOVERY_BUDGET);

    for (const county of uncovered) {
      summary.ai_attempts++;
      const url = await discoverWithAI(base44, county);
      if (!url) continue;
      const probe = await probeSource(url);
      if (!probe.ok) {
        console.log(`[bootstrapCountySources] AI candidate rejected ${county.slug}: ${probe.reason} (${url})`);
        continue;
      }
      try {
        await svc.entities.CountySourceMonitor.create(monitorPayload(county, probe));
        monitoredSlugs.add(county.slug);
        summary.ai_found++;
        summary.created++;
        if (summary.samples.length < 10) summary.samples.push(`${county.slug} (discovered)`);
      } catch (e) {
        summary.errors++;
        console.warn(`[bootstrapCountySources] create failed ${county.slug}: ${e?.message || e}`);
      }
    }

    summary.monitors_after = summary.monitors_before + summary.created;
    summary.duration_ms = Date.now() - started;

    console.log('[bootstrapCountySources] Done:', JSON.stringify({
      created: summary.created, promoted: summary.promoted, rejected: summary.rejected,
      ai_found: summary.ai_found, duration_ms: summary.duration_ms,
    }));

    return Response.json({ success: true, ...summary });
  } catch (error) {
    console.error('[bootstrapCountySources] Fatal:', error?.message || error);
    return Response.json({ error: String(error?.message || error) }, { status: 500 });
  }
});