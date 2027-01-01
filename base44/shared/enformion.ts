// @ts-nocheck
// Enformion people-search client shared by osintSearch and osintEnrich.

const ENFORMION_BASE = 'https://devapi.enformion.com';

// Map our search types to Enformion endpoints
export const ENDPOINTS = {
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

export function getDailyQuota(plan) {
  if (!plan || plan === 'free') return 2;
  if (plan.startsWith('starter_')) return 10;
  if (plan.startsWith('pro_') || plan === 'lifetime_pro') return 50;
  // Agency tiers (incl. Agency Plus and lifetime agency) previously fell through to the free quota.
  if (plan.startsWith('agency_') || plan === 'lifetime_agency') return 150;
  return 2;
}

export function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

// Only searches that actually reached the paid provider consume the daily quota;
// cache hits are logged with from_cache and stay free.
export function providerHits(rows) {
  return (rows || []).filter((r) => r.from_cache !== true).length;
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

export function normalizeEnformionResults(json) {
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
      // An empty answer still arrives as an object; it is not a match.
      out.push(...mapReverseRecord(rec).filter((r) => r.name !== 'Unknown' || r.addresses.length || r.phones.length || r.emails.length));
    }
    if (out.length >= 10) break;
  }
  return out.slice(0, 10);
}

// One call to the provider.
export async function callEnformion(type, input) {
  const apName = Deno.env.get('ENFORMION_AP_NAME');
  const apPassword = Deno.env.get('ENFORMION_AP_PASSWORD');
  if (!apName || !apPassword) {
    console.error('Missing Enformion credentials');
    return { ok: false, error: 'provider_not_configured', results: [] };
  }
  try {
    const res = await fetch(`${ENFORMION_BASE}${ENDPOINTS[type]}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'galaxy-ap-name': apName,
        'galaxy-ap-password': apPassword,
        'galaxy-search-type': GALAXY_SEARCH_TYPE[type],
      },
      body: JSON.stringify(buildEnformionPayload(type, input)),
    });
    if (!res.ok) {
      console.error('Enformion error', res.status, (await res.text()).slice(0, 200));
      return { ok: false, error: `provider_${res.status}`, results: [] };
    }
    return { ok: true, error: null, results: normalizeEnformionResults(await res.json()) };
  } catch (e) {
    console.error('Enformion fetch failed', e);
    return { ok: false, error: 'provider_unreachable', results: [] };
  }
}
