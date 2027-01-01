import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { ENDPOINTS, callEnformion, getDailyQuota, providerHits, todayUTC } from '../../shared/enformion.ts';

// TTL by type — surplus work tolerates moderately stale data
function ttlDays(type) {
  if (type === 'phone' || type === 'email') return 60;
  return 120; // person, address
}

function norm(v) {
  return (v || '').toString().trim().toLowerCase();
}

// Build a stable cache key from normalized input
function buildCacheKey(type, input) {
  if (type === 'person') {
    return `person:${norm(input.first_name)}|${norm(input.last_name)}|${norm(input.city)}|${norm(input.state)}`;
  }
  if (type === 'address') {
    return `address:${norm(input.address)}|${norm(input.city)}|${norm(input.state)}`;
  }
  if (type === 'phone') {
    return `phone:${norm(input.phone).replace(/\D/g, '')}`;
  }
  if (type === 'email') {
    return `email:${norm(input.email)}`;
  }
  return `${type}:unknown`;
}

function isCacheExpired(createdISO, type) {
  if (!createdISO) return true;
  const ageMs = Date.now() - new Date(createdISO).getTime();
  return ageMs > ttlDays(type) * 24 * 60 * 60 * 1000;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      search_type = 'person',
      input = {},
      linked_lead_id = null,
      linked_claim_id = null,
    } = body;

    if (!ENDPOINTS[search_type]) {
      return Response.json({ error: `Invalid search_type: ${search_type}` }, { status: 400 });
    }

    const plan = user.plan || 'free';
    const quota = getDailyQuota(plan);
    const today = todayUTC();

    // --- CACHE LOOKUP (free, no quota consumed) ---
    const cacheKey = buildCacheKey(search_type, input);
    const cacheHits = await base44.asServiceRole.entities.OsintCache.filter({ cache_key: cacheKey });
    const cached = cacheHits[0];
    if (cached && !isCacheExpired(cached.created_date, search_type)) {
      // Bump access metadata; log as a cached search (for audit only, not billed quota)
      await base44.asServiceRole.entities.OsintCache.update(cached.id, {
        last_accessed_at: new Date().toISOString(),
        hit_count: (cached.hit_count || 0) + 1,
      });
      await base44.asServiceRole.entities.OsintSearch.create({
        user_email: user.email,
        search_date: today,
        search_type,
        input,
        linked_lead_id: linked_lead_id || undefined,
        linked_claim_id: linked_claim_id || undefined,
        result_count: (cached.results || []).length,
        from_cache: true,
      });
      const todaysProviderHits = await base44.asServiceRole.entities.OsintSearch.filter({
        user_email: user.email,
        search_date: today,
      });
      // Cached searches never count toward the provider quota
      return Response.json({
        results: cached.results || [],
        from_cache: true,
        cached_at: cached.created_date,
        quota: {
          used: Math.min(providerHits(todaysProviderHits), quota),
          limit: quota,
          plan,
        },
      });
    }

    // --- CACHE MISS: enforce quota before paying the provider ---
    const todaysSearches = await base44.asServiceRole.entities.OsintSearch.filter({
      user_email: user.email,
      search_date: today,
    });
    const usedToday = providerHits(todaysSearches);
    if (usedToday >= quota) {
      return Response.json({
        error: 'quota_exceeded',
        message: `Daily limit reached (${quota} searches). Upgrade for more.`,
        used: usedToday,
        quota,
      }, { status: 429 });
    }

    // Reserve the slot BEFORE the paid call, so parallel requests cannot all pass the
    // check above and each spend a provider credit.
    let reservation: any = null;
    try {
      reservation = await base44.asServiceRole.entities.OsintSearch.create({
        user_email: user.email,
        search_date: today,
        search_type,
        input,
        linked_lead_id: linked_lead_id || undefined,
        linked_claim_id: linked_claim_id || undefined,
        result_count: 0,
        from_cache: false,
      });
    } catch (e) {
      console.warn('quota reservation failed:', e?.message || e);
    }
    // A lookup that never reached the provider costs nothing, so hand the slot back.
    const releaseReservation = async () => {
      if (!reservation?.id) return;
      try { await base44.asServiceRole.entities.OsintSearch.delete(reservation.id); } catch (_) {}
      reservation = null;
    };

    const provider = await callEnformion(search_type, input);
    if (!provider.ok) {
      await releaseReservation();
      return Response.json({ error: 'provider_error', message: 'The records provider did not respond. This search was not counted.' }, { status: 502 });
    }
    const results = provider.results;

    // Store in cache (upsert: stale entry was returned above only if fresh; here we either create or overwrite)
    if (cached) {
      await base44.asServiceRole.entities.OsintCache.update(cached.id, {
        query: input,
        results,
        provider: 'enformion',
        last_accessed_at: new Date().toISOString(),
        hit_count: 0,
      });
    } else {
      await base44.asServiceRole.entities.OsintCache.create({
        cache_key: cacheKey,
        search_type,
        query: input,
        results,
        provider: 'enformion',
        last_accessed_at: new Date().toISOString(),
        hit_count: 0,
      });
    }

    // Fill in the result count on the reserved slot (fall back to a plain log row if
    // the reservation itself failed).
    if (reservation?.id) {
      await base44.asServiceRole.entities.OsintSearch.update(reservation.id, { result_count: results.length })
        .catch((e) => console.warn('quota reservation update failed:', e?.message || e));
    } else {
      await base44.asServiceRole.entities.OsintSearch.create({
        user_email: user.email,
        search_date: today,
        search_type,
        input,
        linked_lead_id: linked_lead_id || undefined,
        linked_claim_id: linked_claim_id || undefined,
        result_count: results.length,
        from_cache: false,
      }).catch((e) => console.warn('search log failed:', e?.message || e));
    }

    return Response.json({
      results,
      from_cache: false,
      quota: {
        used: usedToday + 1,
        limit: quota,
        plan,
      },
    });
  } catch (error) {
    console.error('osintSearch failed', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});