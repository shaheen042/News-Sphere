import React from 'react';
import { getArticleImage } from '../utils/articleHelpers';

export default function ArticleCard({ article, onOpenArticle, showSummary = true }) {
  return (
    <article
      className="ns-card"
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
      <div className="ns-card-img-wrap">
        <img src={getArticleImage(article)} alt={article.title} loading="lazy" />
      </div>
      <span className="ns-category-tag">{article.categoryLabel}</span>
      <h3 className="ns-card-title">{article.title}</h3>
      {showSummary && article.summary && (
        <p className="ns-card-summary">{article.summary}</p>
      )}
      <div className="ns-meta">
        <span className="ns-meta-author">{article.author}</span>
        <span>•</span>
        <span>{article.timeAgo}</span>
      </div>
    </article>
  );
}
