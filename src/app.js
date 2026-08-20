import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { CURATED_QUOTES, getCategories, pickRandom } from './quotes.js';
import { generateQuote } from './generative.js';
import { createAuth } from './auth.js';
import { createCache } from './cache.js';
import { createRateLimiter } from './ratelimit.js';

function splitComma(value) {
  return value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
}

function parseOptions(req) {
  return {
    category: req.query.category || undefined,
    lang: req.query.lang || undefined,
    era: req.query.era || undefined,
    tone: req.query.tone || undefined,
    maxLength: req.query.max_length ? Number(req.query.max_length) : undefined,
    bannedAuthors: splitComma(req.query.banned_authors),
    excludeTopics: splitComma(req.query.exclude_topics),
  };
}

export function createApp(env) {
  const app = express();
  app.use(cors({ origin: env.allowedOrigins === '*' ? true : env.allowedOrigins }));
  app.use(express.json());

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const authenticate = createAuth(env.apiKey);
  const cache = createCache();
  const rateLimiter = createRateLimiter({ dailyLimit: env.generativeDailyLimit });

  const requireAuth = (req, res, next) => {
    if (authenticate(req)) return next();
    return res.status(401).json({ error: 'Unauthorized' });
  };

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', curated: CURATED_QUOTES.length });
  });

  app.get('/v1/categories', (req, res) => {
    res.json({ categories: getCategories(req.query.lang) });
  });

  app.get('/v1/quotes/random', (req, res) => {
    const quote = pickRandom(parseOptions(req));
    if (!quote) return res.status(404).json({ error: 'No quote matches the filters' });
    res.json({ ...quote, source: 'verified' });
  });

  app.get('/v1/quotes/generate', requireAuth, async (req, res) => {
    const clientId = req.get('authorization') || req.ip;
    if (!rateLimiter.consume(clientId)) {
      return res.status(429).json({ error: `Generative limit of ${env.generativeDailyLimit}/day reached` });
    }
    const options = parseOptions(req);
    const cacheKey = JSON.stringify(options);
    const cached = cache.get(cacheKey);
    if (cached) return res.json({ ...cached, source: 'generated', cached: true });

    const geminiKey = req.get('x-gemini-key') || req.query.gemini_key || env.geminiApiKey;
    if (!geminiKey) {
      return res.status(400).json({ error: 'No Gemini API key. Set GEMINI_API_KEY on the server or pass x-gemini-key header / gemini_key query param.' });
    }

    try {
      const quote = await generateQuote({
        apiKey: geminiKey,
        model: env.geminiModel,
        options,
      });
      cache.set(cacheKey, quote);
      res.json({ ...quote, source: 'generated' });
    } catch (error) {
      res.status(502).json({ error: error.message });
    }
  });

  app.get('/v1/quote', (req, res) => {
    if (req.query.verified === 'false') {
      return res.redirect(302, '/v1/quotes/generate' + (req.originalUrl.includes('?') ? `?${req.originalUrl.split('?')[1]}` : ''));
    }
    return res.redirect(302, '/v1/quotes/random' + (req.originalUrl.includes('?') ? `?${req.originalUrl.split('?')[1]}` : ''));
  });

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  return app;
}