# NEXT BINGE WATCH

A bilingual (`en` and `pt-BR`) TV series and people discovery, watchlist, episode-tracking, streaming intelligence, and friend recommendation web application powered by a **React 19 + TypeScript** frontend, an **Express 5 + TypeScript** backend, the **TVmaze** catalog API, and **PostgreSQL 18.7** with versioned **`node-pg-migrate`** schema migrations.

## Core Features & Business Rules

### 1. Discovery, Search & Profiles
- **Bilingual Catalog & Localization (`en` / `pt-BR`):** Search TV series and people via TVmaze with localized AKA title resolution and full UI/API error localization.
- **Person Profiles & Credit Sorting:** Person cast and crew credits are pre-sorted in reverse chronological premiere order (with deterministic tie-breakers).
- **People Collaborations:** Discover shared TV series across up to **8 selected people**, either by searching directly on `/collaborations` or selecting Cast & Crew members directly from a Series Profile with automatic deduplication.
- **Cast & Crew Person List Badges:** Authenticated users viewing a Series Profile see a compact person-list summary pill on Cast & Crew cards (`[ListName]` or `[ListName +N]`). To minimize truncation, the backend selects the **shortest list name** (tie-breaking by earliest match) and caps display length at 16 characters with ellipsis.

### 2. Watchlist, Custom Lists & Episode Tracking
- **Primary Watchlist Statuses:** Track series across `Want to Watch`, `Watching`, and `Watched`, with per-episode and per-season watched toggles.
- **Custom Lists (Series & People):** Create personalized series and people lists with custom icons, color palettes, tags, descriptions, and per-list sharing visibility.
- **Personalized Recommendations:** "Next Binge Watch" spotlight and discovery picks based on the user's watchlist and genre affinity.

### 3. Streaming Services, Subscriptions & Availability Metadata
- **Streaming Services Catalog (Admin):** Administrators manage the platform streaming service catalog (`/admin/streaming-services`) with service URLs, logos, supported countries, and active status.
- **Personal Subscriptions:** Users track their active and inactive streaming subscriptions (`/subscriptions`) with start/end dates, monthly/yearly renewal periods, currency/price, and spend summaries.
- **Where I Watch / Watched:** Users record which streaming service(s) they use to watch each tracked series.
- **Series Streaming Availability & Languages:** Community members and admins publish where each series is streaming by country and date window (evaluated dynamically as `current`, `upcoming`, or `past` in the configured timezone), enriched with optional **dubbed languages**, **subtitle languages**, and a **`subtitledOnly`** flag (server-validated to disallow non-empty `dubbedLanguages` when `subtitledOnly = true`).

### 4. Authentication, User Profiles & Privacy Boundaries
- **Role-Based Authentication:** Challenge-response client + server `bcryptjs` hashing with HTTP-only session cookies, `USER` and `ADMIN` roles, admin user management (`/admin/users`), and self-service password change (`/account/password`).
- **Streamlined Navigation:** Consolidated header account dropdown menu, mobile navigation drawer, and My Profile hub quick-actions.
- **Structured Audio/Subtitle Preferences:** Users can configure a 5-level viewing preference (`dubbed_only`, `prefer_dubbed`, `no_preference`, `prefer_subtitled`, `subtitled_only`) and an optional preferred language (`pt-BR`, `en`, `es`, `ja`, `ko`, `fr`, `de`, `it`, `zh`, `pt-PT`).
- **Granular Server-Side Privacy:** Every profile field (`displayName`, `avatar`, `bio`, `country`, `memberSince`, `stats`, `subscriptions`, `audioPreference`, `watchingProgress`) has independent `private` / `friends` / `public` visibility enforced strictly on the backend (`audioPreference` and `watchingProgress` default to `friends`).

### 5. Friendships, Circles, Shared Lists & Anti-Spoiler Recommendations
- **Non-Social-Network Friendships & Blocking:** Explicit friend requests, accepted mutual friendships, and user blocking (`/friends`). Unfriending or blocking automatically cleans up mutual circle memberships, list shares, and series recommendations.
- **Friend Circles:** Private, color-coded friend groups (e.g., *Family*, *Work*, *College*) for quick filtering and bulk selection when sharing lists or recommending series.
- **Shared Lists:** Each custom or system list supports `private`, `friends`, `selected` (explicit recipient list via `list_shares`), or `public` visibility, browsable on friends' profiles and in `/shared`.
- **Series Recommendations Inbox & Live Anti-Spoiler Tracking:**
  - Recipients manage incoming recommendations in `/shared` (unread badge, mark read, dismiss, quick add to watchlist).
  - On every Series Profile (`/series/:id`), authenticated users see a live **Friend Recommendations** section listing every active friend they recommended the series to (deduplicated to latest recommendation per friend, **retained even after inbox dismissal**, immediately removed on unfriend/block) with live privacy-respecting status, progress bar, watched/total episodes, and furthest watched episode milestone (`up to S2E04` in `en` / `até T2E04` in `pt-BR`), plus a compact received-recommendations banner and quick *Update note / Resend* action.
  - Anonymous visitors see no recommendations section and trigger zero background `401` calls.
