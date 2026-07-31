// Serves a public sitemap.xml for SEO.
// Only includes public, unauthenticated marketing/search pages.
// Private workspace, claims, admin, and authenticated routes are EXCLUDED.

const SITE_URL = 'https://oneclicksurplusfunds.com';

const PUBLIC_PATHS = [
  '/',
  '/how-it-works',
  '/pricing',
  '/states',
  '/about',
  '/contact',
  '/trust',
  '/signup',
  '/portal',
  '/knowledge-base',
  '/glossary',
  '/tools/calculator',
  '/tools/payoff',
  '/top-surplus-leads-today',
  '/best-surplus-counties',
  '/outreach-scripts',
];

Deno.serve(async (_req) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const urls = PUBLIC_PATHS.map((path) => {
      const priority = path === '/' ? '1.0' : (path === '/pricing' || path === '/states') ? '0.9' : '0.7';
      const changefreq = 'weekly';
      return `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
    }).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('sitemap error:', error);
    return new Response('Error generating sitemap', { status: 500 });
  }
});