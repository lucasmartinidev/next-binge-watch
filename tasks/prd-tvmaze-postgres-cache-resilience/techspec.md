# Technical Specification — TVmaze PostgreSQL JSONB Cache, Deduplication & Rate Limiter

## Summary

This specification implements **Layer 1 (platform-wide TVmaze catalog caching)** in PostgreSQL 18.7 JSONB tables, replacing the volatile in-memory `TtlCache` as the single source of truth for all upstream TVmaze endpoints (`prd-tvmaze-postgres-cache-resilience`). Each TVmaze endpoint receives a dedicated PostgreSQL table storing JSONB payloads with `fetched_at` and `expires_at` timestamps; search endpoints use Unicode-NFD, accent-stripped, lowercase, single-space alphanumeric normalized queries hashed with SHA-256; person cast/crew credit endpoints pre-sort credits chronologically before persistence while preserving full `_embedded` payloads for both `PersonService` and `CollaborationService`.

To protect upstream reliability and TVmaze's 20 req / 10s quota, `TvmazeHttp` coordinates (1) normalized single-flight in-memory request deduplication, (2) PostgreSQL cache lookup and atomic `ON CONFLICT DO UPDATE` upserts, (3) a proactive sliding-window outbound `TvmazeRateLimiter` with bounded FIFO queueing and global `429` cooldown, (4) `stale-if-error` fallback returning expired PostgreSQL payloads when upstream fails, and (5) a lightweight `unref()` periodic cleanup scheduler integrated with graceful shutdown.

## System architecture

### Component overview

New and modified backend modules under `backend/`:

- **`backend/migrations/1765400000000_tvmaze-postgres-cache.ts` (new):** Reversible migration creating the 9 dedicated TVmaze JSONB cache tables and `expires_at` indexes.
- **`backend/src/config/tvmazeCacheConfig.ts` (new) & `backend/src/config/env.ts` (modified):** Parses and validates `.env` overrides for Layer 1 TTLs (3d search, 7d catalog/entity, 30d stale retention), rate limiter (`18` req / `10000ms`, queue max `50`, queue timeout `8000ms`), and cleanup interval (`6h`).
- **`backend/src/data/searchQueryNormalizer.ts` (new):** Pure deterministic normalization (`normalizeSearchQuery`) and SHA-256 hashing (`hashNormalizedSearchQuery`).
- **`backend/src/data/tvmazeCreditSorter.ts` (new):** Pre-sorts `TvmazeCastCredit[]` and `TvmazeCrewCredit[]` newest-premiere-first using shared date parsing logic from `personCreditSort.ts` without mutating or stripping `_embedded` fields.
- **`backend/src/data/tvmazeRateLimiter.ts` (new):** Proactive sliding-window outbound rate limiter with bounded FIFO wait queue, per-caller queue timeout, and shared `429` cooldown support (`applyCooldown(ms)`).
- **`backend/src/data/tvmazeCacheTableMap.ts` (new) & `backend/src/data/tvmazeCacheRepository.ts` (new):** Whitelisted table definitions and parameterized PostgreSQL repository supporting `getEntry`, `upsertEntry`, and `purgeExpiredBefore`.
- **`backend/src/data/cacheCleanupScheduler.ts` (new):** Periodic `setInterval(...).unref()` background sweeper with `runOnce()` and `stop()` for graceful shutdown.
- **`backend/src/data/tvmazeHttp.ts` (modified) & `backend/src/data/tvmazeClient.ts` (modified):** Replaces `TtlCache` with `TvmazeCacheRepository` + `TvmazeRateLimiter` + normalized single-flight deduplication + `stale-if-error` fallback + credit pre-sorting transform hook.
- **`backend/src/services/personService.ts` (modified):** Keeps fallback defensive mapping while benefiting directly from already pre-sorted credits from `TvmazeClient`.
- **`backend/src/registerApiRouters.ts`, `backend/src/app.ts`, `backend/src/index.ts` (modified):** Wires `TvmazeCacheRepository`, `TvmazeRateLimiter`, and `CacheCleanupScheduler` (cancelling timer on `SIGTERM`/`SIGINT`) and removes `TtlCache` from TVmaze runtime wiring.
- **`backend/src/data/testDatabase.ts` (modified):** Includes all 9 TVmaze cache tables in `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- **`backend/src/data/ttlCache.ts` (removed or unused):** Removed once no callers remain (verified via TypeScript build and test suite).

```text
Caller (Search/Series/Person/Collab/Rec)
  -> TvmazeClient (normalizes search key / provides pre-sort transform)
    -> TvmazeHttp (single-flight inFlight Map keyed by cacheKey)
      -> 1. TvmazeCacheRepository.get(table, key)
         - Fresh hit (expires_at > now)  -> return payload (log cacheStatus='hit')
         - Expired hit                   -> retain stalePayload, proceed to step 2
         - Miss                          -> proceed to step 2
      -> 2. TvmazeRateLimiter.acquire() (FIFO queue + global 429 cooldown)
      -> 3. Upstream fetch (timeout + single 429 retry updating global cooldown)
         - 200 OK -> transform (e.g. sort credits) -> upsertEntry(table, key, payload, ttl) -> return
         - 404 (allowNotFound) -> return null (do NOT cache)
         - Upstream error / rate-limit timeout:
             * if stalePayload exists -> log warn(cacheStatus='stale') -> return stalePayload
             * else                   -> throw AppError