- **Smart Context Share Modal:** Before sending a recommendation, the Share modal loads live batched friend context displaying:
  - Series status, SQL-filtered viewer-visible custom list names (never private lists), and `Already recommended` badge;
  - Active streaming subscription matches against the series's `current` availability;
  - Deterministic audio/subtitle compatibility indicators or warnings (prioritizing subscribed platforms, e.g., flagging *Rakuten Viki* `subtitledOnly` for a `dubbed_only` friend, with zero false warnings when language metadata is unspecified);
  - Always-enabled non-blocking checkboxes and two quick-filter toggles (*Hide already watched/saved* and *Matching streaming only*) combining cleanly with circles and search.

## Architecture & Technology Stack

The repository contains two independent applications (`frontend/` and `backend/`) plus an isolated Playwright E2E suite (`e2e/`). There is intentionally **no root `package.json`**; install dependencies and run scripts inside each application directory.

```text
.
├── backend/                          # Express 5, TypeScript 5.9, PostgreSQL 18.7 (pg)
│   ├── compose.yaml                  # PostgreSQL 18.7 Docker Compose service
│   ├── docker/postgres/init/         # Init script creating next_binge_watch_test
│   ├── migrations/                   # 17 reversible TypeScript node-pg-migrate files
│   ├── src/                          # Layered routes -> services -> data -> types
│   └── README.md                     # Backend architecture, API map & caching details
├── frontend/                         # React 19, Vite 7, Tailwind CSS 3.4, React Router 7
│   ├── src/                          # Views, components, hooks, services, i18n, styles
│   └── README.md                     # Frontend routes, hooks & design system details
├── e2e/                              # 22 Playwright end-to-end test specs
├── tasks/                            # PRDs, TechSpecs, tasks, QA & code review reports
├── AGENTS.md                         # Project rules and contributor/agent standards
└── DESIGN.md                         # 3-Tier Cyber-Neon Design System specification
```

### Two-Layer PostgreSQL JSONB Caching & Upstream Resilience

To deliver low-latency responses while respecting TVmaze rate limits and preserving strict per-user data isolation, the backend uses a two-layer PostgreSQL JSONB caching architecture:

```text
Client Request
  ├── Catalog / Search / Profiles (GET /api/search, /api/series/:id, /api/people/:id)
  │     ├── Layer 2: user_*_cache (per-user JSONB, X-Cache header, surgical invalidation on 8 mutation domains)
  │     └── Layer 1: tvmaze_*_cache (shared JSONB, normalized SHA-256 search keys, pre-sorted credits,
  │                  single-flight deduplication, FIFO sliding-window rate limiter, stale fallback)
  │           └── TVmaze API
  └── Live Anti-Spoiler Recommendations (GET /api/series-shares/series/:id & /candidates)
        └── Direct batched PostgreSQL queries + L1 TVmaze episode catalog (bypasses Layer 2 cache
            to guarantee real-time friend progress without cross-user cache invalidation fan-out)
```

