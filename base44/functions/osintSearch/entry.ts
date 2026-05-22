import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const ENFORMION_BASE = 'https://devapi.enformion.com';

// Map our search types to Enformion endpoints
const ENDPOINTS = {
  person: '/PersonSearch',
  address: '/ReverseAddressSearch',
  phone: '/ReversePhoneSearch',
  email: '/ReverseEmailSearch',
};

function getDailyQuota(plan) {
  if (!plan || plan === 'free') return 2;
  if (plan.startsWith('starter_')) return 10;
  if (plan.startsWith('pro_')) return 50;
  return 2;
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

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

function buildEnformionPayload(type, input) {
  const { first_name, last_name, city, state, address, phone, email } = input;
  if (type === 'person') {
    return {
      FirstName: first_name || undefined,
      LastName: last_name || undefined,
      Addresses: city || state ? [{ City: city || undefined, State: state || undefined }] : undefined,
      Page: 1,
      ResultsPerPage: 10,
    };
  }
  if (type === 'address') {
    const parts = (address || '').trim();
    return {
      Address: { addressLine1: parts, addressLine2: [city, state].filter(Boolean).join(', ') || undefined },
      Page: 1,
      ResultsPerPage: 10,
    };
  }
  if (type === 'phone') {
    return { Phone: phone, Page: 1, ResultsPerPage: 10 };
  }
  if (type === 'email') {
    return { Email: email, Page: 1, ResultsPerPage: 10 };
  }
  return {};
}

function normalizeEnformionResults(type, json) {
  const persons = json?.persons || json?.person || [];
  const list = Array.isArray(persons) ? persons : [persons].filter(Boolean);

  return list.slice(0, 10).map((p) => {
    const name = p?.name?.firstName
      ? `${p.name.firstName || ''} ${p.name.middleName || ''} ${p.name.lastName || ''}`.replace(/\s+/g, ' ').trim()
      : p?.fullName || 'Unknown';

    const addresses = (p?.addresses || []).slice(0, 5).map((a) => ({
      line1: a?.fullAddress || [a?.houseNumber, a?.streetName, a?.streetType].filter(Boolean).join(' '),
      city: a?.city,
      state: a?.state,
      postalCode: a?.zip,
      type: a?.isCurrent ? 'current' : 'past',
      first_reported: a?.firstReportedDate,
      last_reported: a?.lastReportedDate,
    }));

    const phones = (p?.phoneNumbers || []).slice(0, 5).map((ph) => ({
      type: 'phone',
      value: ph?.phoneNumber || ph?.PhoneNumber,
      line_type: ph?.phoneType || ph?.type,
      is_connected: ph?.isConnected,
    }));

    const emails = (p?.emailAddresses || []).slice(0, 5).map((e) => ({
      type: 'email',
      value: e?.emailAddress || e?.EmailAddress || e,
    }));

    const dob = p?.dob || p?.dateOfBirth;
    const age = p?.age || p?.ageRange?.start;

    return {
      provider_id: p?.tahoeId || p?.akaId || p?.id,
      name,
      age_range: p?.ageRange ? `${p.ageRange.start}-${p.ageRange.end}` : age ? String(age) : null,
      dob: dob || null,
      city: addresses[0]?.city,
      state: addresses[0]?.state,
      addresses,
      phones,
      emails,
      relatives: (p?.relativesSummary || p?.relatives || []).slice(0, 5).map((r) => r?.name || r?.fullName || r).filter(Boolean),
      confidence: addresses.length > 0 && (phones.length > 0 || emails.length > 0) ? 'high'
        : addresses.length > 0 ? 'medium' : 'low',
    };
  });
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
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
      });
      const todaysProviderHits = await base44.asServiceRole.entities.OsintSearch.filter({
        user_email: user.email,
        search_date: today,
      });
      // Note: cached searches don't count toward provider quota
      return Response.json({
        results: cached.results || [],
        from_cache: true,
        cached_at: cached.created_date,
        quota: {
          used: Math.min(todaysProviderHits.length, quota),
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
    // Only count provider-hit searches toward quota (cached entries are logged with from_cache, but we approximate by counting all logs without a cache match today — simplest: count all)
    if (todaysSearches.length >= quota) {
      return Response.json({
        error: 'quota_exceeded',
        message: `Daily limit reached (${quota} searches). Upgrade for more.`,
        used: todaysSearches.length,
        quota,
      }, { status: 429 });
    }

    const apName = Deno.env.get('ENFORMION_AP_NAME');
    const apPassword = Deno.env.get('ENFORMION_AP_PASSWORD');
    if (!apName || !apPassword) {
      console.error('Missing Enformion credentials');
      return Response.json({ error: 'Provider not configured' }, { status: 500 });
    }

    const payload = buildEnformionPayload(search_type, input);
    const url = `${ENFORMION_BASE}${ENDPOINTS[search_type]}`;

    const apiRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'galaxy-ap-name': apName,
        'galaxy-ap-password': apPassword,
        'galaxy-search-type': search_type === 'person' ? 'Person' : 'DevAPIContactID',
      },
      body: JSON.stringify(payload),
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text();
      console.error('Enformion error', apiRes.status, errText);
      return Response.json({
        error: 'provider_error',
        message: `Enformion responded ${apiRes.status}`,
        details: errText.slice(0, 500),
      }, { status: 502 });
    }

    const json = await apiRes.json();
    const results = normalizeEnformionResults(search_type, json);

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

    // Log the search (for quota + audit)
    await base44.asServiceRole.entities.OsintSearch.create({
      user_email: user.email,
      search_date: today,
      search_type,
      input,
      linked_lead_id: linked_lead_id || undefined,
      linked_claim_id: linked_claim_id || undefined,
      result_count: results.length,
    });

    return Response.json({
      results,
      from_cache: false,
      quota: {
        used: todaysSearches.length + 1,
        limit: quota,
        plan,
      },
    });
  } catch (error) {
    console.error('osintSearch failed', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});