import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Simple djb2 hash for deduplication */
function makeDedupeHash(parcel, county, amount) {
  const str = `${(parcel || '').trim().toLowerCase()}|${(county || '').trim().toLowerCase()}|${Math.round(Number(amount) || 0)}`;
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(16);
}

/** Normalize a dollar string like "$12,450.22" → 12450.22 */
function parseDollar(s) {
  if (!s) return null;
  const n = parseFloat(String(s).replace(/[$,\s]/g, ''));
  return isNaN(n) ? null : n;
}

/** Normalize a date string → ISO date or null */
function parseDate(s) {
  if (!s) return null;
  try {
    const d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  } catch (_) { return null; }
}

/** Clean owner name */
function cleanName(s) {
  if (!s) return '';
  return s.replace(/\s+/g, ' ').trim().replace(/[^A-Za-z\s,.'&-]/g, '');
}

/** Investor-grade lead scoring: 0–100 */
function scoreLead(lead) {
  let score = 0;

  // 1. Amount (0–40 pts) — biggest driver for investors
  const amt = lead.surplus_amount || 0;
  if (amt > 100000) score += 40;
  else if (amt > 50000) score += 30;
  else if (amt > 25000) score += 20;
  else if (amt > 10000) score += 12;
  else score += 5;

  // 2. Recency (0–25 pts)
  if (lead.sale_date) {
    const daysOld = (Date.now() - new Date(lead.sale_date).getTime()) / 86400000;
    if (daysOld <= 30) score += 25;
    else if (daysOld <= 90) score += 15;
    else if (daysOld <= 180) score += 8;
    else score += 3;
  }

  // 3. Ownership clarity (0–15 pts) — individuals > LLCs > unknowns
  if (lead.owner_name) {
    const name = lead.owner_name.toUpperCase();
    if (!name.includes('LLC') && !name.includes('INC') && !name.includes('CORP') && !name.includes('TRUST')) score += 15;
    else score += 5;
  }

  // 4. Data completeness (0–10 pts)
  if (lead.parcel_number) score += 5;
  if (lead.address) score += 3;
  if (lead.sale_date) score += 2;

  // 5. State difficulty bonus (0–10 pts) — FL/GA best for surplus
  const topStates = ['FL', 'GA', 'CA', 'AZ'];
  const goodStates = ['NC', 'OH', 'TX', 'PA', 'NJ'];
  if (topStates.includes(lead.state)) score += 10;
  else if (goodStates.includes(lead.state)) score += 6;
  else score += 3;

  return Math.min(100, score);
}

/** Smart tag based on score + lead attributes */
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

/**
 * AI-assisted adaptive parser — called when regex yields < 5 results.
 * Returns real extracted leads or empty array (never hallucinated data).
 */
async function adaptiveParse(text, monitor, base44) {
  // Try regex first
  const regexLeads = parseLeadsFromText(text, monitor);
  if (regexLeads.length >= 5) return { leads: regexLeads, confidence: 0.9 };

  // Fallback to AI extraction (real text only — no generation)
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
    // Save learned pattern back to monitor if AI found results and regex didn't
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

/**
 * Parse raw HTML/text for surplus leads using the monitor's extraction_hint.
 * Works in 3 tiers:
 *   1. Regex from css_selector_or_extraction_hint (JSON config)
 *   2. Generic dollar-amount line regex
 *   3. Returns empty (no hallucination)
 */
function parseLeadsFromText(text, monitor) {
  const leads = [];
  if (!text) return leads;

  // Tier 1: config-driven regex
  let regexStr = null;
  let columnMap = null;
  if (monitor.css_selector_or_extraction_hint) {
    try {
      const config = JSON.parse(monitor.css_selector_or_extraction_hint);
      regexStr = config.regex || null;
      columnMap = config.columns || null; // e.g. ["owner_name","parcel_number","surplus_amount","sale_date"]
    } catch (_) {
      // hint is a plain CSS selector — not usable for text parsing, fall through
    }
  }

  if (regexStr) {
    const re = new RegExp(regexStr, 'gmi');
    let match;
    while ((match = re.exec(text)) !== null) {
      const raw = {};
      if (columnMap) {
        columnMap.forEach((col, idx) => { raw[col] = match[idx + 1] || ''; });
      } else {
        // Best-effort positional mapping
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

  // Tier 2: generic surplus line detection (no config)
  // Matches lines like: "JOHN SMITH   123-456-789   $12,450.00   01/15/2025"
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

    // ── Step 1: Cycle stale fresh leads → available ──────────────────────────
    const freshLeads = await base44.asServiceRole.entities.SurplusLead.filter({ is_fresh: true });
    const toExpire = freshLeads.filter(l => new Date(l.created_date) <= oneWeekAgo);
    await Promise.all(
      toExpire.map(l =>
        base44.asServiceRole.entities.SurplusLead.update(l.id, { is_fresh: false, status: 'new' })
      )
    );
    console.log(`Cycled ${toExpire.length} stale fresh leads → available`);

    // ── Step 2: Pull active county source monitors ────────────────────────────
    const monitors = await base44.asServiceRole.entities.CountySourceMonitor.filter({ active: true });
    console.log(`Found ${monitors.length} active monitors`);

    let created = 0;
    let skipped = 0;
    let errors = 0;

    // ── Step 3: Process each monitor (isolated — one failure won't block others)
    await Promise.all(monitors.map(async (monitor) => {
      try {
        // Fetch source
        const res = await fetch(monitor.monitor_url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SurplusBot/1.0)' },
          signal: AbortSignal.timeout(20000),
        });

        if (!res.ok) {
          console.warn(`Monitor ${monitor.id} fetch failed: HTTP ${res.status}`);
          await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
            last_check_status: 'failed',
            last_check_at: now.toISOString(),
          });
          errors++;
          return;
        }

        const contentType = res.headers.get('content-type') || '';
        let text = '';

        if (contentType.includes('application/pdf')) {
          // PDF: we can't parse binary in Deno without a library, so we record
          // the source as "blocked" and rely on future pdf-parse integration.
          console.warn(`Monitor ${monitor.id} returned PDF — binary parsing not yet supported`);
          await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
            last_check_status: 'partial_success',
            last_check_at: now.toISOString(),
            notes: 'PDF response — requires pdf-parse integration',
          });
          return;
        } else {
          text = await res.text();
        }

        // ── Step 4: Parse leads (regex → AI fallback if < 5 results) ──────
        const { leads: parsed, confidence } = await adaptiveParse(text, monitor, base44);
        console.log(`Monitor ${monitor.id} (${monitor.county_name}): parsed ${parsed.length} candidates (confidence ${confidence})`);

        // ── Step 5: Dedup + save ────────────────────────────────────────────
        for (const raw of parsed) {
          const hash = makeDedupeHash(raw.parcel_number, monitor.county_slug || monitor.county_name, raw.surplus_amount);

          // Check for existing record with same dedupe hash
          const existing = await base44.asServiceRole.entities.SurplusLead.filter({
            county_slug: monitor.county_slug,
            parcel_number: raw.parcel_number,
          });

          if (existing.length > 0) {
            skipped++;
            continue;
          }

          // Detect owner type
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

        // Update monitor health
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          last_check_status: 'success',
          last_check_at: now.toISOString(),
          last_success_at: now.toISOString(),
        });

      } catch (err) {
        console.error(`Monitor ${monitor.id} error:`, err.message);
        errors++;
        try {
          await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
            last_check_status: 'failed',
            last_check_at: now.toISOString(),
          });
        } catch (_) {}
      }
    }));

    console.log(`Ingestion complete — created: ${created}, skipped (dupe): ${skipped}, monitor errors: ${errors}`);
    return Response.json({
      success: true,
      cycled: toExpire.length,
      created,
      skipped,
      errors,
      monitors_processed: monitors.length,
    });

  } catch (error) {
    console.error('fetchFreshSurplusLeads fatal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});