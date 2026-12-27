import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const ENFORMION_BASE = 'https://devapi.enformion.com';

const ENDPOINTS = {
  person: '/PersonSearch',
  address: '/ReverseAddressSearch',
  phone: '/ReversePhoneSearch',
  email: '/ReverseEmailSearch',
};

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

// Only lookups that actually reached a paid provider consume the daily quota.
function providerHits(rows) {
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
      ResultsPerPage: 5,
    };
  }
  if (type === 'address') {
    return { Address: { addressLine1: address, addressLine2: [city, state].filter(Boolean).join(', ') || undefined }, Page: 1, ResultsPerPage: 5 };
  }
  if (type === 'phone') return { Phone: phone, Page: 1, ResultsPerPage: 5 };
  if (type === 'email') return { Email: email, Page: 1, ResultsPerPage: 5 };
  return {};
}

function normalizeEnformion(json) {
  const persons = json?.persons || json?.person || [];
  const list = Array.isArray(persons) ? persons : [persons].filter(Boolean);
  return list.slice(0, 5).map((p) => {
    const name = p?.name?.firstName
      ? `${p.name.firstName || ''} ${p.name.middleName || ''} ${p.name.lastName || ''}`.replace(/\s+/g, ' ').trim()
      : p?.fullName || 'Unknown';
    const addresses = (p?.addresses || []).slice(0, 3).map((a) => ({
      line1: a?.fullAddress || [a?.houseNumber, a?.streetName, a?.streetType].filter(Boolean).join(' '),
      city: a?.city, state: a?.state, postalCode: a?.zip,
      type: a?.isCurrent ? 'current' : 'past',
    }));
    const phones = (p?.phoneNumbers || []).slice(0, 3).map((ph) => ({ value: ph?.phoneNumber || ph?.PhoneNumber, line_type: ph?.phoneType }));
    const emails = (p?.emailAddresses || []).slice(0, 3).map((e) => ({ value: e?.emailAddress || e?.EmailAddress || e }));
    return { name, addresses, phones, emails, age_range: p?.ageRange ? `${p.ageRange.start}-${p.ageRange.end}` : null };
  });
}

