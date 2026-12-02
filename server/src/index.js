import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import articlesRouter from './routes/articles.js';
import { isSupabaseConfigured } from './config/supabase.js';
import { memoryStore, apiCache } from './services/cache.js';
import { startIngestionCron } from './jobs/ingestCron.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5000';

app.use(cors({ origin: CLIENT_ORIGIN.split(',').map((o) => o.trim()) }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    supabaseConfigured: isSupabaseConfigured(),
    lastIngestedAt: memoryStore.lastIngestedAt,
    cacheStats: apiCache.getStats(),
  });
});

app.use('/api/articles', articlesRouter);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`News Sphere API running at http://localhost:${PORT}`);
    startIngestionCron();
  });
}

export default app;