- **Frontend (`http://localhost:5173`)** communicates exclusively with the backend (`/api/*` and `/health`) and uses the 3-Tier Cyber-Neon design system with genre-adaptive themes.
- **Backend (`http://localhost:3000`)** exposes REST APIs, enforces authentication/privacy server-side, proxies and caches TVmaze data, and persists all application data in **PostgreSQL 18.7** (`pg` pool).
- **Data Attribution:** Catalog data is provided by [TVmaze](https://www.tvmaze.com) under CC BY-SA.

## Prerequisites

- **Node.js** (v20.11+ recommended) and **npm**
- **Docker** and **Docker Compose** (v2+) for running **PostgreSQL 18.7** locally

## Quick Start

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
cd ../e2e && npm install   # Optional, for Playwright E2E tests
```

### 2. Configure environment variables

```bash
cd backend
cp .env.example .env
```

Key environment variables in [`backend/.env.example`](backend/.env.example):
- **Database:** `PORT`, `POSTGRES_PORT`, `DATABASE_URL` (required, `postgres://` or `postgresql://`), `TEST_DATABASE_URL`
- **Authentication & CORS:** `FIRST_USER_ADMIN_USERNAME`, `FIRST_USER_ADMIN_EMAIL`, `FIRST_USER_ADMIN_PASSWORD`, `SESSION_TTL_DAYS`, `AUTH_SALT_PEPPER`, `CORS_ORIGINS`, `APP_TIMEZONE`
- **TVmaze & Caching:** `TVMAZE_BASE_URL`, `TVMAZE_TIMEOUT_MS`, `TVMAZE_SEARCH_CACHE_TTL_MS`, `TVMAZE_ENTITY_CACHE_TTL_MS`, `USER_RESPONSE_CACHE_TTL_MS`, `TVMAZE_STALE_RETENTION_MS`, `CACHE_CLEANUP_INTERVAL_MS`, `TVMAZE_RATE_LIMIT_MAX`, `TVMAZE_RATE_LIMIT_WINDOW_MS`, `TVMAZE_RATE_LIMIT_MAX_QUEUE`, `TVMAZE_RATE_LIMIT_QUEUE_WAIT_MS`

### 3. Start PostgreSQL 18.7 and apply migrations

```bash
cd backend
npm run db:up
npm run migrate:up
```

`backend/compose.yaml` provisions PostgreSQL 18.7 with a persistent named volume, readiness health check (`pg_isready`), development DB (`next_binge_watch`), and isolated test DB (`next_binge_watch_test`).

### 4. Run backend and frontend in development

```bash
# Terminal 1 - Backend (http://localhost:3000)
cd backend && npm run dev

# Terminal 2 - Frontend (http://localhost:5173)
cd frontend && npm run dev
```

Verify live backend and PostgreSQL connectivity at `GET http://localhost:3000/health`.

## Database & Migration Workflows (`backend/`)

| Script | Description |
| --- | --- |
| `npm run db:up` | Start the PostgreSQL 18.7 container in detached mode. |
| `npm run db:down` | Stop and remove the container while preserving data volumes. |
| `npm run db:reset` | Recreate fresh `next_binge_watch` and `next_binge_watch_test` volumes. |
| `npm run db:test:reset` | Truncate all application tables in `TEST_DATABASE_URL`. |
| `npm run migrate:up` / `migrate:down` / `migrate:redo` | Apply, roll back, or redo migrations on `DATABASE_URL`. |
| `npm run migrate:create -- <name>` | Scaffold a new timestamped TypeScript migration in `backend/migrations/`. |
| `npm run migrate:test:up` / `migrate:test:down` | Apply or roll back migrations on `TEST_DATABASE_URL`. |

## Testing, Linting & Builds

### Backend (`backend/`)
Ensure PostgreSQL 18.7 is running (`npm run db:up`). `npm test` migrates `TEST_DATABASE_URL` automatically and enforces `>= 80%` coverage across statements, branches, functions, and lines:

```bash
cd backend
npm test           # Migrate test DB and run Vitest with coverage thresholds
npm run test:watch # Watch mode
npm run build      # Compile TypeScript into dist/
npm start          # Run compiled dist/index.js
```

### Frontend (`frontend/`)

```bash
cd frontend
npm test           # Run Vitest unit/component tests with >= 80% coverage thresholds
npm run lint       # Run ESLint
npm run typecheck  # Check TypeScript types (tsc -b)
npm run build      # Typecheck and create production build in dist/
npm run preview    # Preview the production build locally
```

### End-to-End (`e2e/`)
Ensure the backend is built (`cd backend && npm run build`) and PostgreSQL 18.7 is running (`cd backend && npm run db:up`):

```bash
cd e2e
npx playwright test
```

Playwright migrates and resets `TEST_DATABASE_URL`, launches isolated backend (`:3051`) and Vite (`:5181`) servers, and executes all 22 E2E specs without touching `next_binge_watch`.

## Related Documentation

- [`backend/README.md`](backend/README.md) — Backend architecture, API routes, migrations, and caching engine
- [`frontend/README.md`](frontend/README.md) — Frontend routes, React 19 architecture, i18n, and design system
- [`e2e/README.md`](e2e/README.md) — Playwright E2E isolated architecture and complete index of all 22 test suites
- [`tasks/README.md`](tasks/README.md) — Skill-driven PRD → TechSpec → Tasks → QA → Review workflow and index of all 22 PRDs
- [`AGENTS.md`](AGENTS.md) — Repository standards, coding constraints, and testing rules
- [`DESIGN.md`](DESIGN.md) — 3-Tier Cyber-Neon Design System specification
