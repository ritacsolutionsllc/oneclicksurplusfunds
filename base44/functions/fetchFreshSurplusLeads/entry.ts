import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeDedupeHash(parcel, county, amount) {
  const str = `${(parcel || '').trim().toLowerCase()}|${(county || '').trim().toLowerCase()}|${Math.round(Number(amount) || 0)}`;
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(16);
}

function parseDollar(s) {
  if (!s) return null;
  const n = parseFloat(String(s).replace(/[$,\s]/g, ''));
  return isNaN(n) ? null : n;
}

function parseDate(s) {
  if (!s) return null;
  try {
    const d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  } catch (_) { return null; }
}

function cleanName(s) {
  if (!s) return '';
  return s.replace(/\s+/g, ' ').trim().replace(/[^A-Za-z\s,.'&-]/g, '');
}

/** Simple djb2 content hash for change detection */
function hashContent(text) {
  let h = 5381;
  const sample = text.slice(0, 4000); // hash first 4k chars for speed
  for (let i = 0; i < sample.length; i++) h = ((h << 5) + h) ^ sample.charCodeAt(i);
  return (h >>> 0).toString(16);
}

/** Compute health score: success_count*2 - fail_count*5 */
function calcHealthScore(monitor) {
  const s = (monitor.success_count || 0) * 2;
  const f = (monitor.fail_count || 0) * 5;
  return s - f;
}

function scoreLead(lead) {
  let score = 0;
  const amt = lead.surplus_amount || 0;
  if (amt > 100000) score += 40;
  else if (amt > 50000) score += 30;
  else if (amt > 25000) score += 20;
  else if (amt > 10000) score += 12;
  else score += 5;

  if (lead.sale_date) {
    const daysOld = (Date.now() - new Date(lead.sale_date).getTime()) / 86400000;
    if (daysOld <= 30) score += 25;
    else if (daysOld <= 90) score += 15;
    else if (daysOld <= 180) score += 8;
    else score += 3;
  }

  if (lead.owner_name) {
    const name = lead.owner_name.toUpperCase();
    if (!name.includes('LLC') && !name.includes('INC') && !name.includes('CORP') && !name.includes('TRUST')) score += 15;
    else score += 5;
  }

  if (lead.parcel_number) score += 5;
  if (lead.address) score += 3;
  if (lead.sale_date) score += 2;

  const topStates = ['FL', 'GA', 'CA', 'AZ'];
  const goodStates = ['NC', 'OH', 'TX', 'PA', 'NJ'];
  if (topStates.includes(lead.state)) score += 10;
  else if (goodStates.includes(lead.state)) score += 6;
  else score += 3;

  return Math.min(100, score);
}

function tagLead(lead, score) {
  const amt = lead.surplus_amount || 0;
  const daysOld = lead.sale_date
    ? (Date.now() - new Date(lead.sale_date).getTime()) / 86400000
    : 999;
  if (score >= 80) return 'high_probability';
  if (amt >= 50000) return 'high_value';
  if (daysOld <= 30) return 'fresh';
  if (['FL', 'GA'].includes(lead.state)) return 'easy_claim';
  return 'standard';
}

/** Discover PDF / surplus links on a page */
async function discoverSurplusLinks(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SurplusBot/1.0)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const found = [];
    // Find href attributes pointing to PDF or surplus/excess/tax-sale pages
    const hrefRe = /href=["']([^"']+)["']/gi;
    let m;
    while ((m = hrefRe.exec(html)) !== null) {
      const href = m[1];
      const lower = href.toLowerCase();
      if (lower.includes('.pdf') || lower.includes('surplus') || lower.includes('excess') || lower.includes('tax-sale') || lower.includes('taxsale')) {
        try {
          found.push(new URL(href, url).href);
        } catch (_) {}
      }
    }
    return [...new Set(found)].slice(0, 10);
  } catch (_) {
    return [];
  }
}

