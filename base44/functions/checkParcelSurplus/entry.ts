import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { consumeRateLimit, clientIp } from '../../shared/throttle.ts';

// Public (unauthenticated) parcel lookup for the Claimant Portal acquisition page.
// Returns ONLY minimal, non-PII match info so a visitor can see whether surplus
// funds are pending on a parcel — never exposes owner names or full lead records.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const parcel = (body?.parcel_id || '').toString().trim();
    if (!parcel) return Response.json({ error: 'parcel_id is required' }, { status: 400 });
    if (parcel.length > 60) return Response.json({ error: 'parcel_id is too long' }, { status: 400 });

    const ip = clientIp(req);
    if ((ip && !(await consumeRateLimit(base44, `parcel:ip:${ip}`, 30, 60 * 60 * 1000)))
      || !(await consumeRateLimit(base44, 'parcel:all', 600, 60 * 60 * 1000))) {
      return Response.json({ error: 'Too many lookups. Please try again later.' }, { status: 429 });
    }
    const state = body?.state ? body.state.toString().trim().toUpperCase() : null;

    const orClauses = [{ parcel_id: parcel }, { parcel_number: parcel }];
    const query = state ? { $or: orClauses, state } : { $or: orClauses };

    const { items } = await base44.asServiceRole.entities.SurplusLead.filter(query, {
      sort: '-surplus_amount',
      limit: 10,
    });

    if (!items || items.length === 0) {
      return Response.json({ found: false });
    }

    const best = items.reduce(
      (a, b) => ((b.surplus_amount ?? b.amount ?? 0) > (a.surplus_amount ?? a.amount ?? 0) ? b : a),
      items[0]
    );

    return Response.json({
      found: true,
      lead_id: best.id,
      surplus_amount: best.surplus_amount ?? best.amount ?? null,
      county_name: best.county_name || null,
      state: best.state || null,
      sale_date: best.sale_date || null,
      deadline_date: best.deadline_date || best.claim_deadline || null,
      match_count: items.length,
    });
  } catch (error) {
    console.error('checkParcelSurplus error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}