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

/** Score lead: 0–100 */
function scoreLead(lead) {
  let score = 0;
  const amt = lead.surplus_amount || 0;
  score += amt >= 25000 ? 30 : amt >= 10000 ? 20 : amt >= 3000 ? 10 : 5;

  if (lead.sale_date) {
    const daysSince = (Date.now() - new Date(lead.sale_date).getTime()) / 86400000;
    score += daysSince <= 30 ? 25 : daysSince <= 90 ? 15 : daysSince <= 180 ? 8 : 3;
  }

  if (lead.owner_name && lead.owner_name.length > 3) score += 10;
  if (lead.parcel_number) score += 10;
  if (lead.address) score += 5;

  // Boost easy states
  const easyStates = ['CA', 'TX', 'FL', 'GA', 'AZ'];
  if (easyStates.includes(lead.state)) score += 10;

  return Math.min(100, score);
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

        // ── Step 4: Parse leads from response text ──────────────────────────
        const parsed = parseLeadsFromText(text, monitor);
        console.log(`Monitor ${monitor.id} (${monitor.county_name}): parsed ${parsed.length} candidates`);

        // ── Step 5: Dedup + save ────────────────────────────────────────────
        for (const raw of parsed) {
          const hash = makeDedupeHash(raw.parcel_number, monitor.county_slug || monitor.county_name, raw.surplus_amount);

          // Check for existing record with same hash
          const existing = await base44.asServiceRole.entities.SurplusLead.filter({
            county_slug: monitor.county_slug,
            parcel_number: raw.parcel_number,
          });

          if (existing.length > 0) {
            skipped++;
            continue;
          }

          const lead = {
            ...raw,
            county_slug: monitor.county_slug || '',
            county_name: monitor.county_name || '',
            state: monitor.state || '',
            is_fresh: true,
            status: 'new',
            source: monitor.monitor_url,
            score: scoreLead({ ...raw, state: monitor.state }),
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