import { base44 } from '@/api/base44Client';

const DEFAULT_PAGE_SIZE = 500;
const MAX_PAGES = 400;

/**
 * Reads every record of an entity by walking the cursor.
 *
 * An entity read stops at 5,000 records, so one list() call silently drops the tail
 * of a larger table. Screens that rank, filter or join against the whole set — rather
 * than paging the display itself — call this so no record goes missing.
 *
 * Usage: await fetchAllRecords('CountyMetrics', { sort: '-created_date' })
 */
export async function fetchAllRecords(entityName, { sort = '-created_date', query = null, pageSize = DEFAULT_PAGE_SIZE } = {}) {
  const entity = base44.entities[entityName];
  const all = [];
  let cursor = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const opts = { sort, limit: pageSize, ...(cursor ? { cursor } : {}) };
    const res = query ? await entity.filter(query, opts) : await entity.list(opts);

    // Current builds return { items, next_cursor, has_more }; older ones return an array.
    const items = Array.isArray(res) ? res : (res?.items || []);
    all.push(...items);

    const next = Array.isArray(res) ? null : res?.next_cursor;
    if (!next || !res?.has_more || items.length === 0) break;
    cursor = next;
  }

  return all;
}