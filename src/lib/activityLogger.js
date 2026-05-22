import { base44 } from '@/api/base44Client';

/**
 * Log a single timeline activity on a claim.
 * Fire-and-forget: never blocks UI on failure.
 */
export async function logActivity({
  claim_id,
  activity_type,
  summary,
  body,
  meta,
  contact_id,
  actor_email,
  actor_name,
}) {
  if (!claim_id || !activity_type) return null;
  try {
    return await base44.entities.Activity.create({
      claim_id,
      activity_type,
      summary: summary || '',
      body: body || '',
      meta: meta || {},
      contact_id: contact_id || null,
      actor_email: actor_email || null,
      actor_name: actor_name || null,
      happened_at: new Date().toISOString(),
      description: summary ? String(summary).slice(0, 1000) : '',
    });
  } catch (e) {
    // Activity logging should never break a user action.
    console.warn('[activityLogger] failed', e);
    return null;
  }
}