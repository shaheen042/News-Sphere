import cron from 'node-cron';
import crypto from 'crypto';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';
import { fetchAllRealTimeNews } from '../services/newsFetcher.js';
import { clearArticleCache, memoryStore } from '../services/cache.js';

export async function runIngestion() {
  console.log('[Ingest] Fetching real-time news...');
  const articles = await fetchAllRealTimeNews();
  if (articles.length === 0) {
    console.log('[Ingest] No new articles fetched.');
    return { count: 0 };
  }

  if (isSupabaseConfigured()) {
    const { error } = await supabase
      .from('articles')
      .upsert(articles, { onConflict: 'source_url', ignoreDuplicates: false });

    if (error) {
      console.error('[Ingest Supabase Error]:', error.message);
      return { count: 0, error: error.message };
    }
  } else {
    // Fallback in-memory store when Supabase keys are not yet set
    const existingUrls = new Set(memoryStore.articles.map((a) => a.source_url));
    const fresh = articles
      .filter((a) => !existingUrls.has(a.source_url))
      .map((a) => ({
        ...a,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      }));

    memoryStore.articles = [...fresh, ...memoryStore.articles]
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
      .slice(0, 120);
  }

  memoryStore.lastIngestedAt = new Date().toISOString();
  clearArticleCache();
  console.log(`[Ingest] Synced ${articles.length} articles.`);
  return { count: articles.length };
}

export function startIngestionCron() {
  // Run once on server startup
  runIngestion().catch((err) => console.error('[Ingest Startup Error]:', err));

  // Schedule every 10 minutes
  cron.schedule('*/10 * * * *', () => {
    runIngestion().catch((err) => console.error('[Ingest Cron Error]:', err));
  });
}
