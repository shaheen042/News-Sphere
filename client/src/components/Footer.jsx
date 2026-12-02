import React from 'react';

export default function Footer({ onSelectCategory, onResetHome }) {
  return (
    <footer className="ns-footer">
      <div className="ns-container">
        <div className="ns-footer-grid">
          <div>
            <button
              type="button"
              className="ns-brand"
              style={{ fontSize: 24 }}
              onClick={onResetHome}
            >
              News<span>Sphere</span>
            </button>
            <p className="ns-footer-brand-desc">
              Independent journalism, ground reporting, and curated analysis
              covering India and the world.
            </p>
            <span className="ns-live-pill">
              <span className="ns-live-dot" aria-hidden="true" />
              Live Edition
            </span>
          </div>

          <div>
            <h3 className="ns-footer-heading">Sections</h3>
            <ul className="ns-footer-links">
              {[
                { id: 'latest', label: 'The Latest' },
                { id: 'trending', label: 'Trending' },
                { id: 'world', label: 'India & World' },
                { id: 'politics', label: 'Politics' },
                { id: 'business', label: 'Business' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="ns-footer-link"
                    onClick={() => onSelectCategory(item.id)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="ns-footer-heading">Culture &amp; Beats</h3>
            <ul className="ns-footer-links">
              {[
                { id: 'tech', label: 'Tech & Science' },
                { id: 'opinion', label: 'Opinion & Analysis' },
                { id: 'reel', label: 'The Reel' },
                { id: 'pulse', label: 'Pulse' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="ns-footer-link"
                    onClick={() => onSelectCategory(item.id)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="ns-footer-heading">About</h3>
            <ul className="ns-footer-links">
              <li>
                <button
                  type="button"
                  className="ns-footer-link"
                  onClick={onResetHome}
                >
                  About News Sphere
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ns-footer-link"
                  onClick={() => onSelectCategory('opinion')}
                >
                  Editorial Desk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ns-footer-link"
                  onClick={() => onSelectCategory('latest')}
                >
                  Newsroom Updates
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ns-footer-link"
                  onClick={onResetHome}
                >
                  Terms &amp; Privacy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="ns-footer-bottom">
          <span>&copy; {new Date().getFullYear()} News Sphere. All rights reserved.</span>
          <span>India &amp; Global Edition</span>
        </div>
      </div>
    </footer>
  );
}