```

## Implementation design

### Primary interfaces

```ts
export type TvmazeCacheEndpoint =
  | 'search_shows'
  | 'search_people'
  | 'show'
  | 'show_crew'
  | 'show_akas'
  | 'person'
  | 'person_cast_credits'
  | 'person_crew_credits'
  | 'shows_page';

export type CachedEntry<T> = {
  payload: T;
  fetchedAt: Date;
  expiresAt: Date;
  isExpired: boolean;
};

export type TvmazeCacheLookupStatus = 'hit' | 'miss' | 'stale';
```

```ts
TvmazeCacheRepository
  get<T>(endpoint: TvmazeCacheEndpoint, key: string | number): Promise<CachedEntry<T> | null>
  upsert<T>(input: UpsertTvmazeCacheInput<T>): Promise<void>
  purgeExpired(staleRetentionMs: number): Promise<number>

TvmazeRateLimiter
  acquire(): Promise<void>
  applyCooldown(delayMs: number): void
  getPendingCount(): number

SearchQueryNormalizer
  normalizeSearchQuery(rawQuery: string): string
  hashNormalizedSearchQuery(normalizedQuery: string): string
```

### Data models

#### `TvmazeCacheConfig` — runtime configuration loaded from `.env`

| Field                 | Type     | Required | Description                                                                 |
| --------------------- | -------- | -------- | --------------------------------------------------------------------------- |
| `searchTtlMs`         | `number` | yes      | TTL for search endpoints (default `259_200_000` = 3 days)                   |
| `entityTtlMs`         | `number` | yes      | TTL for show/person/credits/page endpoints (default `604_800_000` = 7 days) |
| `staleRetentionMs`    | `number` | yes      | Grace window past `expires_at` before cleanup purges rows (default 30 days) |
| `cleanupIntervalMs`   | `number` | yes      | Background cleanup cadence (default `21_600_000` = 6 hours)                 |
| `rateLimitMax`        | `number` | yes      | Max outbound TVmaze requests per window (default `18`)                      |
| `rateLimitWindowMs`   | `number` | yes      | Sliding window duration in ms (default `10_000`)                            |
| `rateLimitMaxQueue`   | `number` | yes      | Max queued waiting callers before fast-fail (default `50`)                  |
| `rateLimitQueueWaitMs`| `number` | yes      | Max wait per queued caller in ms (default `8_000`)                          |

```text
{
  "searchTtlMs": 259200000,
  "entityTtlMs": 604800000,
  "staleRetentionMs": 2592000000,
  "cleanupIntervalMs": 21600000,
  "rateLimitMax": 18,
  "rateLimitWindowMs": 10000,
  "rateLimitMaxQueue": 50,
  "rateLimitQueueWaitMs": 8000
}
```

#### PostgreSQL Schema — Search Cache Tables (`tvmaze_search_shows_cache`, `tvmaze_search_people_cache`)

| Column             | Type          | Required | Description                                                          |
| ------------------ | ------------- | -------- | -------------------------------------------------------------------- |
| `query_hash`       | `char(64)`    | yes (PK) | Lowercase hex SHA-256 of `normalized_query`                          |
| `normalized_query` | `text`        | yes      | Accent-stripped, lowercase, single-space alphanumeric query          |
| `payload`          | `jsonb`       | yes      | Array of `TvmazeShowSearchResult` or `TvmazePersonSearchResult`      |
| `fetched_at`       | `timestamptz` | yes      | Timestamp of latest successful TVmaze fetch                          |
| `expires_at`       | `timestamptz` | yes      | Expiration timestamp (`fetched_at + searchTtlMs`), indexed           |

```sql
CREATE TABLE tvmaze_search_shows_cache (
  query_hash CHAR(64) PRIMARY KEY,
  normalized_query TEXT NOT NULL,
  payload JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_tvmaze_search_shows_expires_at ON tvmaze_search_shows_cache (expires_at);
```

#### PostgreSQL Schema — Entity & Page Cache Tables

Seven dedicated tables sharing an identical envelope with typed integer primary keys:

| Table                              | Primary Key   | Payload JSONB Shape                                    | Default TTL |
| ---------------------------------- | ------------- | ------------------------------------------------------ | ----------- |
| `tvmaze_shows_cache`               | `series_id`   | `TvmazeShow` (with `_embedded.episodes`, `_embedded.cast`) | 7 days   |
| `tvmaze_show_crew_cache`           | `series_id`   | `TvmazeCrewMember[]`                                   | 7 days      |
| `tvmaze_show_akas_cache`           | `series_id`   | `TvmazeAka[]`                                          | 7 days      |
| `tvmaze_people_cache`              | `person_id`   | `TvmazePerson`                                         | 7 days      |
| `tvmaze_person_cast_credits_cache` | `person_id`   | `TvmazeCastCredit[]` (pre-sorted newest-premiere-first)| 7 days      |
| `tvmaze_person_crew_credits_cache` | `person_id`   | `TvmazeCrewCredit[]` (pre-sorted newest-premiere-first)| 7 days      |
| `tvmaze_shows_page_cache`          | `page_number` | `TvmazeShow[]`                                         | 7 days      |

```sql
CREATE TABLE tvmaze_shows_cache (
  series_id INTEGER PRIMARY KEY,
  payload JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_tvmaze_shows_cache_expires_at ON tvmaze_shows_cache (expires_at);
```

> **Degradation (`stale-if-error`):** When `expires_at <= NOW()` and upstream throws `UPSTREAM_UNAVAILABLE`, `UPSTREAM_TIMEOUT`, or `UPSTREAM_RATE_LIMITED`, `TvmazeHttp` returns the existing `payload` without altering `expires_at`, so subsequent requests continue attempting revalidation while never breaking user flows.

#### `AppError` — unchanged upstream error envelope

| Code                    | HTTP | Meaning                                                                 |
| ----------------------- | ---- | ----------------------------------------------------------------------- |
| `UPSTREAM_RATE_LIMITED` | 429  | Rate limiter queue overflow/timeout or TVmaze `429` with no stale cache |
| `UPSTREAM_TIMEOUT`      | 504  | TVmaze request timed out with no stale cache                            |
| `UPSTREAM_UNAVAILABLE`  | 502  | TVmaze returned `5xx`/network error with no stale cache                 |

```text
{
  "error": {
    "code": "UPSTREAM_RATE_LIMITED",
    "message": "The catalog service is temporarily rate limited. Please try again shortly."
  }
}
```

#### External source to contract mapping

| Source (TVmaze API)                                   | Normalization / Transform                                | Destination Table                  |
| ----------------------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| `GET /search/shows?q={normalizedQuery}`               | NFD + lowercase + `[^a-z0-9]+` -> `' '` + trim + SHA-256 | `tvmaze_search_shows_cache`        |
| `GET /search/people?q={normalizedQuery}`              | NFD + lowercase + `[^a-z0-9]+` -> `' '` + trim + SHA-256 | `tvmaze_search_people_cache`       |
| `GET /shows/{id}?embed[]=episodes&embed[]=cast`       | Stored verbatim as JSONB                                 | `tvmaze_shows_cache`               |
| `GET /shows/{id}/crew`                                | Stored verbatim as JSONB                                 | `tvmaze_show_crew_cache`           |
| `GET /shows/{id}/akas`                                | Stored verbatim as JSONB                                 | `tvmaze_show_akas_cache`           |
| `GET /people/{id}`                                    | Stored verbatim as JSONB                                 | `tvmaze_people_cache`              |
| `GET /people/{id}/castcredits?embed[]=show&embed[]=character` | Sorted by `_embedded.show.premiered` DESC (valid dates first) | `tvmaze_person_cast_credits_cache` |
| `GET /people/{id}/crewcredits?embed=show`             | Sorted by `_embedded.show.premiered` DESC (valid dates first) | `tvmaze_person_crew_credits_cache` |
| `GET /shows?page={page}`                              | Stored verbatim as JSONB                                 | `tvmaze_shows_page_cache`          |

#### Fixed parameters at the source

| API        | Main parameters                                                                                     |
| ---------- | --------------------------------------------------------------------------------------------------- |
| **TVmaze** | `Accept: application/json`, `AbortSignal.timeout(tvmazeTimeoutMs)`, `embed[]=episodes&embed[]=cast`, `embed[]=show&embed[]=character`, `embed=show` |

### API endpoints

No new public HTTP endpoints are added in PRD 1. All existing public endpoints (`GET /api/search`, `GET /api/series/:id`, `GET /api/people/:id`, `GET /api/collaborations/*`, `GET /api/recommendations`) preserve their exact HTTP contracts while transparently benefiting from Layer 1 PostgreSQL caching, single-flight deduplication, rate limiting, and `stale-if-error`.

> Note: When a search query normalizes to an empty string (e.g., `"!!!"`), `SearchService` falls back cleanly to raw trimmed query validation or returns an empty result without crashing SHA-256 hashing.

## Integration points

- **TVmaze Public REST API (`https://api.tvmaze.com`):** No authentication required; public IP rate limit ~20 calls / 10 seconds. Protected by `TvmazeRateLimiter` (default 18 / 10s), bounded FIFO wait queue, single reactive retry on `429` with shared cooldown (`Retry-After`), and `stale-if-error` fallback.
- **PostgreSQL 18.7 (`DatabaseClient`):** Accessed via existing `pg` connection pool; all SQL uses parameterized queries (`$1`, `$2`, ...) and a static whitelist table map (`tvmazeCacheTableMap.ts`)—never interpolating dynamic user input into SQL identifiers.

## Testing approach

Coverage target: **>= 80%** across backend statements, branches, functions, and lines (`AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                    |
| ----- | --------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| UT-01 | `searchQueryNormalizer` strips accents, punctuation, casing, and hashes cleanly   | AC-01               | `"  Bréaking-Bád!! "` and `"breaking bad"` produce identical normalized text and SHA-256 hash; `"the office"` != `"theo ffice"` |
| UT-02 | `tvmazeCreditSorter` pre-sorts cast and crew credits newest-premiere-first        | AC-02               | Full dates descend first, year-only after full dates of same year, invalid/null last, `_embedded` preserved |
| UT-03 | `tvmazeCacheConfig` parses valid defaults and rejects invalid env integers        | AC-04, AC-06        | Defaults match 3d/7d/30d/6h/18/10000ms; negative or non-integer values fail fast on startup        |
| UT-04 | `TvmazeRateLimiter` enforces window cap with FIFO queueing, overflow, and cooldown | AC-04               | First `N` acquire immediately; excess waits in FIFO order; overflow/timeout rejects `UPSTREAM_RATE_LIMITED`; `applyCooldown` pauses all waiters |
| UT-05 | `TvmazeHttp` coalesces concurrent normalized keys, skips caching 404/5xx, and serves stale-if-error | AC-02, AC-03, AC-05 | 5 concurrent misses invoke `fetchFn` once; 404/5xx never call `upsert`; expired entry returns stale on `503`/timeout/`429` |
| UT-06 | `CacheCleanupScheduler` runs periodic sweeps with `unref()` and stops cleanly     | AC-06               | Invokes `purgeExpired` on schedule, catches/logs transient DB errors without crashing, stops on `stop()` |

### Integration tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                    |
| ----- | --------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| IT-01 | Migration `1765400000000_tvmaze-postgres-cache` up/down and `TvmazeCacheRepository` CRUD | AC-01, AC-02, AC-06 | All 9 tables created cleanly, idempotent upserts update payloads, `purgeExpired` deletes only rows > 30d past `expires_at` |
| IT-02 | Search, Series, and Person routes persist across app restarts and deduplicate bursts | AC-01, AC-02, AC-03 | Fresh `createApp` instance serves cached search (`"Bréaking-Bád"` -> `"breaking bad"`), show, and pre-sorted person credits with 0 TVmaze fetches; 5 concurrent requests trigger 1 upstream call |
| IT-03 | End-to-end `stale-if-error` and rate-limit failover through Express routes        | AC-04, AC-05        | Manually expired row in Postgres is served when stubbed `fetchFn` returns `503` or `429` and logs `stale` |

### E2E tests

| ID     | Test case name                                                                   | Acceptance criteria | Expected result                                                                                   |
| ------ | -------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------- |
| E2E-01 | Accent/case-variant searches and Series/Person profile reloads reuse Postgres cache | AC-01, AC-02        | Searching `"Breaking Bad"` then `"bréaking-bád!"` and navigating to series/person profiles renders identical sorted results cleanly with zero console/network errors |

## Development sequencing

### Build order

1. **Migration & test DB reset (`Task 1.0`):** Create the 9 JSONB tables and register them in `resetTestDatabase` so all repository and integration tests have isolated schema support.
2. **Normalization, credit sorting & config (`Task 2.0`):** Pure, side-effect-free helpers and `.env` validation needed by both repository and HTTP client.
3. **Proactive `TvmazeRateLimiter` (`Task 3.0`):** Independent concurrency/rate-control primitive tested with fake timers before wiring into `TvmazeHttp`.
4. **`TvmazeCacheRepository` & `CacheCleanupScheduler` (`Task 4.0`):** PostgreSQL persistence layer and `unref()` background cleanup.
5. **Wire `TvmazeHttp`, `TvmazeClient`, `registerApiRouters`, and `index.ts` (`Task 5.0`):** Replace volatile `TtlCache` with Postgres Layer 1, single-flight deduplication, rate limiter, `stale-if-error`, and graceful shutdown cancellation.
6. **Route integration & E2E verification (`Task 6.0`):** End-to-end cross-restart persistence, burst deduplication, `stale-if-error`, and full regression verification.

### Technical dependencies

- PostgreSQL 18.7 running (`npm run db:up`) with `DATABASE_URL` and `TEST_DATABASE_URL` configured.
- No new npm packages required (uses native `node:crypto` SHA-256, `pg`, and `node-pg-migrate`).

## Monitoring and observability

- Uses the existing centralized `logger` (`backend/src/config/logger.ts`) emitting structured JSON logs:
  - `info`: `TVmaze cache hit` / `TVmaze cache populated` / `TVmaze cache cleanup completed` (`endpoint`, `cacheKey`, `cacheStatus`, `durationMs`, `deletedCount`).
  - `warn`: `TVmaze stale cache fallback served` (`endpoint`, `cacheKey`, `reason`), `TVmaze rate limit cooldown applied` (`delayMs`), `TVmaze cache cleanup failed`.
  - `debug`/`info`: `TVmaze request deduplicated` (`endpoint`, `cacheKey`), `TVmaze rate limiter wait` (`waitMs`, `queueSize`).
- Never logs secrets, credentials, or cookies.

## Technical considerations

### Key decisions

- **9 dedicated JSONB tables (one per TVmaze endpoint) vs single polymorphic table:** Chosen per user architecture requirement; provides clean typed primary keys (`INTEGER` for IDs/pages, `CHAR(64)` for search hashes), smaller per-endpoint indexes, independent TTL inspection, and straightforward debugging in SQL.
- **Pre-sorting `TvmazeCastCredit[]` / `TvmazeCrewCredit[]` keeping `_embedded` intact:** Avoids duplicating person credit storage while guaranteeing both `PersonService` (already ordered) and `CollaborationService` (needs `_embedded.show` and `_embedded.character`) read from the exact same cached rows.
- **Single-process in-memory single-flight + sliding-window FIFO rate limiter vs Postgres advisory locks:** Eliminates lock contention and extra DB round-trips per miss while atomic `ON CONFLICT DO UPDATE` keeps Postgres writes safe under concurrency.
- **30-day stale retention window in cleanup:** Ensures `stale-if-error` remains effective even if a popular show/person row expired days ago while still bounding table growth.

### Known risks

- **Large JSONB payloads on long-running TV shows (hundreds of episodes):** Mitigated by PostgreSQL automatic TOAST compression on `JSONB` columns and targeted queries fetching only the single primary-key row.
- **Query that strips down to empty string (e.g., `"---"`):** Mitigated by falling back to hashing the raw lowercase trimmed query (or returning `[]` without throwing) when `normalizeSearchQuery` returns `""`.
- **Fake timers vs real timers in tests:** `TvmazeRateLimiter` and `CacheCleanupScheduler` will accept injectable clock/timer hooks (or cleanly support `vi.useFakeTimers()`) so tests remain fast, deterministic, and FIRST-compliant.

### Compliance with AGENTS.md and the rules

Read and verified `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/javascript-typescript.md`, `.agents/rules/node.md`, `.agents/rules/folder-structure.md`, and `.agents/rules/tests.md`:
- Every `.ts` file `<= 100` lines, every function/method `<= 30` lines, `<= 3` parameters (use named parameter objects), guard clauses (`<= 3` nesting), zero code comments, zero blank lines inside functions, zero `any`.
- Reversible `node-pg-migrate` migrations only; async/await everywhere; `setInterval(...).unref()` cancelled during `SIGTERM`/`SIGINT` graceful shutdown; centralized `logger` only; no circular dependencies (`config -> routes -> services -> data -> types`).
- Backend `npm test` (>= 80% coverage) and `npm run build` required before completion.

### Skill compliance

No frontend files are modified in PRD 1, so the `react` skill is not applicable. Implementation follows `execute-task`, `execute-qa`, and `execute-review` workflow skills.

### Relevant and dependent files

- `backend/migrations/1765400000000_tvmaze-postgres-cache.ts` (new)
- `backend/.env.example` (modified)
- `backend/src/config/env.ts` (modified)
- `backend/src/config/tvmazeCacheConfig.ts` (new)
- `backend/src/data/searchQueryNormalizer.ts` (new)
- `backend/src/data/tvmazeCreditSorter.ts` (new)
- `backend/src/data/tvmazeRateLimiter.ts` (new)
- `backend/src/data/tvmazeCacheTableMap.ts` (new)
- `backend/src/data/tvmazeCacheRepository.ts` (new)
- `backend/src/data/cacheCleanupScheduler.ts` (new)
- `backend/src/data/tvmazeHttp.ts` (modified)
- `backend/src/data/tvmazeClient.ts` (modified)
- `backend/src/data/testDatabase.ts` (modified)
- `backend/src/data/ttlCache.ts` (removed)
- `backend/src/services/personCreditSort.ts` (referenced/reused)
- `backend/src/services/personService.ts` (modified)
- `backend/src/registerApiRouters.ts`, `backend/src/app.ts`, `backend/src/index.ts` (modified)
- `e2e/tvmaze-postgres-cache.spec.ts` (new)