async function callEnformion(type, input) {
  const apName = Deno.env.get('ENFORMION_AP_NAME');
  const apPassword = Deno.env.get('ENFORMION_AP_PASSWORD');
  if (!apName || !apPassword) {
    console.error('Missing Enformion credentials');
    return { ok: false, error: 'provider_not_configured', results: [] };
  }
  try {
    const payload = buildEnformionPayload(type, input);
    const res = await fetch(`${ENFORMION_BASE}${ENDPOINTS[type]}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'galaxy-ap-name': apName,
        'galaxy-ap-password': apPassword,
        'galaxy-search-type': type === 'person' ? 'Person' : 'DevAPIContactID',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Enformion error', res.status, errText.slice(0, 200));
      return { ok: false, error: `provider_${res.status}`, results: [] };
    }
    const json = await res.json();
    return { ok: true, results: normalizeEnformion(json) };
  } catch (e) {
    console.error('Enformion fetch failed', e);
    return { ok: false, error: e.message, results: [] };
  }
}

function buildWebSearchPrompt(type, input) {
  const q = JSON.stringify(input);
  if (type === 'phone') return `Reverse-lookup the public-record footprint for this phone number: ${q}. Look at free reverse-phone tools, public directories, and open social profiles. Return only what is publicly available.`;
  if (type === 'address') return `Look up the public-record property history and likely current resident for this address: ${q}. Use county recorder/assessor sites, free property lookups, and public directories.`;
  if (type === 'email') return `Look up the public footprint of this email address: ${q}. Use only lawful, publicly available data (breach summaries are off-limits).`;
  return `Look up the public-record and open-web footprint for this person: ${q}. Cross-reference free people-search surfaces (whitepages/spokeo/truepeoplesearch summaries), county records, court records, business filings, and public social profiles. Do NOT invent contact data — only return what appears on real sources.`;
}

async function callWebSearch(base44, type, input) {
  const prompt = buildWebSearchPrompt(type, input);
  try {
    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          matched_person: { type: 'string', description: 'Best-match name or empty string if no match' },
          possible_addresses: { type: 'array', items: { type: 'string' } },
          possible_phones: { type: 'array', items: { type: 'string' } },
          possible_emails: { type: 'array', items: { type: 'string' } },
          public_social_profiles: { type: 'array', items: { type: 'string' } },
          sources: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                source_name: { type: 'string' },
                source_type: { type: 'string', enum: ['free', 'freemium', 'paid', 'public_record', 'open_web'] },
                url: { type: 'string' },
              },
            },
          },
          notes: { type: 'string', description: 'Plain-English explanation of what was found and any caveats' },
        },
      },
    });
    return { ok: true, data: result };
  } catch (e) {
    console.error('Web search failed', e);
    return { ok: false, error: e.message, data: null };
  }
}

function computeConfidence({ enformionMatches, webData, input }) {
  let score = 0;
  const reasons = [];

  const efTop = enformionMatches?.[0];
  if (efTop) {
    score += 40;
    reasons.push(`Enformion returned ${enformionMatches.length} record(s) — top match: ${efTop.name}.`);
    if (efTop.phones?.length) { score += 15; reasons.push(`Phone on record (${efTop.phones.length}).`); }
    if (efTop.emails?.length) { score += 10; reasons.push(`Email on record (${efTop.emails.length}).`); }
    if (efTop.addresses?.length) { score += 10; reasons.push(`Address history (${efTop.addresses.length}).`); }

    // Location corroboration with input
    const inputCity = (input.city || '').toLowerCase();
    const inputState = (input.state || '').toLowerCase();
    const matchCity = efTop.addresses?.some(a => (a.city || '').toLowerCase() === inputCity);
    const matchState = efTop.addresses?.some(a => (a.state || '').toLowerCase() === inputState);
    if (inputCity && matchCity) { score += 5; reasons.push('City matches input.'); }
    if (inputState && matchState) { score += 5; reasons.push('State matches input.'); }
  } else {
    reasons.push('No deterministic match in Enformion.');
  }

  if (webData?.matched_person) {
    score += 10;
    reasons.push(`Open-web search corroborates name "${webData.matched_person}".`);
  }
  if (webData?.sources?.length) {
    score += Math.min(10, webData.sources.length * 3);
    reasons.push(`${webData.sources.length} open-web source(s) cited.`);
  }
  if (webData?.public_social_profiles?.length) {
    score += 5;
    reasons.push(`${webData.public_social_profiles.length} public social profile(s) identified.`);
  }

  score = Math.max(0, Math.min(100, score));
  return { score, reasoning: reasons.join(' ') };
}

function reviewStatusFromScore(score, hasAnyMatch) {
  if (!hasAnyMatch) return 'no_match';
  if (score >= 80) return 'auto_merged';
  if (score >= 50) return 'needs_review';
  return 'needs_review';
}

function suggestedNextAction(status, type) {
  if (status === 'no_match') return 'No match found. Try broadening the query (drop city/state) or search by phone/address.';
  if (status === 'auto_merged') return 'High confidence — verify briefly, then attach to the claim workspace and proceed with outreach.';
  return type === 'person'
    ? 'Open the result, verify identifiers against the claim, then approve or reject from the review queue.'
    : 'Cross-check the identifier against another source before attaching.';
}

function summarize(values, fallback = 'Not found') {
  if (!values || values.length === 0) return fallback;
  if (values.length === 1) return values[0];
  return `${values[0]} (+${values.length - 1} more)`;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { search_type = 'person', input = {}, linked_lead_id = null, linked_claim_id = null } = body;
    if (!ENDPOINTS[search_type]) return Response.json({ error: `Invalid search_type: ${search_type}` }, { status: 400 });

    const plan = user.plan || 'free';
    const quota = getDailyQuota(plan);
    const today = todayUTC();

    // Quota check (each enrichment counts as one provider hit because we always call Enformion)
    const todaysSearches = await base44.asServiceRole.entities.OsintSearch.filter({ user_email: user.email, search_date: today });
    const usedToday = providerHits(todaysSearches);
    if (usedToday >= quota) {
      return Response.json({ error: 'quota_exceeded', message: `Daily limit reached (${quota} searches).`, used: usedToday, quota }, { status: 429 });
    }

    // Reserve the slot BEFORE the paid calls so parallel requests cannot all pass the
    // check above and each burn a provider credit plus a web-grounded model call.
    // (This endpoint used to check the quota but never record usage, so the counter
    // never moved and the cap could not be reached.)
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
    // Nothing reached a provider: hand the slot back.
    const releaseReservation = async () => {
      if (!reservation?.id) return;
      try { await base44.asServiceRole.entities.OsintSearch.delete(reservation.id); } catch (_) {}
      reservation = null;
    };

    // Run both sources in parallel
    const [enformion, webSearch] = await Promise.all([
      callEnformion(search_type, input),
      callWebSearch(base44, search_type, input),
    ]);

    const efMatches = enformion.results || [];
    const webData = webSearch.ok ? webSearch.data : null;
    let charged = true;
    if (!enformion.ok && !webSearch.ok) {
      await releaseReservation();
      charged = false;
    }
    const hasAnyMatch = efMatches.length > 0 || !!webData?.matched_person;

    const { score, reasoning } = computeConfidence({ enformionMatches: efMatches, webData, input });
    const review_status = reviewStatusFromScore(score, hasAnyMatch);

    // Build source list
    const source_list = [];
    if (enformion.ok && efMatches.length > 0) {
      source_list.push({ source_name: 'Enformion (people aggregator)', source_type: 'paid', weight: 0.6 });
    }
    if (webData?.sources?.length) {
      webData.sources.slice(0, 8).forEach((s) => {
        source_list.push({ source_name: s.source_name || 'Open web', source_type: s.source_type || 'open_web', url: s.url, weight: 0.1 });
      });
    } else if (webSearch.ok) {
      source_list.push({ source_name: 'Open-web search (AI)', source_type: 'open_web', weight: 0.2 });
    }

    // Top-line answers
    const efTop = efMatches[0];
    const matched_person = efTop?.name || webData?.matched_person || (hasAnyMatch ? 'Possible match found' : 'Not found');
    const matched_address = efTop?.addresses?.[0]
      ? [efTop.addresses[0].line1, efTop.addresses[0].city, efTop.addresses[0].state].filter(Boolean).join(', ')
      : summarize(webData?.possible_addresses);
    const possible_phone = efTop?.phones?.[0]?.value || summarize(webData?.possible_phones);
    const possible_email = efTop?.emails?.[0]?.value || summarize(webData?.possible_emails);

    const enrichment = await base44.asServiceRole.entities.OsintEnrichment.create({
      user_email: user.email,
      search_type,
      query_input: input,
      matched_person,
      matched_address,
      possible_phone,
      possible_email,
      source_list,
      confidence_score: score,
      match_reasoning: reasoning + (webData?.notes ? ` — ${webData.notes}` : ''),
      review_status,
      suggested_next_action: suggestedNextAction(review_status, search_type),
      raw_enformion: { matches: efMatches, error: enformion.error || null },
      raw_web_search: { data: webData, error: webSearch.error || null },
      linked_claim_id: linked_claim_id || undefined,
      linked_lead_id: linked_lead_id || undefined,
      description: `${search_type} · ${matched_person} · confidence ${score}`,
    });

    // Fill in the result count on the reserved quota slot.
    if (reservation?.id) {
      await base44.asServiceRole.entities.OsintSearch.update(reservation.id, { result_count: efMatches.length })
        .catch((e) => console.warn('quota reservation update failed:', e?.message || e));
    }

    return Response.json({
      enrichment_id: enrichment.id,
      query_input: input,
      matched_person,
      matched_address,
      possible_phone,
      possible_email,
      source_list,
      confidence_score: score,
      match_reasoning: enrichment.match_reasoning,
      review_status,
      suggested_next_action: enrichment.suggested_next_action,
      enformion_results: efMatches,
      web_data: webData,
      quota: { used: charged ? usedToday + 1 : usedToday, limit: quota, plan },
    });
  } catch (error) {
    console.error('osintEnrich failed', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});