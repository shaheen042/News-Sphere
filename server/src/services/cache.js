import NodeCache from 'node-cache';

/**
 * In-memory response cache (60s TTL) for sub-200ms API responses.
 */
export const apiCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

/**
 * Fallback in-memory article store used when Supabase credentials
 * are not yet configured in server/.env.
 */
export const memoryStore = {
  articles: [],
  lastIngestedAt: null,
};

export function clearArticleCache() {
  apiCache.flushAll();
}
