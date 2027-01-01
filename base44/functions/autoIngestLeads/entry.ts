import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { schedulerGate } from '../../shared/throttle.ts';

// Lightweight scheduled wrapper — delegates all heavy lifting to fetchFreshSurplusLeads.
// This function is triggered by the automation scheduler; it authenticates as service role,
// invokes the ingestion pipeline, and returns a summary.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Require admin or service-level invocation
    let user = null;
    try {
      user = await base44.auth.me();
    } catch (_) { /* automation/service invocation — no user token */ }

    if (user && user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!user && !(await schedulerGate(base44, 'autoIngestLeads', 5 * 3600 * 1000))) {
      return Response.json({ skipped: true, reason: 'too_soon' }, { status: 429 });
    }

    console.log('[autoIngestLeads] Starting automated lead ingestion run…');

    // Delegate to the full ingestion pipeline
    const response = await base44.asServiceRole.functions.invoke('fetchFreshSurplusLeads', {});
    const result = response?.data ?? response;

    const summary = {
      success: true,
      triggered_at: new Date().toISOString(),
      created: result?.created ?? 0,
      dupes: result?.dupes ?? 0,
      cycled: result?.cycled ?? 0,
      monitors_processed: result?.monitors_processed ?? 0,
      errors: result?.errors ?? 0,
      duration_ms: result?.duration_ms ?? null,
    };

    console.log('[autoIngestLeads] Done:', JSON.stringify(summary));
    return Response.json(summary);

  } catch (error) {
    console.error('[autoIngestLeads] Fatal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});