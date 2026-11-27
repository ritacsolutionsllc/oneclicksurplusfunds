/**
 * Cursor paging for whole-table reads.
 *
 * An entity read stops at 5,000 records, so a single list() call silently drops the
 * tail of a larger table. Functions that genuinely need every record — a scraping
 * work queue, a crawl rotation pool, a model training set — walk the cursor here
 * instead, so nothing is lost as the table grows.
 *
 * Shared by countyScrapeQueue, crawlCountyWebsites and retrainModel.
 */

const DEFAULT_PAGE_SIZE = 500;

// Safety valve: 400 pages at 500 rows is 200k records. A repeated or stalled cursor
// must never turn into an unbounded loop inside a request.
const MAX_PAGES = 400;

export type PagingOptions = {
  /** Sort passed straight to the entity read. Defaults to newest first. */
  sort?: string;
  /** Rows per request. 500 keeps each round trip small without excessive chatter. */
  pageSize?: number;
  /** Optional filter query; when set the read uses filter() instead of list(). */
  query?: Record<string, any> | null;
};

export async function listAllRecords(entity: any, options: PagingOptions = {}): Promise<any[]> {
  const sort = options.sort || '-created_date';
  const pageSize = options.pageSize || DEFAULT_PAGE_SIZE;
  const all: any[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const opts: Record<string, any> = { sort, limit: pageSize };
    if (cursor) opts.cursor = cursor;

    const res = options.query
      ? await entity.filter(options.query, opts)
      : await entity.list(opts);

    // Current builds return { items, next_cursor, has_more }; older ones return an array.
    const items = Array.isArray(res) ? res : (res?.items || []);
    all.push(...items);

    const next = Array.isArray(res) ? null : res?.next_cursor;
    if (!next || !res?.has_more || items.length === 0) break;
    cursor = next;
  }

  return all;
}