/** AI-assisted source recovery: find a new URL for a broken county source */
async function aiFindNewSource(monitor, base44) {
  try {
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Find the current official URL for surplus funds, excess proceeds, or tax sale information for ${monitor.county_name} County, ${monitor.state}. Return only the most likely working URL as a plain string, nothing else.`,
    });
    const url = typeof result === 'string' ? result.trim() : '';
    if (url.startsWith('http')) return url;
    return null;
  } catch (_) {
    return null;
  }
}

/** Self-healing failure handler */
async function handleFailure(monitor, err, base44, now) {
  const failCount = (monitor.fail_count || 0) + 1;
  const health = calcHealthScore({ ...monitor, fail_count: failCount });
  const shouldDisable = health < -10;

  console.warn(`Monitor ${monitor.id} (${monitor.county_name}) failed (count: ${failCount}): ${err.message}`);

  // Step 1: Try discovering new links from the main page
  const discovered = await discoverSurplusLinks(monitor.monitor_url);
  for (const link of discovered) {
    try {
      const testRes = await fetch(link, { signal: AbortSignal.timeout(10000) });
      if (testRes.ok) {
        // Found a working alternate URL — auto-fix
        console.log(`Self-heal: Monitor ${monitor.id} → new URL found: ${link}`);
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          monitor_url: link,
          fail_count: 0,
          last_check_status: 'partial_success',
          last_check_at: now.toISOString(),
          notes: `Auto-healed on ${now.toISOString().split('T')[0]} → ${link}`,
        });
        return;
      }
    } catch (_) {}
  }

  // Step 2: AI recovery (last resort, only after 3+ failures)
  if (failCount >= 3) {
    const newUrl = await aiFindNewSource(monitor, base44);
    if (newUrl && newUrl !== monitor.monitor_url) {
      console.log(`AI-heal: Monitor ${monitor.id} → AI suggested: ${newUrl}`);
      await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
        monitor_url: newUrl,
        fail_count: Math.max(0, failCount - 2), // partial credit for healing
        last_check_status: 'partial_success',
        last_check_at: now.toISOString(),
        notes: `AI-recovered URL on ${now.toISOString().split('T')[0]}`,
      });
      return;
    }
  }

  // Step 3: Mark degraded (or disable if too many failures)
  await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
    fail_count: failCount,
    last_check_status: 'failed',
    last_check_at: now.toISOString(),
    active: shouldDisable ? false : monitor.active,
    notes: shouldDisable
      ? `Auto-disabled: health score ${health} (${failCount} failures)`
      : `Failure #${failCount}: ${err.message.slice(0, 200)}`,
  });

  if (shouldDisable) {
    console.warn(`Monitor ${monitor.id} auto-disabled (health: ${health})`);
  }
}

async function adaptiveParse(text, monitor, base44) {
  const regexLeads = parseLeadsFromText(text, monitor);
  if (regexLeads.length >= 5) return { leads: regexLeads, confidence: 0.9 };

  try {
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Extract surplus funds or foreclosure sale records from this government document text.
Return ONLY records that are explicitly present in the text — do not generate or infer any data.
Each record must have at minimum an owner name and a dollar amount.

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
                owner_name: { type: 'string' },
                parcel_number: { type: 'string' },
                surplus_amount: { type: 'number' },
                sale_date: { type: 'string' },
                address: { type: 'string' },
              }
            }
          }
        }
      }
    });
    const aiLeads = (result?.leads || []).filter(l => l.owner_name && l.surplus_amount > 0);
    if (aiLeads.length > 0 && regexLeads.length === 0) {
      try {
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          notes: `AI extracted ${aiLeads.length} leads on ${new Date().toISOString().split('T')[0]}`,
        });
      } catch (_) {}
    }
    return { leads: aiLeads, confidence: 0.7 };
  } catch (err) {
    console.warn(`AI fallback failed for monitor ${monitor.id}:`, err.message);
    return { leads: regexLeads, confidence: 0.6 };
  }
}

