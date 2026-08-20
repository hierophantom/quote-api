# Quotes API

Standalone REST API serving quotations from two sources:

- **Verified** — 50 curated quotes, bundled locally (no hallucination)
- **Generative** — original quotes generated on demand by Google Gemini, with filters and safety settings

Node.js + Express. No build step, no framework lock-in — run anywhere.

## Quick start

```bash
npm install
cp .env.example .env        # add GEMINI_API_KEY for generative quotes
npm run seed:verify         # sanity-check the curated seed
npm run dev                 # http://localhost:8787
```

Open `http://localhost:8787/` for a live demo page (random + generative with filters).

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness + curated quote count |
| GET | `/` | Demo page (browser) |
| GET | `/v1/categories?lang=en` | Available categories with counts |
| GET | `/v1/quotes/random` | Random curated quote (verified) |
| GET | `/v1/quotes/generate` | On-demand generative quote (Gemini) |
| GET | `/v1/quote` | Legacy alias → `/v1/quotes/random`; `?verified=false` → generate |

### Random quote filters

`category`, `lang`, `max_length`, `banned_authors` (comma-separated), `exclude_topics` (comma-separated).

```bash
curl "http://localhost:8787/v1/quotes/random?category=Philosophy&max_length=120"
```

```json
{
  "quote": "The unexamined life is not worth living.",
  "author": "Socrates",
  "category": "Philosophy",
  "era": "Classical Antiquity (c. 399 BCE)",
  "lang": "en",
  "source": "verified"
}
```

### Generative quote filters

All random filters plus `tone` and `era`. Requires a Gemini API key. Bring your own key per-request with header `x-gemini-key` or query param `gemini_key` (overrides the server's `GEMINI_API_KEY`). Repeat requests with identical parameters are served from an in-memory cache (24h TTL) — Gemini is never called twice for the same input.

```bash
curl "http://localhost:8787/v1/quotes/generate?category=Life&tone=humorous&max_length=80" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

```json
{
  "quote": "...",
  "author": "...",
  "category": "Generative",
  "era": null,
  "lang": "en",
  "source": "generated"
}
```

## Configuration (`.env`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8787` | Listen port |
| `API_KEY` | *(unset)* | When set, all `/v1` requests require `Authorization: Bearer <key>` |
| `GEMINI_API_KEY` | *(unset)* | Required for generative quotes (aistudio.google.com). Per-request override: `x-gemini-key` header or `gemini_key` query param |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model id |
| `GENERATIVE_DAILY_LIMIT` | `50` | Daily generative cap per API key / IP |
| `ALLOWED_ORIGINS` | `*` | CORS origins, comma-separated, or `*` |

## Data

`data/quotes.json` is the canonical seed (50 quotes, full schema). Categories are derived at boot — no second file to keep in sync. `scripts/verify-seed.js` checks integrity.

## Project layout

```
src/index.js        Entry (env wiring, listen)
src/app.js          Express app + routes + demo page (public/)
src/quotes.js       Curated pool, categories, filtered random pick
src/generative.js   Gemini client + JSON output validation
src/cache.js        In-memory deterministic cache (generative)
src/ratelimit.js    Daily generative cap
src/auth.js         Optional Bearer-token auth (constant-time compare)
public/             Browser demo page served at /
data/quotes.json    Curated seed
scripts/            Tooling (seed verification)
```

## License

MIT.