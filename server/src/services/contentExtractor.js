import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

/**
 * Converts HTML into clean paragraph strings for in-page reading.
 */
export function htmlToParagraphs(html) {
  if (!html) return [];
  try {
    const dom = new JSDOM(`<body>${html}</body>`);
    const blocks = Array.from(
      dom.window.document.querySelectorAll('p, blockquote, h2, h3')
    );
    const parsed = blocks
      .map((el) => {
        const text = el.textContent?.replace(/\s+/g, ' ').trim();
        if (!text || text.length < 20) return null;
        if (el.tagName === 'BLOCKQUOTE') {
          return { type: 'quote', text };
        }
        return text;
      })
      .filter(Boolean);

    if (parsed.length > 0) return parsed;

    const plain = dom.window.document.body.textContent?.replace(/\s+/g, ' ').trim();
    return plain ? [plain] : [];
  } catch {
    return [];
  }
}

/**
 * Fetches an external article URL and extracts clean full-text content
 * using Mozilla Readability so users never have to leave News Sphere.
 */
export async function extractFullArticle(url) {
  if (!url) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; NewsSphereBot/1.0; +http://localhost:5000)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    if (!res.ok) return null;

    const html = await res.text();
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const parsed = reader.parse();

    if (!parsed || !parsed.content) return null;

    const paragraphs = htmlToParagraphs(parsed.content);
    if (paragraphs.length === 0) return null;

    return {
      paragraphs,
      byline: parsed.byline || null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