function parseLeadsFromText(text, monitor) {
  const leads = [];
  if (!text) return leads;

  let regexStr = null;
  let columnMap = null;
  if (monitor.css_selector_or_extraction_hint) {
    try {
      const config = JSON.parse(monitor.css_selector_or_extraction_hint);
      regexStr = config.regex || null;
      columnMap = config.columns || null;
    } catch (_) {}
  }

  if (regexStr) {
    const re = new RegExp(regexStr, 'gmi');
    let match;
    while ((match = re.exec(text)) !== null) {
      const raw = {};
      if (columnMap) {
        columnMap.forEach((col, idx) => { raw[col] = match[idx + 1] || ''; });
      } else {
        raw.owner_name = match[1] || '';
        raw.parcel_number = match[2] || '';
        raw.surplus_amount = match[3] || '';
        raw.sale_date = match[4] || '';
      }
      const amt = parseDollar(raw.surplus_amount);
      if (!amt || amt < 100) continue;
      leads.push({
        owner_name: cleanName(raw.owner_name),
        parcel_number: (raw.parcel_number || '').trim(),
        surplus_amount: amt,
        sale_date: parseDate(raw.sale_date),
        address: (raw.address || '').trim(),
      });
    }
    return leads;
  }

  const genericRe = /([A-Z][A-Z\s,.'&-]{4,50})\s+([\dA-Z-]{5,25})\s+\$?([\d,]+\.\d{2})(?:\s+([\d/\-]+))?/gm;
  let m;
  while ((m = genericRe.exec(text)) !== null) {
    const amt = parseDollar(m[3]);
    if (!amt || amt < 500) continue;
    leads.push({
      owner_name: cleanName(m[1]),
      parcel_number: m[2].trim(),
      surplus_amount: amt,
      sale_date: parseDate(m[4] || null),
      address: '',
    });
  }

  return leads;
}

// ─── Main Handler ────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 86400000);

    // Step 1: Cycle stale fresh leads
    const freshLeads = await base44.asServiceRole.entities.SurplusLead.filter({ is_fresh: true });
    const toExpire = freshLeads.filter(l => new Date(l.created_date) <= oneWeekAgo);
    await Promise.all(
      toExpire.map(l =>
        base44.asServiceRole.entities.SurplusLead.update(l.id, { is_fresh: false, status: 'new' })
      )
    );
    console.log(`Cycled ${toExpire.length} stale fresh leads → available`);

    // Step 2: Pull active monitors
    const monitors = await base44.asServiceRole.entities.CountySourceMonitor.filter({ active: true });
    console.log(`Found ${monitors.length} active monitors`);

    let created = 0;
    let skipped = 0;
    let healed = 0;
    let errors = 0;

    // Step 3: Process each monitor
    await Promise.all(monitors.map(async (monitor) => {
      try {
        const res = await fetch(monitor.monitor_url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SurplusBot/1.0)' },
          signal: AbortSignal.timeout(20000),
        });

        if (!res.ok) {
          await handleFailure(monitor, new Error(`HTTP ${res.status}`), base44, now);
          errors++;
          return;
        }

        const contentType = res.headers.get('content-type') || '';
        let text = '';

        if (contentType.includes('application/pdf')) {
          await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
            last_check_status: 'partial_success',
            last_check_at: now.toISOString(),
            notes: 'PDF response — binary parsing requires pdf-parse integration',
          });
          return;
        } else {
          text = await res.text();
        }

        // Content change detection
        const contentHash = hashContent(text);
        if (contentHash === monitor.content_hash) {
          console.log(`Monitor ${monitor.id} (${monitor.county_name}): no content change`);
          await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
            last_check_status: 'success',
            last_check_at: now.toISOString(),
          });
          return;
        }

        // Parse leads
        const { leads: parsed, confidence } = await adaptiveParse(text, monitor, base44);
        console.log(`Monitor ${monitor.id} (${monitor.county_name}): parsed ${parsed.length} candidates (confidence ${confidence})`);

        if (parsed.length < 2) {
          await handleFailure(monitor, new Error(`Low extraction: only ${parsed.length} leads found`), base44, now);
          errors++;
          return;
        }

        // Dedup + save
        for (const raw of parsed) {
          const hash = makeDedupeHash(raw.parcel_number, monitor.county_slug || monitor.county_name, raw.surplus_amount);

          const existing = await base44.asServiceRole.entities.SurplusLead.filter({
            county_slug: monitor.county_slug,
            parcel_number: raw.parcel_number,
          });

          if (existing.length > 0) {
            skipped++;
            continue;
          }

          const nameUpper = (raw.owner_name || '').toUpperCase();
          const ownerType = nameUpper.includes('LLC') ? 'llc'
            : nameUpper.includes('TRUST') ? 'trust'
            : nameUpper.includes('ESTATE') ? 'estate'
            : nameUpper.includes('INC') || nameUpper.includes('CORP') ? 'corporation'
            : raw.owner_name ? 'individual' : 'unknown';

          const baseScore = scoreLead({ ...raw, state: monitor.state });
          const lead = {
            ...raw,
            county_slug: monitor.county_slug || '',
            county_name: monitor.county_name || '',
            state: monitor.state || '',
            owner_type: ownerType,
            is_fresh: true,
            status: 'new',
            source_url: monitor.monitor_url,
            source: monitor.monitor_url,
            scraped_at: now.toISOString(),
            dedupe_hash: hash,
            confidence_score: confidence,
            score: baseScore,
            tag: tagLead({ ...raw, state: monitor.state }, baseScore),
          };

          await base44.asServiceRole.entities.SurplusLead.create(lead);
          created++;
        }

        // Update monitor: success + health + content hash
        const successCount = (monitor.success_count || 0) + 1;
        const health = calcHealthScore({ ...monitor, success_count: successCount });
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          last_check_status: 'success',
          last_check_at: now.toISOString(),
          last_success_at: now.toISOString(),
          fail_count: 0,
          success_count: successCount,
          content_hash: contentHash,
          health_score: health,
        });

      } catch (err) {
        console.error(`Monitor ${monitor.id} error:`, err.message);
        await handleFailure(monitor, err, base44, now).catch(() => {});
        errors++;
      }
    }));

    console.log(`Ingestion complete — created: ${created}, skipped (dupe): ${skipped}, healed: ${healed}, monitor errors: ${errors}`);
    return Response.json({
      success: true,
      cycled: toExpire.length,
      created,
      skipped,
      healed,
      errors,
      monitors_processed: monitors.length,
    });

  } catch (error) {
    console.error('fetchFreshSurplusLeads fatal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});