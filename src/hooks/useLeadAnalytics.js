import { useMemo, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';

/**
 * Centralised lead funnel analytics hook.
 * Fire-and-forget — errors are swallowed so they never break the UI.
 *
 * @param {'fresh_leads'|'lead_finder'} context  which surface is logging
 */
export function useLeadAnalytics(context = 'fresh_leads') {
  const { data: user } = useCurrentUser();

  // Stable session ID for this page load — groups events into one funnel session
  const sessionId = useMemo(() => crypto.randomUUID(), []);

  const track = useCallback(
    /**
     * @param {'view'|'assist_open'|'upgrade_prompt'|'upgrade_click'|'contact_attempt'} eventType
     * @param {{ id?: string; score?: number; probability?: number; tag?: string; is_fresh?: boolean; scraped_at?: string } | null} lead
     * @param {{ position?: number }} [opts]
     */
    (eventType, lead, opts = {}) => {
      if (!user?.id) return; // no-op for unauthenticated

      const isHot = lead?.scraped_at
        ? (Date.now() - new Date(lead.scraped_at).getTime()) < 48 * 3600000
        : null;

      base44.functions.invoke('logLeadInteraction', {
        user_id:     user.id,
        lead_id:     lead?.id || null,
        session_id:  sessionId,
        event_type:  eventType,
        context,
        plan:        user.plan || null,
        score:       lead?.score ?? null,
        probability: lead?.probability ?? null,
        tag:         lead?.tag || null,
        position:    opts.position ?? null,
        is_fresh:    lead?.is_fresh ?? null,
        is_hot:      isHot,
      }).catch(() => {}); // fire-and-forget
    },
    [user, sessionId, context]
  );

  return { track, sessionId };
}