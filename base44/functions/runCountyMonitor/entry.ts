import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Derive change type by comparing two snapshots
function classifyChange(prev, curr) {
  if (!prev) return 'no_change';
  if (curr.access_status === 'broken') return 'broken_link';
  if (curr.final_url && prev.final_url && curr.final_url !== prev.final_url) return 'redirect_change';
  if (curr.access_status === 'redirected' && prev.access_status !== 'redirected') return 'redirect_change';
  if (curr.raw_file_hash && prev.raw_file_hash && curr.raw_file_hash !== prev.raw_file_hash) {
    if (curr.revision_text_found && curr.revision_text_found !== prev.revision_text_found) return 'revision_change';
    return 'checksum_change';
  }
  if (curr.revision_text_found && prev.revision_text_found && curr.revision_text_found !== prev.revision_text_found) return 'revision_change';
  if (curr.extracted_text_hash && prev.extracted_text_hash && curr.extracted_text_hash !== prev.extracted_text_hash) return 'text_change';
  if (curr.access_status !== prev.access_status) return 'access_change';
  return 'no_change';
}

function getSeverity(changeType) {
  if (changeType === 'broken_link') return 'critical';
  if (['revision_change', 'checksum_change', 'content_drift'].includes(changeType)) return 'high';
  if (['text_change', 'structural_change', 'access_change'].includes(changeType)) return 'medium';
  if (['link_change', 'redirect_change'].includes(changeType)) return 'low';
  return 'info';
}

function getAutoTaskTypes(changeType) {
  switch (changeType) {
    case 'broken_link': return ['broken_link_repair'];
    case 'revision_change': return ['form_reverification', 'mapper_retest'];
    case 'checksum_change': return ['mapper_retest', 'form_reverification'];
    case 'content_drift': return ['rule_revalidation'];
    case 'text_change': return ['rule_revalidation'];
    case 'redirect_change': return ['source_review'];
    case 'access_change': return ['source_review'];
    case 'link_change': return ['source_review'];
    case 'structural_change': return ['rule_revalidation', 'source_review'];
    default: return [];
  }
}

async function fetchAndSnapshot(monitor, base44) {
  const url = monitor.monitor_url;
  let http_status = 0;
  let access_status = 'unknown';
  let final_url = url;
  let page_title = '';
  let extracted_content_snippet = '';
  let raw_file_hash = null;
  let revision_text_found = null;

  try {
    const resp = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OneClickSurplusFunds/1.0)' },
      signal: AbortSignal.timeout(15000),
    });
    http_status = resp.status;
    final_url = resp.url || url;

    if (resp.status >= 400) {
      access_status = 'broken';
    } else if (resp.url !== url) {
      access_status = 'redirected';
    } else {
      access_status = 'accessible';
    }

    const contentType = resp.headers.get('content-type') || '';
    const body = await resp.text();

    if (contentType.includes('pdf') || url.endsWith('.pdf')) {
      // For PDFs: hash raw bytes treated as text
      raw_file_hash = await hashString(body.slice(0, 5000));
      revision_text_found = extractRevisionFromText(body);
    } else {
      // For HTML: extract relevant text
      const stripped = stripHtml(body);
      const relevant = applyExtractionHint(stripped, monitor.css_selector_or_extraction_hint);
      extracted_content_snippet = relevant.slice(0, 2000);
      revision_text_found = extractRevisionFromText(relevant);
    }
  } catch (err) {
    access_status = 'broken';
    http_status = 0;
    console.error(`Monitor fetch failed for ${url}:`, err.message);
  }

  // Simple text hash
  const extracted_text_hash = await hashString(extracted_content_snippet || '');

  return {
    monitor_id: monitor.id,
    fetched_at: new Date().toISOString(),
    final_url,
    http_status,
    page_title,
    extracted_text_hash,
    raw_file_hash,
    revision_text_found,
    visible_link_list_json: null,
    extracted_content_snippet,
    access_status,
  };
}

function stripHtml(html) {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 10000);
}

function applyExtractionHint(text, hint) {
  if (!hint) return text;
  // Simple keyword: try to find a window around the hint keyword
  const idx = text.toLowerCase().indexOf(hint.toLowerCase());
  if (idx >= 0) {
    return text.slice(Math.max(0, idx - 200), idx + 2000);
  }
  return text;
}

function extractRevisionFromText(text) {
  const patterns = [
    /(?:rev(?:ised?)?|revision|updated?|effective)[:\s]+(\w+\s+\d{4})/i,
    /(\w+\s+\d{4})\s+(?:rev(?:ision)?|edition)/i,
    /\b(\d{1,2}[\/\-]\d{4}|\d{4}[\/\-]\d{1,2})\b/,
    /(?:form\s+)?([A-Z]{1,5}-\d+\s+\(\d{2}\/\d{2,4}\))/,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return m[1] || m[0];
  }
  return null;
}

