import { base44 } from '@/api/base44Client';

export function trackBook(eventName, properties = {}) {
  base44.analytics.track({ eventName, properties });
}