import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import ArticleCard from './components/ArticleCard';
import LatestSidebar from './components/LatestSidebar';
import ArticleReader from './components/ArticleReader';
import { CATEGORIES, MOCK_ARTICLES } from './data/mockArticles';
import { getArticleImage, shuffleArray } from './utils/articleHelpers';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function HomeDashboard({ articles, onOpenArticle, onSelectCategory }) {
  // Shuffle on mount/refresh so the Hero and Top Stories rotate cleanly without duplicates
  const rotatedPool = useMemo(() => {
    const withImages = articles.filter((a) => a.image_url);
    const pool = withImages.length >= 6 ? withImages : articles;
    return shuffleArray(pool);
  }, [articles]);

  const usedIds = new Set();

  const heroArticle = rotatedPool[0] || articles[0] || MOCK_ARTICLES[0];
  if (heroArticle?.id) usedIds.add(heroArticle.id);

  const secondaryStories = rotatedPool
    .filter((a) => !usedIds.has(a.id))
    .slice(0, 4);
  secondaryStories.forEach((a) => usedIds.add(a.id));

  // Editor's Pick sidebar with thumbnails (disjoint from hero & secondary)
  const editorsPick = articles
    .filter((a) => !usedIds.has(a.id))
    .slice(0, 6);
  editorsPick.forEach((a) => usedIds.add(a.id));

  const opinionPool = articles.filter(
    (a) => a.category === 'opinion' && !usedIds.has(a.id)
  );
  const opinionStories =
    opinionPool.length >= 3
      ? opinionPool.slice(0, 3)
      : MOCK_ARTICLES.filter((a) => a.category === 'opinion');
  opinionStories.forEach((a) => usedIds.add(a.id));

  const stripStories = articles
    .filter((a) => !usedIds.has(a.id))
    .slice(0, 4);

  return (
    <>
      <section className="ns-above-fold" aria-label="Top Stories">
        <div className="ns-lead-col">
          <article
            className="ns-hero-card"
            onClick={() => onOpenArticle(heroArticle)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenArticle(heroArticle);
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`Read lead story: ${heroArticle.title}`}
          >
            <div className="ns-hero-img-wrap">
              <img
                src={getArticleImage(heroArticle)}
                alt={heroArticle.title}
              />
            </div>
            <span className="ns-category-tag">
              Lead Story • {heroArticle.categoryLabel}
            </span>
            <h1 className="ns-hero-title">{heroArticle.title}</h1>
            <p className="ns-hero-summary">{heroArticle.summary}</p>
            <div className="ns-meta">
              <span className="ns-meta-author">{heroArticle.author}</span>
              <span>•</span>
              <span>{heroArticle.timeAgo}</span>
              <span>•</span>
              <span>{heroArticle.readTime}</span>
            </div>
          </article>

          <div className="ns-secondary-grid">
            {secondaryStories.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onOpenArticle={onOpenArticle}
              />
            ))}
          </div>
        </div>

        <LatestSidebar articles={editorsPick} onOpenArticle={onOpenArticle} />
      </section>

      <section className="ns-opinion-band" aria-label="Opinion and Analysis">
        <div
          className="ns-section-heading"
          style={{ borderTop: 'none', paddingTop: 0 }}
        >
          <h2>Opinion &amp; Analysis</h2>
          <button
            type="button"
            className="ns-nav-item"
            style={{ padding: 0, fontSize: 12, color: 'var(--accent)' }}
            onClick={() => onSelectCategory('opinion')}
          >
            View all →
          </button>
        </div>

        <div className="ns-opinion-grid">
          {opinionStories.map((item) => (
            <article
              key={item.id}
              className="ns-opinion-card"
              onClick={() => onOpenArticle(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenArticle(item);
                }
              }}
              tabIndex={0}
              role="button"
            >
              <span className="ns-category-tag">Opinion</span>
              <h3 className="ns-card-title">{item.title}</h3>
              <p className="ns-card-summary">{item.summary}</p>
              <div className="ns-opinion-author-row">
                <div className="ns-avatar-circle">
                  {item.authorInitials || item.author.slice(0, 2).toUpperCase()}
                </div>
                <div className="ns-meta">
                  <span className="ns-meta-author">{item.author}</span>
                  <span>•</span>
                  <span>{item.timeAgo}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="ns-strip-section" aria-label="Culture and Pulse">
        <div className="ns-section-heading">
          <h2>More Across News Sphere</h2>
        </div>
        <div className="ns-strip-grid">
          {stripStories.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onOpenArticle={onOpenArticle}
              showSummary={false}
            />
          ))}
        </div>
      </section>
    </>
  );
}

