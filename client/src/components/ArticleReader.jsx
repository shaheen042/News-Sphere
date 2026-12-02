import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import { getArticleImage } from '../utils/articleHelpers';

export default function ArticleReader({
  article,
  relatedArticles,
  onClose,
  onOpenArticle,
}) {
  const [fontSize, setFontSize] = useState(18);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [article?.id, onClose]);

  if (!article) return null;

  const formattedDate = new Date(article.published_at).toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="ns-reader-page" aria-label={article.title}>
      <div className="ns-reader-bar">
        <div className="ns-reader-bar-inner">
          <button type="button" className="ns-back-btn" onClick={onClose}>
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="ns-reader-controls">
            <span className="ns-meta" style={{ marginRight: 8 }}>
              <Clock size={13} />
              {article.readTime || '4 min read'}
            </span>
            <button
              type="button"
              className="ns-font-btn"
              onClick={() => setFontSize((s) => Math.max(15, s - 2))}
              aria-label="Decrease font size"
            >
              A-
            </button>
            <button
              type="button"
              className="ns-font-btn"
              onClick={() => setFontSize((s) => Math.min(24, s + 2))}
              aria-label="Increase font size"
            >
              A+
            </button>
          </div>
        </div>
      </div>

      <article className="ns-reader-article">
        <span className="ns-category-tag">{article.categoryLabel}</span>
        <h1 className="ns-reader-headline">{article.title}</h1>
        {article.summary && <p className="ns-reader-deck">{article.summary}</p>}

        <div className="ns-reader-byline">
          <div>
            By <span className="ns-meta-author">{article.author}</span> •{' '}
            <span>{article.source_name}</span>
          </div>
          <div>Published {formattedDate}</div>
        </div>

        <img
          src={getArticleImage(article)}
          alt={article.title}
          className="ns-reader-hero"
        />
        {article.image_caption && (
          <div className="ns-reader-caption">{article.image_caption}</div>
        )}

        <div className="ns-reader-body" style={{ fontSize: `${fontSize}px` }}>
          {Array.isArray(article.content) ? (
            article.content.map((block, idx) => {
              if (typeof block === 'object' && block.type === 'quote') {
                return <blockquote key={idx}>{block.text}</blockquote>;
              }
              return <p key={idx}>{block}</p>;
            })
          ) : (
            <p>{article.content}</p>
          )}
        </div>

        {relatedArticles.length > 0 && (
          <section className="ns-reader-related">
            <div className="ns-section-heading">
              <h2>More From News Sphere</h2>
            </div>
            <div className="ns-latest-list">
              {relatedArticles.map((rel) => (
                <div
                  key={rel.id}
                  className="ns-latest-item"
                  onClick={() => onOpenArticle(rel)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenArticle(rel);
                    }
                  }}
                >
                  <div className="ns-latest-top">
                    <span className="ns-category-tag" style={{ marginBottom: 0 }}>
                      {rel.categoryLabel}
                    </span>
                    <span className="ns-latest-time">{rel.timeAgo}</span>
                  </div>
                  <h3 className="ns-latest-title">{rel.title}</h3>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
