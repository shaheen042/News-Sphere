import Parser from 'rss-parser';
import { htmlToParagraphs } from './contentExtractor.js';

const rssParser = new Parser({
  timeout: 8000,
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['content:encoded', 'contentEncoded'],
    ],
  },
});

const CATEGORY_LABELS = {
  world: 'India & World',
  politics: 'Politics',
  business: 'Business',
  tech: 'Tech & Science',
  opinion: 'Opinion',
  reel: 'The Reel',
  pulse: 'Pulse',
};

function mapSectionToCategory(raw = '') {
  const s = raw.toLowerCase();
  if (s.includes('politic') || s.includes('uk-news') || s.includes('us-news')) return 'politics';
  if (s.includes('business') || s.includes('econom') || s.includes('money')) return 'business';
  if (s.includes('tech') || s.includes('science') || s.includes('environment')) return 'tech';
  if (s.includes('opinion') || s.includes('comment')) return 'opinion';
  if (s.includes('film') || s.includes('culture') || s.includes('books') || s.includes('art')) return 'reel';
  if (s.includes('health') || s.includes('society') || s.includes('life')) return 'pulse';
  return 'world';
}

function normalizeArticle(raw) {
  const category = raw.category || 'world';
  return {
    title: raw.title?.trim(),
    summary: raw.summary?.trim() || '',
    content: raw.content || null,
    image_url: raw.image_url || null,
    image_caption: raw.image_caption || null,
    source_name: raw.source_name || 'News Sphere',
    source_url: raw.source_url,
    author: raw.author || 'News Desk',
    category,
    category_label: CATEGORY_LABELS[category] || 'India & World',
    published_at: raw.published_at || new Date().toISOString(),
    is_featured: Boolean(raw.is_featured),
    is_trending: Boolean(raw.is_trending),
    content_fetched: Boolean(raw.content && raw.content.length > 0),
  };
}

/**
 * 1. The Guardian Open Platform API (Full body included!)
 */
async function fetchFromGuardian(apiKey) {
  if (!apiKey) return [];
  try {
    const urls = [
      `https://content.guardianapis.com/search?api-key=${encodeURIComponent(apiKey)}&tag=world/india&show-fields=headline,trailText,byline,thumbnail,body&page-size=10&order-by=newest`,
      `https://content.guardianapis.com/search?api-key=${encodeURIComponent(apiKey)}&show-fields=headline,trailText,byline,thumbnail,body&page-size=15&order-by=newest`,
    ];

    const responses = await Promise.all(urls.map((u) => fetch(u)));
    const jsons = await Promise.all(
      responses.map((r) => (r.ok ? r.json() : null))
    );
    const results = jsons.flatMap((d) => d?.response?.results || []);

    return results.map((item, idx) => {
      const cat = mapSectionToCategory(item.sectionId || item.sectionName);
      const paragraphs = htmlToParagraphs(item.fields?.body);
      return normalizeArticle({
        title: item.fields?.headline || item.webTitle,
        summary: item.fields?.trailText?.replace(/<[^>]+>/g, '') || '',
        content: paragraphs.length ? JSON.stringify(paragraphs) : null,
        image_url: item.fields?.thumbnail || null,
        source_name: 'The Guardian',
        source_url: item.webUrl,
        author: item.fields?.byline || 'Guardian Staff',
        category: cat,
        published_at: item.webPublicationDate,
        is_featured: idx === 0,
        is_trending: idx < 6,
      });
    });
  } catch (err) {
    console.error('[Guardian Fetch Error]:', err.message);
    return [];
  }
}

/**
 * 2. GNews API (Free multi-source headlines)
 */
async function fetchFromGNews(apiKey) {
  if (!apiKey) return [];
  try {
    const url = `https://gnews.io/api/v4/top-headlines?lang=en&country=in&max=10&apikey=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    const articles = data?.articles || [];

    return articles.map((item, idx) =>
      normalizeArticle({
        title: item.title,
        summary: item.description || '',
        content: item.content ? JSON.stringify([item.content]) : null,
        image_url: item.image || null,
        source_name: item.source?.name || 'GNews',
        source_url: item.url,
        author: item.source?.name || 'Wire Desk',
        category: idx % 2 === 0 ? 'world' : 'business',
        published_at: item.publishedAt,
        is_trending: idx < 4,
      })
    );
  } catch (err) {
    console.error('[GNews Fetch Error]:', err.message);
    return [];
  }
}

/**
 * 3. Direct Public RSS Feeds (100% Free, Zero API Keys Required)
 */
async function fetchFromPublicRss() {
  const feeds = [
    { url: 'https://www.thehindu.com/news/national/feeder/default.rss', source: 'The Hindu', cat: 'world' },
    { url: 'https://indianexpress.com/section/india/feed/', source: 'Indian Express', cat: 'politics' },
    { url: 'https://feeds.feedburner.com/ScrollinArticles.rss', source: 'Scroll.in', cat: 'world' },
    { url: 'https://www.thehindu.com/business/feeder/default.rss', source: 'The Hindu Business', cat: 'business' },
    { url: 'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml', source: 'BBC India', cat: 'world' },
    { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', source: 'BBC Tech', cat: 'tech' },
    { url: 'https://feeds.npr.org/1001/rss.xml', source: 'NPR News', cat: 'opinion' },
  ];

  const collected = [];
  await Promise.all(
    feeds.map(async (feed) => {
      try {
        const parsed = await rssParser.parseURL(feed.url);
        const items = (parsed.items || []).slice(0, 6);
        items.forEach((item, idx) => {
          if (!item.link || !item.title) return;
          const img =
            item.mediaThumbnail?.$?.url ||
            item.mediaContent?.$?.url ||
            item.enclosure?.url ||
            null;
          const rawHtml = item.contentEncoded || item.content || '';
          const paragraphs = htmlToParagraphs(rawHtml);

          collected.push(
            normalizeArticle({
              title: item.title,
              summary: item.contentSnippet?.slice(0, 220) || '',
              content: paragraphs.length ? JSON.stringify(paragraphs) : null,
              image_url: img,
              source_name: feed.source,
              source_url: item.link,
              author: item.creator || feed.source,
              category: feed.cat,
              published_at: item.isoDate || new Date().toISOString(),
              is_featured: feed.cat === 'world' && idx === 0,
              is_trending: idx < 2,
            })
          );
        });
      } catch (err) {
        console.warn(`[RSS Skip ${feed.source}]:`, err.message);
      }
    })
  );

  return collected;
}

/**
 * Aggregates all configured sources and deduplicates by source_url.
 */
export async function fetchAllRealTimeNews() {
  const [guardian, gnews, rss] = await Promise.all([
    fetchFromGuardian(process.env.GUARDIAN_API_KEY?.trim()),
    fetchFromGNews(process.env.GNEWS_API_KEY?.trim()),
    fetchFromPublicRss(),
  ]);

  const combined = [...guardian, ...gnews, ...rss];
  const seen = new Set();
  return combined.filter((item) => {
    if (!item.source_url || !item.title || seen.has(item.source_url)) return false;
    seen.add(item.source_url);
    return true;
  });
}