function FilteredListPage({ articles, mode, onOpenArticle, onBackHome }) {
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const activeCat = mode === 'search' ? 'all' : categoryId || 'all';

  const [categoryPool, setCategoryPool] = useState([]);
  const [visibleCount, setVisibleCount] = useState(12);
  const sentinelRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setVisibleCount(12);

    let active = true;
    const apiUrl =
      mode === 'search' && query
        ? `${API_BASE}/api/articles?q=${encodeURIComponent(query)}&limit=100`
        : `${API_BASE}/api/articles?category=${encodeURIComponent(activeCat)}&limit=100`;

    fetch(apiUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.articles) {
          setCategoryPool(data.articles);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [activeCat, query, mode]);

  const filtered = useMemo(() => {
    const baseList = categoryPool.length > 0 ? categoryPool : articles;
    const q = query.toLowerCase();

    return baseList.filter((item) => {
      const matchesCat =
        activeCat === 'all' ||
        activeCat === 'latest' ||
        (activeCat === 'trending' &&
          (item.is_trending ||
            ['art-1', 'art-2', 'art-4', 'art-6', 'art-11', 'art-5'].includes(item.id))) ||
        item.category === activeCat;

      const matchesQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.summary && item.summary.toLowerCase().includes(q)) ||
        (item.author && item.author.toLowerCase().includes(q)) ||
        (item.categoryLabel && item.categoryLabel.toLowerCase().includes(q));

      return matchesCat && matchesQ;
    });
  }, [categoryPool, articles, activeCat, query]);

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  // Automatically load more stories as user scrolls down
  useEffect(() => {
    if (!hasMore || !sentinelRef.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => prev + 10);
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, visibleCount]);

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.id === activeCat)?.label || 'Stories';

  return (
    <section aria-label="Filtered Articles">
      <div className="ns-filtered-header">
        <h1 className="ns-filtered-title">
          {mode === 'search' ? `Search: “${query}”` : activeCategoryLabel}
        </h1>
        <button type="button" className="ns-back-btn" onClick={onBackHome}>
          ← Back to Home
        </button>
      </div>

      {visibleItems.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', padding: '32px 0' }}>
          No articles matched your filter. Try another keyword or category.
        </p>
      ) : (
        <>
          <div className="ns-filtered-list">
            {visibleItems.map((article, idx) => (
              <article
                key={article.id}
                className={
                  activeCat === 'trending' && mode !== 'search'
                    ? 'ns-trending-row'
                    : 'ns-filtered-row'
                }
                onClick={() => onOpenArticle(article)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenArticle(article);
                  }
                }}
                tabIndex={0}
                role="button"
              >
                {activeCat === 'trending' && mode !== 'search' && (
                  <div className="ns-trending-rank">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                )}
                <img
                  src={getArticleImage(article)}
                  alt={article.title}
                  className="ns-filtered-thumb"
                  loading="lazy"
                />
                <div>
                  <span className="ns-category-tag">{article.categoryLabel}</span>
                  <h2 className="ns-card-title">{article.title}</h2>
                  <p className="ns-card-summary">{article.summary}</p>
                  <div className="ns-meta">
                    <span className="ns-meta-author">{article.author}</span>
                    <span>•</span>
                    <span>{article.timeAgo}</span>
                    <span>•</span>
                    <span>{article.readTime}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="ns-load-more-wrap">
              <button
                type="button"
                className="ns-load-more-btn"
                onClick={() => setVisibleCount((prev) => prev + 10)}
              >
                Load more stories ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function ArticlePage({ articles, onOpenArticle, onBack }) {
  const { id } = useParams();
  const initial = articles.find((a) => String(a.id) === String(id)) || null;
  const [article, setArticle] = useState(initial);

  useEffect(() => {
    const found = articles.find((a) => String(a.id) === String(id)) || null;
    setArticle(found);

    if (!id || String(id).startsWith('art-')) return;

    let active = true;
    fetch(`${API_BASE}/api/articles/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.article) {
          setArticle(data.article);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [id, articles]);

  const related = useMemo(
    () => articles.filter((a) => String(a.id) !== String(id)).slice(0, 4),
    [articles, id]
  );

  if (!article) {
    return (
      <div style={{ padding: '48px 0', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Article not found.</p>
        <button type="button" className="ns-back-btn" onClick={onBack}>
          ← Back
        </button>
      </div>
    );
  }

  return (
    <ArticleReader
      article={article}
      relatedArticles={related}
      onClose={onBack}
      onOpenArticle={onOpenArticle}
    />
  );
}

export default function App() {
  const [articles, setArticles] = useState(MOCK_ARTICLES);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/articles?limit=100`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.articles?.length > 0) {
          setArticles(data.articles);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeCategory = useMemo(() => {
    if (location.pathname.startsWith('/category/')) {
      return location.pathname.replace('/category/', '');
    }
    return 'all';
  }, [location.pathname]);

  const searchQuery =
    location.pathname === '/search' ? searchParams.get('q') || '' : '';

  const handleSelectCategory = useCallback(
    (catId) => {
      if (catId === 'all') {
        navigate('/');
      } else {
        navigate(`/category/${catId}`);
      }
    },
    [navigate]
  );

  const handleSearchChange = useCallback(
    (value) => {
      if (value.trim()) {
        navigate(`/search?q=${encodeURIComponent(value)}`, {
          replace: location.pathname === '/search',
        });
      } else {
        navigate('/');
      }
    },
    [navigate, location.pathname]
  );

  const handleOpenArticle = useCallback(
    (article) => {
      if (article?.id) {
        navigate(`/article/${article.id}`);
      }
    },
    [navigate]
  );

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  }, [navigate]);

  const isArticleRoute = location.pathname.startsWith('/article/');

  return (
    <div className="ns-app">
      {!isArticleRoute && (
        <Header
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onResetHome={() => navigate('/')}
        />
      )}

      <main className={isArticleRoute ? '' : 'ns-main'}>
        <div className={isArticleRoute ? '' : 'ns-container'}>
          <Routes>
            <Route
              path="/"
              element={
                <HomeDashboard
                  articles={articles}
                  onOpenArticle={handleOpenArticle}
                  onSelectCategory={handleSelectCategory}
                />
              }
            />
            <Route
              path="/category/:categoryId"
              element={
                <FilteredListPage
                  articles={articles}
                  mode="category"
                  onOpenArticle={handleOpenArticle}
                  onBackHome={() => navigate('/')}
                />
              }
            />
            <Route
              path="/search"
              element={
                <FilteredListPage
                  articles={articles}
                  mode="search"
                  onOpenArticle={handleOpenArticle}
                  onBackHome={() => navigate('/')}
                />
              }
            />
            <Route
              path="/article/:id"
              element={
                <ArticlePage
                  articles={articles}
                  onOpenArticle={handleOpenArticle}
                  onBack={handleBack}
                />
              }
            />
            <Route
              path="*"
              element={
                <HomeDashboard
                  articles={articles}
                  onOpenArticle={handleOpenArticle}
                  onSelectCategory={handleSelectCategory}
                />
              }
            />
          </Routes>
        </div>
      </main>

      {!isArticleRoute && (
        <Footer
          onSelectCategory={handleSelectCategory}
          onResetHome={() => navigate('/')}
        />
      )}
    </div>
  );
}
