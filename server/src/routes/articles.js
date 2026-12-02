import express from 'express';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';
import { apiCache, memoryStore } from '../services/cache.js';
import { extractFullArticle } from '../services/contentExtractor.js';
import { runIngestion } from '../jobs/ingestCron.js';

const router = express.Router();

function formatRelativeTime(isoDate) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function parseContent(rawContent, fallbackSummary) {
  if (!rawContent) return fallbackSummary ? [fallbackSummary] : [];
  if (Array.isArray(rawContent)) return rawContent;
  try {
    const parsed = JSON.parse(rawContent);
    return Array.isArray(parsed) ? parsed : [String(rawContent)];
  } catch {
    return [String(rawContent)];
  }
}

function serializeArticle(row) {
  const contentBlocks = parseContent(row.content, row.summary);
  const wordCount = contentBlocks
    .map((b) => (typeof b === 'string' ? b : b.text || ''))
    .join(' ')
    .split(/\s+/).length;

  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    content: contentBlocks,
    image_url: row.image_url,
    image_caption: row.image_caption,
    source_name: row.source_name,
    source_url: row.source_url,
    author: row.author,
    category: row.category,
    categoryLabel: row.category_label || row.categoryLabel || 'News',
    published_at: row.published_at,
    timeAgo: formatRelativeTime(row.published_at),
    readTime: `${Math.max(2, Math.ceil(wordCount / 200))} min read`,
    is_featured: Boolean(row.is_featured),
    is_trending: Boolean(row.is_trending),
    content_fetched: Boolean(row.content_fetched),
  };
}

/**
 * GET /api/articles
 * Supports ?category=&q=&limit=&page=
 */
router.get('/', async (req, res) => {
  const category = (req.query.category || 'all').toString().toLowerCase();
  const q = (req.query.q || '').toString().trim();
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 60));
  const cacheKey = `articles:${category}:${q.toLowerCase()}:${limit}`;

  const cached = apiCache.get(cacheKey);
  if (cached) {
    return res.json({ cached: true, articles: cached });
  }

  try {
    // On serverless (Vercel), refresh real-time feeds if >10 mins since last sync
    if (process.env.VERCEL) {
      const staleMs = 10 * 60 * 1000;
      const last = memoryStore.lastIngestedAt
        ? new Date(memoryStore.lastIngestedAt).getTime()
        : 0;
      if (Date.now() - last > staleMs) {
        await runIngestion();
      }
    }

    let rows = [];

    if (isSupabaseConfigured()) {
      let query = supabase
        .from('articles')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(limit);

      if (category === 'trending') {
        query = query.eq('is_trending', true);
      } else if (category !== 'all' && category !== 'latest') {
        query = query.eq('category', category);
      }

      if (q) {
        query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      rows = data || [];
    } else {
      rows = memoryStore.articles.filter((item) => {
        const matchesCat =
          category === 'all' ||
          category === 'latest' ||
          (category === 'trending' && item.is_trending) ||
          item.category === category;
        const lowerQ = q.toLowerCase();
        const matchesQ =
          !lowerQ ||
          item.title.toLowerCase().includes(lowerQ) ||
          (item.summary && item.summary.toLowerCase().includes(lowerQ));
        return matchesCat && matchesQ;
      });
      rows = rows.slice(0, limit);
    }

    const formatted = rows.map(serializeArticle);
    apiCache.set(cacheKey, formatted);
    return res.json({ cached: false, articles: formatted });
  } catch (err) {
    console.error('[GET /api/articles Error]:', err.message);
    return res.status(500).json({ error: 'Failed to load articles' });
  }
});

/**
 * GET /api/articles/:id
 * Returns full article content for in-page reading (no external redirect).
 * Extracts & caches full body on first click if not yet fetched.
 */
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const cacheKey = `article:${id}`;
  const cached = apiCache.get(cacheKey);
  if (cached) {
    return res.json({ cached: true, article: cached });
  }

  try {
    let row = null;

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('id', id)
        .single();
      if (error || !data) {
        return res.status(404).json({ error: 'Article not found' });
      }
      row = data;
    } else {
      row = memoryStore.articles.find((a) => a.id === id);
      if (!row) {
        return res.status(404).json({ error: 'Article not found' });
      }
    }

    // On-demand full-text extraction if only summary/snippet exists
    if (!row.content_fetched && row.source_url) {
      const extracted = await extractFullArticle(row.source_url);
      if (extracted && extracted.paragraphs.length > 0) {
        const serialized = JSON.stringify(extracted.paragraphs);
        row.content = serialized;
        row.content_fetched = true;
        if (extracted.byline && !row.author) {
          row.author = extracted.byline;
        }

        if (isSupabaseConfigured()) {
          await supabase
            .from('articles')
            .update({
              content: serialized,
              content_fetched: true,
              author: row.author,
            })
            .eq('id', id);
        }
      }
    }

    const formatted = serializeArticle(row);
    apiCache.set(cacheKey, formatted, 300);
    return res.json({ cached: false, article: formatted });
  } catch (err) {
    console.error('[GET /api/articles/:id Error]:', err.message);
    return res.status(500).json({ error: 'Failed to load article' });
  }
});

/**
 * POST /api/articles/ingest
 * Triggers an immediate news refresh.
 */
router.post('/ingest', async (_req, res) => {
  const result = await runIngestion();
  return res.json(result);
});

export default router;
