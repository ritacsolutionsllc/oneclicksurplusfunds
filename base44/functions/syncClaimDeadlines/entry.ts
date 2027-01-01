import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { SITE_URL, appOrigin } from '../../shared/site.ts';

const CONNECTOR_ID = '6a34b43d951ff825a1c9da29';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { action, claim_id } = body;

    // Get the current app user's Google Calendar connection
    let accessToken;
    try {
      const conn = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
      accessToken = conn.accessToken;
    } catch (_) {
      return Response.json({ error: 'Google Calendar not connected. Please connect your calendar in Settings.' }, { status: 400 });
    }
    if (!accessToken) {
      return Response.json({ error: 'Google Calendar not connected. Please connect your calendar in Settings.' }, { status: 400 });
    }
    const authHeader = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };

    // Fetch user's claims with deadlines
    const claims = await base44.entities.Claim.filter(
      action === 'single' && claim_id ? { id: claim_id } : {}
    );

    const claimsWithDeadlines = claims.filter(c => c.deadline_date || c.filing_deadline);

    if (claimsWithDeadlines.length === 0) {
      return Response.json({ synced: 0, message: 'No claims with deadlines found' });
    }

    const appBaseUrl = appOrigin(req) || SITE_URL;
    let synced = 0;
    const errors = [];

    for (const claim of claimsWithDeadlines) {
      const deadlineDate = claim.deadline_date || claim.filing_deadline;
      if (!deadlineDate) continue;

      // Build claim workspace URL
      const claimUrl = `${appBaseUrl}/workspace/${claim.id}`;
      const ownerName = claim.owner_name || 'Unknown Owner';
      const county = claim.county_name || '';
      const state = claim.state || '';
      const amount = claim.amount ? `$${Number(claim.amount).toLocaleString()}` : '';

      const eventTitle = `📋 Filing Deadline: ${ownerName}${county ? ` — ${county}` : ''}${state ? `, ${state}` : ''}`;
      const description = [
        `Claim filing deadline for ${ownerName}.`,
        county ? `County: ${county}${state ? `, ${state}` : ''}` : '',
        amount ? `Surplus Amount: ${amount}` : '',
        ``,
        `Open claim workspace: ${claimUrl}`,
      ].filter(Boolean).join('\n');

      // Parse deadline as an all-day event
      const dateStr = deadlineDate.split('T')[0]; // YYYY-MM-DD

      const eventBody = {
        summary: eventTitle,
        description,
        start: { date: dateStr },
        // Google treats the end date of an all-day event as exclusive.
        end: { date: new Date(Date.parse(`${dateStr}T00:00:00Z`) + 86400000).toISOString().slice(0, 10) },
        source: { url: claimUrl, title: 'Open in OneClick Surplus Funds' },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 3 * 24 * 60 },   // 3 days before
            { method: 'popup', minutes: 3 * 24 * 60 },
          ],
        },
        extendedProperties: {
          private: {
            ocsf_claim_id: claim.id,
            ocsf_app: 'oneclick_surplus_funds',
          },
        },
      };

      // Check if event already exists for this claim (by extendedProperty)
      const searchRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?privateExtendedProperty=ocsf_claim_id%3D${claim.id}`,
        { headers: authHeader }
      );
      const searchData = await searchRes.json();
      const existing = searchData.items?.[0];

      let res;
      if (existing) {
        // Update existing event
        res = await fetch(
          `https://www.googleapis.com/calendar/v3/calendars/primary/events/${existing.id}`,
          { method: 'PUT', headers: authHeader, body: JSON.stringify(eventBody) }
        );
      } else {
        // Create new event
        res = await fetch(
          'https://www.googleapis.com/calendar/v3/calendars/primary/events',
          { method: 'POST', headers: authHeader, body: JSON.stringify(eventBody) }
        );
      }

      if (res.ok) {
        synced++;
      } else {
        const err = await res.json();
        console.error('Calendar event error for claim', claim.id, err);
        errors.push({ claim_id: claim.id, error: err.error?.message || 'Unknown error' });
      }
    }

    return Response.json({ synced, total: claimsWithDeadlines.length, errors });
  } catch (error) {
    console.error('syncClaimDeadlines error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});