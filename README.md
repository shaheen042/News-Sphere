# News Sphere

An open-access, real-time news aggregator with a **Scroll.in-inspired dark editorial UI**, built with **React.js, Node.js, Express.js, and Supabase**.

News Sphere curates Indian and global journalism across categories, supports dynamic search and infinite-scroll filtering, and lets users read **full articles directly inside the app** without external redirects or login walls.

---

## Key Features

- **Editorial Broadsheet UI**: Dark charcoal theme (`#111111`), `Source Serif 4` + `Inter` typography, asymmetric 12-column homepage grid, rotating lead story on refresh, and an **Editor's Pick** sidebar with thumbnails.
- **Zero Authentication**: Completely open access—no sign-up or login required.
- **Real-Time Multi-Source Ingestion**:
  - **The Guardian Open Platform API** (full article body included)
  - **GNews API** (`country=in` for Indian headlines)
  - **Direct RSS Feeds** (*The Hindu*, *The Indian Express*, *Scroll.in*, *BBC India*, *BBC Tech*, *NPR*) — works out of the box even without API keys.
- **In-Page Full Article Reader**: Clicking any headline opens the complete formatted article inside News Sphere. If a source only provides a snippet, the backend extracts and caches the clean full text on demand using `@mozilla/readability`.
- **Dynamic Routing & History**: Dedicated URLs for `/`, `/category/:categoryId` (including **Trending** and **The Latest**), `/search?q=...`, and `/article/:id` with full browser Back/Forward support.
- **Sub-200ms API Performance**: Indexed Supabase PostgreSQL queries paired with in-memory `node-cache` (60s TTL).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite (port `5000`), React Router DOM, Lucide React, Editorial CSS |
| **Backend** | Node.js, Express.js (port `5001`), `node-cron`, `node-cache`, `rss-parser`, `@mozilla/readability`, `jsdom` |
| **Database** | Supabase (PostgreSQL, GIN full-text search index, public read-only RLS) |

---

## Architecture & Workflow

```mermaid
flowchart LR
    Sources["Free News APIs & RSS\n(Guardian, GNews, The Hindu, Indian Express, Scroll.in)"] -->|"Cron every 10 min"| Ingest["ingestCron.js\nDeduplicate & Normalize"]
    Ingest -->|"Upsert by source_url"| DB["Supabase PostgreSQL\n(articles table)"]
    Client["React Frontend\n(localhost:5000)"] -->|"/api/* proxy"| API["Express API\n(localhost:5001)"]
    API -->|"1. Check 60s Cache"| Cache["node-cache (<200ms)"]
    API -->|"2. Query on miss"| DB
    API -->|"3. On-demand full text"| Reader["@mozilla/readability\n(In-Page Reader)"]
```

### How Data Flows
1. **Background Ingestion**: On server startup and every 10 minutes (`server/src/jobs/ingestCron.js`), `newsFetcher.js` pulls latest stories from Guardian, GNews, and RSS feeds, normalizes categories, deduplicates by `source_url`, and upserts them into Supabase.
2. **Fast Cached Reads**: When the frontend loads `/`, `/category/:id`, or `/search`, Express checks `node-cache` first and otherwise queries indexed Supabase columns (`published_at`, `category`, `is_trending`, `search_vector`).
3. **In-Page Full Reading**: Clicking a headline navigates to `/article/:id`. If `content_fetched` is `false`, `GET /api/articles/:id` fetches the source page, extracts the clean article paragraphs with `@mozilla/readability`, saves them back to Supabase, and renders them inside `ArticleReader.jsx`.

---

## Project Structure

```text
news-sphere/
├── client/                         # React + Vite Frontend (port 5000)
│   ├── public/favicon.svg          # Custom NS editorial favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx          # Sticky masthead, live date, search & category nav
│   │   │   ├── ArticleCard.jsx     # Editorial story card
│   │   │   ├── LatestSidebar.jsx   # "Editor's Pick" sidebar with thumbnails
│   │   │   ├── ArticleReader.jsx   # In-page full article reader (A-/A+ controls, Back)
│   │   │   └── Footer.jsx          # Multi-column editorial footer
│   │   ├── data/mockArticles.js    # Categories & offline fallback dataset
│   │   ├── styles/editorial.css    # Dark broadsheet theme & responsive grid
│   │   ├── utils/articleHelpers.js # Fallback images & homepage shuffle
│   │   ├── App.jsx                 # Routes, infinite scroll, and dashboard layout
│   │   └── main.jsx                # BrowserRouter entry
│   └── vite.config.js              # Port 5000 + /api proxy to 5001
│
└── server/                         # Node.js + Express Backend (port 5001)
    ├── src/
    │   ├── config/supabase.js      # Supabase client + env loader
    │   ├── jobs/ingestCron.js      # Startup & 10-minute ingestion scheduler
    │   ├── routes/articles.js      # REST API + on-demand full-text extraction
    │   ├── services/
    │   │   ├── cache.js            # NodeCache + in-memory fallback store
    │   │   ├── contentExtractor.js # Readability + JSDOM HTML parser
    │   │   └── newsFetcher.js      # Guardian, GNews & Indian/Global RSS adapters
    │   └── index.js                # Express app entry
    ├── supabase_schema.sql         # PostgreSQL table, indexes & RLS policy
    └── .env.example                # Environment variable template
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server status, Supabase connection status, last ingestion time, and cache stats |
| `GET` | `/api/articles` | List articles (supports `?category=`, `?q=`, `?limit=100`) |
| `GET` | `/api/articles/:id` | Fetch single article with full extracted content for in-page reading |
| `POST` | `/api/articles/ingest` | Manually trigger a real-time news sync |

---

## How to Run on Another Device

### Prerequisites
- **Node.js** v18+ and **npm**
- A free **Supabase** account ([supabase.com](https://supabase.com/))
- *(Optional)* Free API keys from [The Guardian Open Platform](https://open-platform.theguardian.com/access/) and [GNews](https://gnews.io/)

### 1. Clone the Repository
```bash
git clone https://github.com/shaheen042/News-Sphere.git
cd News-Sphere
```

### 2. Install Dependencies
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Set Up Supabase
1. Create a new project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** → **New Query**, paste the contents of `server/supabase_schema.sql`, and click **Run**.
3. Go to **Project Settings** → **Data API** (for your Project URL) and **API Keys** (for your `sb_secret_...` Secret key).

### 4. Configure Environment Variables
Create `server/.env` (you can copy `server/.env.example`):

```env
PORT=5001
CLIENT_ORIGIN=http://localhost:5000

SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-secret-key

# Optional free news API keys (RSS feeds work even if left blank)
GUARDIAN_API_KEY=
GNEWS_API_KEY=
NEWSDATA_API_KEY=
```

### 5. Start the Application
Open two terminals:

**Terminal 1 — Backend (`http://localhost:5001`)**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5000`)**
```bash
cd client
npm run dev
```

Visit **http://localhost:5000** in your browser. Verify the database connection anytime at **http://localhost:5001/api/health**.
