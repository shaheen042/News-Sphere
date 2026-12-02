-- News Sphere Database Schema (No Authentication Required)
-- Run this in Supabase Dashboard -> SQL Editor -> New Query

CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT,
  content TEXT,                          -- Full article text/paragraphs for in-page reading
  image_url TEXT,
  image_caption TEXT,
  source_name TEXT NOT NULL,
  source_url TEXT UNIQUE NOT NULL,       -- Deduplication key
  author TEXT DEFAULT 'News Desk',
  category TEXT NOT NULL DEFAULT 'world',
  category_label TEXT NOT NULL DEFAULT 'India & World',
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_featured BOOLEAN DEFAULT FALSE,
  is_trending BOOLEAN DEFAULT FALSE,
  content_fetched BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for sub-200ms query performance
CREATE INDEX IF NOT EXISTS idx_articles_published
  ON articles (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_articles_category_published
  ON articles (category, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_articles_trending
  ON articles (is_trending, published_at DESC);

-- Full-text search vector for dynamic search
ALTER TABLE articles ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_articles_search
  ON articles USING GIN (search_vector);

-- Open Access: Public Read-Only RLS Policy (No Auth Required)
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON articles;
CREATE POLICY "Allow public read access" ON articles
  FOR SELECT USING (true);
