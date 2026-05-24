// Serves a public sitemap.xml for SEO.
// Only includes public, unauthenticated marketing/search pages.
// Private workspace, claims, admin, and authenticated routes are EXCLUDED.

const SITE_URL = 'https://oneclicksurplusfunds.com';

const PUBLIC_PATHS = [
  '/',
  '/search',
  '/search/results',
  '/states',
  '/help',
  '/about',
  '/contact',
  '/trust',
  '/upgrade',
];

Deno.serve(async (_req) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const urls = PUBLIC_PATHS.map((path) => {
      const priority = path === '/' ? '1.0' : path === '/search' ? '0.9' : '0.7';
      const changefreq = path === '/search/results' ? 'daily' : 'weekly';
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