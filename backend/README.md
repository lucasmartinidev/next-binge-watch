# NEXT BINGE WATCH — Backend

**Node.js + Express 5 + TypeScript 5.9 + PostgreSQL 18.7 (`pg` & `node-pg-migrate`)** HTTP API, TVmaze BFF proxy/cache, watchlist & episode tracker, streaming availability engine, and privacy-enforcing social recommendations server.

See the root [`README.md`](../README.md) for full repository quick start and Docker Compose database instructions.

## Layered Architecture

The backend follows strict unidirectional layering (`routes -> services -> data -> types`) with zero business logic inside Express route handlers:

```text
backend/
├── compose.yaml              # PostgreSQL 18.7 Docker Compose setup
├── docker/postgres/init/     # Creates next_binge_watch_test alongside next_binge_watch
├── migrations/               # 17 reversible TypeScript node-pg-migrate migrations
└── src/
    ├── config/               # Environment loading, logger, timezone, auth & cache config
    ├── data/                 # pg repositories, SQL query modules, row mappers, TVmaze client,
    │                         # Layer 1/Layer 2 cache repos, rate limiter & cleanup scheduler
    ├── i18n/                 # Localized API error messages (en & pt-BR)
    ├── routes/               # Thin Express 5 routers, auth/error middleware, param parsers
    ├── services/             # Domain services, validators, evaluators & privacy mappers
    ├── types/                # Domain contracts & AppError definitions
    ├── mountCatalogRouters.ts
    ├── mountSocialRouters.ts
    └── registerApiRouters.ts
```

## API Endpoint Groups

| Base Route | Auth | Responsibility |
| --- | --- | --- |
| `GET /health` | Public | Live PostgreSQL connectivity probe (`SELECT 1`) |
| `/api/auth/*` | Public / Auth | Challenge salt, `bcryptjs` login, HTTP-only session cookie, logout, current session, password change |
| `/api/users/*` | Admin | Admin user CRUD & active status management |
| `/api/preferences` | Auth | Persisted user locale (`en` / `pt-BR`) |
| `/api/search`, `/api/series/:id`, `/api/people/:id` | Optional Auth | TVmaze search & enriched profiles (Layer 2 + Layer 1 cached; cast/crew person-list pills for authenticated users) |
| `/api/collaborations/search` | Auth | Multi-person shared series discovery (up to 8 people) |
| `/api/watchlist/*`, `/api/lists/*` | Auth | Primary statuses, episode/season toggles, custom series & people lists, list memberships |
| `/api/recommendations` | Auth | Personalized "Next Binge Watch" recommendations |
| `/api/admin/streaming-services`, `/api/streaming-services` | Admin / Public | Platform streaming services catalog |
| `/api/subscriptions/*` | Auth | Personal streaming subscriptions & spend summary |
| `/api/series/:seriesId/watch-streamings` | Auth | Personal "Where I Watch / Watched" records |
| `/api/series/:seriesId/streaming-availability` | Public / Auth | Community/admin streaming availability with date windows (`current`/`upcoming`/`past`) and audio/subtitle metadata (`dubbedLanguages`, `subtitleLanguages`, `subtitledOnly`) |
| `/api/profile`, `/api/profiles/:username` | Auth | Own profile management (including 5-level `audioPreference`, `preferredAudioLanguage`, and 9 `visibility` flags) & server-side privacy-filtered friend/public profiles |
| `/api/friends/*`, `/api/friend-requests/*`, `/api/blocks/*`, `/api/friend-circles/*` | Auth | Friendships, requests, blocks (with cascading mutual cleanup), and Friend Circles |
| `/api/lists/:listId/sharing`, `/api/shared-lists/*` | Auth | List sharing ACLs (`private`/`friends`/`selected`/`public`) and Shared With Me feeds |
| `/api/series-shares/*` | Auth | Recommendations inbox (`summary`, `inbox`, `read`, `read-all`, `dismiss`), share creation, **live anti-spoiler tracking** (`GET /api/series-shares/series/:seriesId`), and **smart candidates context** (`GET /api/series-shares/series/:seriesId/candidates`) |

## Caching, Rate Limiting & Live Social Isolation

1. **Layer 1 — Shared TVmaze PostgreSQL JSONB Cache (`TvmazeCacheRepository`):**
   - Stores TVmaze responses per endpoint (`search_shows`, `search_people`, `show`, `person`, pre-sorted `person_cast_credits`, `person_crew_credits`).
   - Normalizes search terms (lowercase, accent stripping, alphanumeric cleanup, SHA-256 hash) for high hit rates.
   - Prevents duplicate concurrent upstream requests via in-flight single-flight deduplication.
   - Protects TVmaze limits via a proactive FIFO sliding-window rate limiter (`TVMAZE_RATE_LIMIT_MAX` / `TVMAZE_RATE_LIMIT_WINDOW_MS`) with `429` cooldown and stale-cache fallback on upstream outages.
   - Cleans expired/stale entries periodically via `CacheCleanupScheduler`.
2. **Layer 2 — Per-User Personalized JSONB Cache (`UserResponseCacheRepository` & `PostgresUserCacheInvalidator`):**
   - Caches hydrated responses for search, series profiles (with GIN-indexed `referenced_person_ids`), and person profiles keyed by `(user_id, query/entity_id, locale)`.
   - Exposes `X-Cache` response headers (`HIT` / `MISS` / `BYPASS`) and surgically invalidates affected user/entity entries across all 8 mutation domains (watchlist, episodes, custom lists, person-list memberships, subscriptions, watch streamings, series availability, streaming service catalog).
3. **Live Anti-Spoiler Tracking & Smart Candidates (Layer 2 Bypass):**
   - `GET /api/series-shares/series/:seriesId` and `/candidates` intentionally bypass Layer 2 cache and aggregate friend profiles, watch status, watched episodes, SQL-filtered visible custom lists, and active subscriptions via **batched PostgreSQL queries** (zero N+1 queries per friend) while reusing L1-cached TVmaze episode lists.
   - Server-side mappers redact `watchingProgress`, `subscriptions`, `audioPreference`, `displayName`, and `avatar` before constructing API responses.

## Database Migrations (`backend/migrations/`)

All schema changes are managed exclusively through 17 reversible TypeScript migrations (`1764200000000_initial-schema.ts` through `1765800000000_series-shares-tracking-indexes.ts`), covering watchlist/episodes, custom lists, authentication, streaming catalog/subscriptions/availability, user profiles, friendships, circles, shared lists, series shares, Layer 1 & Layer 2 JSONB caches, `referenced_person_ids` GIN index, audio/subtitle preferences & availability languages, and `series_shares` tracking composite indexes.

## Setup, Commands & Testing

```bash
cp .env.example .env
npm install
npm run db:up          # Start PostgreSQL 18.7 (next_binge_watch & next_binge_watch_test)
npm run migrate:up     # Apply migrations to DATABASE_URL
npm run dev            # Start dev server with nodemon + tsx on PORT (default 3000)
```

Validation & build:

```bash
npm test               # Runs migrate:test:up + Vitest with >= 80% coverage thresholds
npm run test:watch     # Run Vitest in watch mode
npm run build          # Compile TypeScript to dist/
npm start              # Run compiled dist/index.js
```
