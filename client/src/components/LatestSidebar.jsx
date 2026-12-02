import React from 'react';
import { getArticleImage } from '../utils/articleHelpers';

export default function LatestSidebar({ articles, onOpenArticle }) {
  return (
    <aside className="ns-latest-sidebar" aria-label="Editor's Pick">
      <div className="ns-section-heading">
        <h2>Editor&apos;s Pick</h2>
        <span className="ns-live-pill">
          <span className="ns-live-dot" aria-hidden="true" />
          Curated
        </span>
      </div>

      <div className="ns-latest-list">
        {articles.map((article) => (
          <div
            key={article.id}
            className="ns-latest-item ns-editor-item"
            onClick={() => onOpenArticle(article)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenArticle(article);
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`Read article: ${article.title}`}
          >
            <div className="ns-editor-text">
              <div className="ns-latest-top">
                <span className="ns-category-tag" style={{ marginBottom: 0 }}>
                  {article.categoryLabel}
                </span>
                <span className="ns-latest-time">{article.timeAgo}</span>
              </div>
              <h3 className="ns-latest-title">{article.title}</h3>
            </div>

            <div className="ns-editor-thumb-wrap">
              <img
                src={getArticleImage(article)}
                alt={article.title}
                loading="lazy"
              />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