async function hashString(str) {
  const encoded = new TextEncoder().encode(str || '');
  const hashBuf = await crypto.subtle.digest('SHA-256', encoded);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return hashArr.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Admin only' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const monitorId = body.monitor_id || null;

    // Load monitors to run
    const monitors = monitorId
      ? [await base44.asServiceRole.entities.CountySourceMonitor.filter({ id: monitorId }).then(r => r[0])].filter(Boolean)
      : await base44.asServiceRole.entities.CountySourceMonitor.filter({ active: true });

    console.log(`Running ${monitors.length} monitor(s)`);
    const results = [];

    for (const monitor of monitors) {
      try {
        // Mark as running
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          last_check_at: new Date().toISOString(),
          last_check_status: 'running',
        });

        // Fetch new snapshot
        const newSnap = await fetchAndSnapshot(monitor, base44);
        const savedSnap = await base44.asServiceRole.entities.CountySourceSnapshot.create(newSnap);

        // Load previous snapshot for comparison
        const prevSnaps = await base44.asServiceRole.entities.CountySourceSnapshot.filter({ monitor_id: monitor.id });
        const prevSnap = prevSnaps
          .filter(s => s.id !== savedSnap.id)
          .sort((a, b) => new Date(b.fetched_at) - new Date(a.fetched_at))[0] || null;

        const changeType = classifyChange(prevSnap, newSnap);
        const driftSeverity = getSeverity(changeType);
        const taskTypes = getAutoTaskTypes(changeType);
        const isMaterial = changeType !== 'no_change';

        let changeEventId = null;

        if (isMaterial) {
          const diffExcerpt = prevSnap
            ? `Before: ${(prevSnap.extracted_content_snippet || '').slice(0, 300)}\nAfter: ${(newSnap.extracted_content_snippet || '').slice(0, 300)}`
            : '';

          const impacted = [];
          if (['checksum_change', 'revision_change'].includes(changeType)) impacted.push('pdf_mapper', 'packet_generator');
          if (['text_change', 'content_drift'].includes(changeType)) impacted.push('rule_engine');
          if (['broken_link'].includes(changeType)) impacted.push('form_library', 'submission_ops', 'crm');

          const event = await base44.asServiceRole.entities.CountyChangeEvent.create({
            monitor_id: monitor.id,
            county_slug: monitor.county_slug,
            county_name: monitor.county_name,
            county_form_id: monitor.county_form_id || '',
            previous_snapshot_id: prevSnap?.id || '',
            current_snapshot_id: savedSnap.id,
            detected_at: new Date().toISOString(),
            change_type: changeType,
            drift_severity: driftSeverity,
            summary: `${monitor.county_name || monitor.monitor_url}: ${changeType.replace(/_/g, ' ')} detected`,
            diff_excerpt: diffExcerpt,
            impacted_components_json: JSON.stringify(impacted),
            auto_task_created: taskTypes.length > 0,
            reviewed: false,
          });
          changeEventId = event.id;

          // Create sync impact
          if (impacted.length > 0) {
            await base44.asServiceRole.entities.CountySyncImpact.create({
              change_event_id: event.id,
              impacts_rule_engine: impacted.includes('rule_engine'),
              impacts_pdf_mapper: impacted.includes('pdf_mapper'),
              impacts_packet_generator: impacted.includes('packet_generator'),
              impacts_submission_ops: impacted.includes('submission_ops'),
              impacts_claim_crm: impacted.includes('crm'),
              sync_impact_summary: `${changeType} on ${monitor.county_name || monitor.monitor_url}. Impacted: ${impacted.join(', ')}`,
              requires_manual_approval: driftSeverity === 'critical' || driftSeverity === 'high',
            });
          }

          // Auto-create review tasks — deduplicated: skip if an open task of same county+type exists
          const existingTasks = await base44.asServiceRole.entities.CountyReviewTask.filter({
            county_slug: monitor.county_slug,
            status: 'open',
          });
          const existingTypeSet = new Set(existingTasks.map(t => t.task_type));

          for (const taskType of taskTypes) {
            if (existingTypeSet.has(taskType)) {
              console.log(`Skipping duplicate task ${taskType} for ${monitor.county_name} — already open`);
              continue;
            }
            await base44.asServiceRole.entities.CountyReviewTask.create({
              county_slug: monitor.county_slug,
              county_name: monitor.county_name,
              county_form_id: monitor.county_form_id || '',
              change_event_id: event.id,
              task_type: taskType,
              status: 'open',
              priority: driftSeverity === 'critical' ? 'critical' : driftSeverity === 'high' ? 'high' : 'medium',
              summary: `${taskType.replace(/_/g, ' ')} needed — ${monitor.county_name || monitor.monitor_url}`,
              instructions: `Change detected: ${changeType}. Review the form/source and update library records accordingly.`,
              created_by_actor_type: 'monitor_trigger',
            });
          }
        }

        const checkStatus = newSnap.access_status === 'broken' ? 'failed' : 'success';
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, {
          last_check_status: checkStatus,
          last_success_at: checkStatus === 'success' ? new Date().toISOString() : monitor.last_success_at,
        });

        results.push({ monitor_id: monitor.id, county: monitor.county_name, change_type: changeType, severity: driftSeverity, task_count: taskTypes.length });
      } catch (monErr) {
        console.error(`Monitor ${monitor.id} error:`, monErr.message);
        await base44.asServiceRole.entities.CountySourceMonitor.update(monitor.id, { last_check_status: 'failed' }).catch(() => {});
        results.push({ monitor_id: monitor.id, error: monErr.message });
      }
    }

    return Response.json({ ran: results.length, results });
  } catch (err) {
    console.error('runCountyMonitor error:', err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
});