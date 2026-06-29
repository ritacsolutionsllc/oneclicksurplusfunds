import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Generates/refreshes surplus funds lists from the top 10 counties by rank score.
// Invokes the existing ingestion pipeline for each top-tier county monitor.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Allow scheduled (no user) or admin calls only
    let user = null;
    try { user = await base44.auth.me(); } catch (_) {}
    if (user && user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    console.log('[generateSurplusLists] Starting top-10 county list generation…');

    // 1. Fetch top 10 counties by rank
    const topCounties = await base44.asServiceRole.entities.County.list('rank', 10);
    if (!topCounties || topCounties.length === 0) {
      return Response.json({ success: false, message: 'No counties found' });
    }

    console.log(`[generateSurplusLists] Top counties: ${topCounties.map(c => c.slug).join(', ')}`);

    // 2. For each county, find active monitors and mark them for priority run
    let resetCount = 0;
    const results = [];

    for (const county of topCounties) {
      try {
        const monitors = await base44.asServiceRole.entities.CountySourceMonitor.filter({
          county_slug: county.slug,
          active: true,
        });

        if (monitors.length === 0) {
          // Create a default monitor if none exists and county has a list_url
          if (county.list_url) {
            await base44.asServiceRole.entities.CountySourceMonitor.create({
              county_slug:    county.slug,
              county_name:    county.name,
              state:          county.state,
              monitor_url:    county.list_url,
              target_type:    'county_page',
              active:         true,
              check_frequency_hours: 24,
              last_check_status: 'scheduled',
            });
            console.log(`[generateSurplusLists] Created monitor for ${county.name}`);
            resetCount++;
          }
          continue;
        }

        // Reset cooldown on top-county monitors so ingestion runs them next cycle
        for (const monitor of monitors) {
          if (monitor.cooldown_until && new Date(monitor.cooldown_until) > new Date()) {
            await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
              cooldown_until: null,
              last_check_status: 'scheduled',
            });
            resetCount++;
          }
        }

        results.push({ county: county.name, monitors: monitors.length });
      } catch (err) {
        console.warn(`[generateSurplusLists] Error for ${county.slug}: ${err.message}`);
      }
    }

    // 3. Trigger a fresh ingestion run to pull leads for these counties now
    let ingestionResult = null;
    try {
      ingestionResult = await base44.asServiceRole.functions.invoke('fetchFreshSurplusLeads', {});
    } catch (err) {
      console.warn('[generateSurplusLists] Ingestion invoke error:', err.message);
    }

    const summary = {
      success: true,
      triggered_at: new Date().toISOString(),
      top_counties_processed: topCounties.length,
      monitors_reset: resetCount,
      county_results: results,
      ingestion: {
        created: ingestionResult?.created ?? 0,
        dupes: ingestionResult?.dupes ?? 0,
        errors: ingestionResult?.errors ?? 0,
      },
    };

    console.log('[generateSurplusLists] Done:', JSON.stringify(summary));
    return Response.json(summary);

  } catch (error) {
    console.error('[generateSurplusLists] Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});