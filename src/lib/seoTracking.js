import { base44 } from '@/api/base44Client';

// Fire-and-forget SEO page metrics. Goes through the trackSeoEvent backend function
// because SeoMetrics is admin-only (anonymous visitors can't read or write it).
export function trackSeoEvent(slug, event = 'view') {
  if (!slug) return;
  base44.functions.invoke('trackSeoEvent', { slug, event }).catch(() => {});
}
