import React from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORIES } from '../data/mockArticles';

export default function Header({
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onResetHome,
}) {
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <>
      <div className="ns-topbar">
        <div className="ns-topbar-inner">
          <span>{todayLabel} • Independent Real-Time Aggregator</span>
          <span className="ns-live-pill">
            <span className="ns-live-dot" aria-hidden="true" />
            Live Feed • Open Access
          </span>
        </div>
      </div>

      <header className="ns-header">
        <div className="ns-container">
          <div className="ns-masthead">
            <div className="ns-brand-wrap">
              <button
                type="button"
                className="ns-brand"
                onClick={onResetHome}
                aria-label="News Sphere Home"
              >
                News<span>Sphere</span>
              </button>
              <span className="ns-tagline">Real-time journalism, uncluttered</span>
            </div>

            <form
              className="ns-search-form"
              onSubmit={(e) => e.preventDefault()}
              role="search"
            >
              <Search size={15} color="#6e6e6e" aria-hidden="true" />
              <input
                type="text"
                className="ns-search-input"
                placeholder="Search headlines, topics..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label="Search news articles"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="ns-search-clear"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </form>
          </div>

          <nav className="ns-nav" aria-label="News Categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`ns-nav-item ${activeCategory === cat.id ? 'active' : ''}`}
                onClick={() => onSelectCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
