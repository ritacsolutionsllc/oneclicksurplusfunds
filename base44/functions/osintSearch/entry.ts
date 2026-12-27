import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const ENFORMION_BASE = 'https://devapi.enformion.com';

// Map our search types to Enformion endpoints
const ENDPOINTS = {
  person: '/PersonSearch',
  address: '/ReverseAddressSearch',
  phone: '/ReversePhoneSearch',
  email: '/ReverseEmailSearch',
};

// Enformion requires a galaxy-search-type header matching the endpoint.
// Reverse endpoints return a different response shape than PersonSearch.
const GALAXY_SEARCH_TYPE = {
  person: 'Person',
  address: 'ReverseAddress',
  phone: 'ReversePhone',
  email: 'ReverseEmail',
};

// Case-insensitive field getter — Enformion uses camelCase for PersonSearch
// responses and PascalCase for reverse (phone/email/address) responses.
function pick(obj, ...keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return undefined;
}

function getDailyQuota(plan) {
  if (!plan || plan === 'free') return 2;
  if (plan.startsWith('starter_')) return 10;
  if (plan.startsWith('pro_') || plan === 'lifetime_pro') return 50;
  // Agency tiers (incl. Agency Plus and lifetime agency) previously fell through to the free quota.
  if (plan.startsWith('agency_') || plan === 'lifetime_agency') return 150;
  return 2;
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

// Only searches that actually reached the paid provider consume the daily quota;
// cache hits are logged with from_cache and stay free.
function providerHits(rows) {
  return (rows || []).filter((r) => r.from_cache !== true).length;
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

function buildName(nameObj, rec) {
  if (nameObj && typeof nameObj === 'object') {
    const parts = [pick(nameObj, 'firstName', 'FirstName'), pick(nameObj, 'middleName', 'MiddleName'), pick(nameObj, 'lastName', 'LastName')].filter(Boolean);
    if (parts.length) return parts.join(' ').trim();
  }
  return pick(rec, 'fullName', 'FullName') || 'Unknown';
}

function mapAddress(a) {
  return {
    line1: pick(a, 'fullAddress', 'FullAddress') || [pick(a, 'houseNumber', 'HouseNumber'), pick(a, 'streetPreDirection', 'StreetPreDirection'), pick(a, 'streetName', 'StreetName'), pick(a, 'streetPostDirection', 'StreetPostDirection'), pick(a, 'streetType', 'StreetType')].filter(Boolean).join(' '),
    city: pick(a, 'city', 'City'),
    state: pick(a, 'state', 'State'),
    postalCode: pick(a, 'zip', 'Zip', 'postalCode'),
    type: pick(a, 'isCurrent', 'IsCurrent') ? 'current' : 'past',
    first_reported: pick(a, 'firstReportedDate', 'FirstReportedDate'),
    last_reported: pick(a, 'lastReportedDate', 'LastReportedDate'),
  };
}

// PersonSearch response: one name per record (camelCase).
function mapPersonRecord(p) {
  const addresses = (pick(p, 'addresses', 'Addresses') || []).slice(0, 5).map(mapAddress);
  const phones = (pick(p, 'phoneNumbers', 'PhoneNumbers') || []).slice(0, 5).map((ph) => ({
    type: 'phone',
    value: pick(ph, 'phoneNumber', 'PhoneNumber'),
    line_type: pick(ph, 'phoneType', 'PhoneType', 'type'),
    is_connected: pick(ph, 'isConnected', 'IsConnected'),
  }));
  const emails = (pick(p, 'emailAddresses', 'EmailAddresses') || []).slice(0, 5).map((e) => ({
    type: 'email',
    value: pick(e, 'emailAddress', 'EmailAddress') || (typeof e === 'string' ? e : undefined),
  }));
  const dob = pick(p, 'dob', 'Dob', 'dateOfBirth', 'DateOfBirth');
  const age = pick(p, 'age', 'Age');
  const ageRange = pick(p, 'ageRange', 'AgeRange');
  return {
    provider_id: pick(p, 'tahoeId', 'TahoeId', 'akaId', 'AkaId', 'id', 'Id', 'recordId', 'RecordId'),
    name: buildName(pick(p, 'name', 'Name'), p),
    age_range: ageRange ? `${pick(ageRange, 'start', 'Start')}-${pick(ageRange, 'end', 'End')}` : age ? String(age) : null,
    dob: dob || null,
    city: addresses[0]?.city,
    state: addresses[0]?.state,
    addresses,
    phones,
    emails,
    relatives: (pick(p, 'relativesSummary', 'relatives', 'Relatives') || []).slice(0, 5).map((r) => pick(r, 'name', 'Name', 'fullName', 'FullName') || (typeof r === 'string' ? r : '')).filter(Boolean),
    confidence: addresses.length > 0 && (phones.length > 0 || emails.length > 0) ? 'high' : addresses.length > 0 ? 'medium' : 'low',
  };
}

// Reverse phone/email/address response: a record holding Names[] (multiple people),
// Addresses[], and a PhoneNumber/Email contact (PascalCase). Emit one result per name.
function mapReverseRecord(rec) {
  const addresses = (pick(rec, 'Addresses', 'addresses') || []).slice(0, 5).map(mapAddress);
  const phoneVal = pick(rec, 'PhoneNumber', 'phoneNumber', 'Phone');
  const emailVal = pick(rec, 'Email', 'emailAddress', 'EmailAddress');
  const phoneType = pick(rec, 'PhoneType', 'phoneType');
  const recordId = pick(rec, 'RecordId', 'recordId', 'Id', 'id');
  const phones = phoneVal ? [{ type: 'phone', value: phoneVal, line_type: phoneType, is_connected: pick(rec, 'IsConnected', 'isConnected') }] : [];
  const emails = emailVal ? [{ type: 'email', value: emailVal }] : [];
  const confidence = addresses.length > 0 ? 'high' : (phoneVal || emailVal) ? 'medium' : 'low';

  const names = pick(rec, 'Names', 'names');
  const nameObjs = Array.isArray(names) ? names : (names ? [names] : []);
  const out = [];
  if (nameObjs.length === 0) {
    out.push({ provider_id: recordId, name: pick(rec, 'FullName', 'fullName') || 'Unknown', age_range: null, dob: null, city: addresses[0]?.city, state: addresses[0]?.state, addresses, phones, emails, relatives: [], confidence });
  } else {
    for (const n of nameObjs) {
      out.push({ provider_id: recordId, name: buildName(n, rec), age_range: null, dob: null, city: addresses[0]?.city, state: addresses[0]?.state, addresses, phones, emails, relatives: [], confidence });
      if (out.length >= 10) break;
    }
  }
  return out;
}

function normalizeEnformionResults(type, json) {
  // PersonSearch returns { persons: [...] } (one name per record).
  const persons = pick(json, 'persons', 'person');
  if (persons) {
    const list = Array.isArray(persons) ? persons : [persons].filter(Boolean);
    return list.slice(0, 10).map(mapPersonRecord);
  }
  // Reverse searches return a single record or array of records with Names[]/Addresses[].
  const recs = Array.isArray(json) ? json : (json ? [json] : []);
  const out = [];
  for (const rec of recs) {
    if (!rec || typeof rec !== 'object') continue;
    if (pick(rec, 'name', 'Name') && !pick(rec, 'Names', 'names')) {
      out.push(mapPersonRecord(rec));
    } else {
      out.push(...mapReverseRecord(rec));
    }
    if (out.length >= 10) break;
  }
  return out.slice(0, 10);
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

    const apName = Deno.env.get('ENFORMION_AP_NAME');
    const apPassword = Deno.env.get('ENFORMION_AP_PASSWORD');
    if (!apName || !apPassword) {
      console.error('Missing Enformion credentials');
      await releaseReservation();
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
        'galaxy-search-type': GALAXY_SEARCH_TYPE[search_type] || 'Person',
      },
      body: JSON.stringify(payload),
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text();
      console.error('Enformion error', apiRes.status, errText);
      await releaseReservation();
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
    return Response.json({ error: error.message }, { status: 500 });
  }
});