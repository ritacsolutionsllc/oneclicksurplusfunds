// Public site address, used in emails and other links built without a page request.
// Changing the primary domain for the functions means changing this one line.
export const SITE_URL = 'https://surplusclickit.com';

// The domain that served the request, from the platform-set header only. Never read it from the
// request body, Host or Origin, so a crafted request cannot send a payer to another site.
export function appOrigin(req: Request): string | null {
  try {
    const u = new URL(req.headers.get('X-Base44-App-Url') || '');
    return u.protocol === 'https:' ? u.origin : null;
  } catch (_) {
    return null;
  }
}
