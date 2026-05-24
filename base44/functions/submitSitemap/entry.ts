// Submits the public sitemap to Google Search Console.
// Uses the authorized google_search_console connector.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const SITE_URL = 'https://oneclicksurplusfunds.com';
const SITEMAP_URL = 'https://oneclicksurplusfunds.com/sitemap.xml';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');

    // Try both URL-prefix and sc-domain property formats
    const candidates = [
      `https://oneclicksurplusfunds.com/`,
      `sc-domain:oneclicksurplusfunds.com`,
    ];

    const attempts = [];
    let success = null;

    for (const siteUrl of candidates) {
      const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(SITEMAP_URL)}`;

      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });

      const bodyText = await res.text();
      attempts.push({ siteUrl, status: res.status, body: bodyText.slice(0, 500) });

      if (res.ok || res.status === 204) {
        success = siteUrl;
        break;
      }
    }

    if (success) {
      console.log('Sitemap submitted successfully to:', success);
      return Response.json({
        success: true,
        site: success,
        sitemap: SITEMAP_URL,
        attempts,
      });
    }

    console.error('Sitemap submission failed for all property formats:', attempts);
    return Response.json({
      success: false,
      error: 'Sitemap submission failed for all candidate site properties. Verify the property is added & verified in Search Console.',
      sitemap: SITEMAP_URL,
      attempts,
    }, { status: 400 });
  } catch (error) {
    console.error('submitSitemap error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});