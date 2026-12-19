# Technical Specification — User-Personalized Final API Response Cache & Surgical Invalidation

## Summary

This specification implements **Layer 2 (per-user final API response caching)** in PostgreSQL 18.7 JSONB tables on top of Layer 1 (`prd-tvmaze-postgres-cache-resilience`). Three dedicated tables—`user_search_response_cache`, `user_series_profile_cache`, and `user_person_profile_cache`—cache complete, locale-scoped API responses (`SearchResponse`, `SeriesProfile`, `PersonProfile`) per authenticated `user_id` with a 7-day default TTL, daily calendar rollover validation for `streamingAvailability`, and `partialData` skip protection.

Consistency is guaranteed via a centralized **`UserCacheInvalidator`** injected into all 8 backend mutation services, executing **surgical delete-on-write** queries backed by PostgreSQL `INTEGER[]` reference columns (`referenced_series_ids`, `referenced_person_ids`) and GIN indexes. Read routes (`GET /api/search`, `GET /api/series/:id`, `GET /api/people/:id`) expose the `X-Cache` header (`HIT-USER`, `HIT-CATALOG`, `MISS`, `STALE`) alongside structured telemetry logs and automatic Layer 2 expiration purging via `CacheCleanupScheduler`.

## System architecture

### Component overview

New and modified backend modules under `backend/`:

- **`backend/migrations/1765500000000_user-response-cache.ts` (new):** Reversible migration creating `user_search_response_cache`, `user_series_profile_cache`, and `user_person_profile_cache`, foreign keys (`ON DELETE CASCADE` on `users.id`), GIN indexes on `referenced_series_ids` / `referenced_person_ids`, and B-tree indexes on `series_id` and `expires_at`.
- **`backend/src/types/cache.ts` (new):** Shared cache metadata types (`CacheHeaderStatus = 'HIT-USER' | 'HIT-CATALOG' | 'MISS' | 'STALE'`, `CachedServiceResult<T> = { data: T; cacheStatus: CacheHeaderStatus }`, `UserCacheInvalidator` contract).
- **`backend/src/config/tvmazeCacheConfig.ts` (modified):** Adds `userResponseTtlMs` (default `604_800_000` = 7 days, `USER_RESPONSE_CACHE_TTL_MS`).
- **`backend/src/data/userResponseCacheRepository.ts` (new) & `backend/src/data/userResponseCacheQueries.ts` (new):** Parameterized PostgreSQL repository for reading, atomically upserting, surgically deleting, and purging expired rows across the 3 Layer 2 tables.
- **`backend/src/data/userCacheInvalidator.ts` (new):** Cohesive invalidation facade encapsulating the exact surgical invalidation rules for all 8 mutation domains and logging structured invalidation events.
- **`backend/src/data/tvmazeClient.ts` & `backend/src/data/tvmazeHttp.ts` (modified):** Optionally report Layer 1 lookup outcome (`hit` | `miss` | `stale`) via a lightweight per-call observer or result helper so read services compute `X-Cache` (`HIT-CATALOG` vs `MISS` vs `STALE`) accurately on Layer 2 misses.
- **`backend/src/services/searchService.ts`, `backend/src/services/seriesService.ts`, `backend/src/services/personService.ts` (modified):** Wrap authenticated lookups with Layer 2 read-through / write-through (skipping write when `partialData === true`, verifying `calendar_date === today` for Series Profile, extracting `referencedSeriesIds` / `referencedPersonIds`), keeping anonymous reads directly on Layer 1.
- **8 Mutation Services (modified via optional `UserCacheInvalidator` dependency):**
  - `backend/src/services/watchlistService.ts`
  - `backend/src/services/episodeTrackingService.ts`
  - `backend/src/services/listMembershipService.ts`
  - `backend/src/services/userListService.ts`
  - `backend/src/services/watchStreamingService.ts`
  - `backend/src/services/subscriptionService.ts`
  - `backend/src/services/seriesAvailabilityService.ts`
  - `backend/src/services/streamingServiceService.ts`
  - `backend/src/services/userManagementService.ts`
- **`backend/src/routes/searchRoutes.ts`, `backend/src/routes/seriesRoutes.ts`, `backend/src/routes/personRoutes.ts` (modified):** Set `res.setHeader('X-Cache', cacheStatus)` before `res.json(data)`.
- **`backend/src/app.ts` (modified):** Add `exposedHeaders: ['X-Cache']` to CORS middleware so browsers/E2E can read `X-Cache` across origins.
- **`backend/src/data/cacheCleanupScheduler.ts` (modified):** Purge expired Layer 2 rows (`expires_at <= NOW()`) alongside Layer 1 stale cleanup.
- **`backend/src/registerApiRouters.ts`, `backend/src/data/testDatabase.ts` (modified):** Wire `UserResponseCacheRepository` and `UserCacheInvalidator` across all services and add all 3 tables to `resetTestDatabase`.

```text
GET /api/series/:id (authenticated userId, locale)
  -> SeriesService.getSeriesProfileWithCache()
    -> 1. UserResponseCacheRepository.getSeriesProfile(userId, seriesId, locale, today)
       - Hit (expires_at > now AND calendar_date = today)
         -> return { data: cachedPayload, cacheStatus: 'HIT-USER' }
    -> 2. Miss -> Resolve Layer 1 (TvmazeClient Postgres cache) + user relational data
       - Assemble SeriesProfile
       - If !profile.partialData:
           UserResponseCacheRepository.upsertSeriesProfile(userId, seriesId, locale, today, profile, ttl)
       - Derive cacheStatus from Layer 1 telemetry ('STALE' | 'MISS' | 'HIT-CATALOG')
       -> return { data: profile, cacheStatus }
  -> SeriesRouter: res.setHeader('X-Cache', cacheStatus); res.json(profile)

POST/PUT/PATCH/DELETE (any of the 8 mutation domains)
  -> Service commits relational change in PostgreSQL
  -> UserCacheInvalidator.on...() executes surgical DELETE on affected Layer 2 rows
```

## Implementation design

### Primary interfaces

```ts
export type CacheHeaderStatus = 'HIT-USER' | 'HIT-CATALOG' | 'MISS' | 'STALE';

export type CachedResult<T> = {
  data: T;
  cacheStatus: CacheHeaderStatus;
};

export type UserCacheInvalidator = {
  onSeriesPersonalStateChanged(input: { userId: string; seriesId: number; affectsBadges: boolean }): Promise<void>;
  onPersonListMembershipChanged(userId: string, personId: number): Promise<void>;
  onUserListMetadataChanged(userId: string): Promise<void>;
  onUserSubscriptionsChanged(userId: string): Promise<void>;
  onSeriesAvailabilityChanged(seriesId: number): Promise<void>;
  onGlobalStreamingServiceChanged(): Promise<void>;
  onUserRoleChanged(userId: string): Promise<void>;
  onUserDeleted(userId: string, contributedSeriesIds: number[]): Promise<void>;
};
```

```ts
UserResponseCacheRepository
  getSearch(input: SearchCacheKey): Promise<SearchResponse | null>
  upsertSearch(input: UpsertSearchCacheInput): Promise<void>
  getSeriesProfile(input: SeriesCacheKey): Promise<SeriesProfile | null>
  upsertSeriesProfile(input: UpsertSeriesCacheInput): Promise<void>
  getPersonProfile(input: PersonCacheKey): Promise<PersonProfile | null>
  upsertPersonProfile(input: UpsertPersonCacheInput): Promise<void>
  purgeExpired(): Promise<number>
```

### Data models

#### PostgreSQL Schema — `user_search_response_cache`

| Column                  | Type          | Required | Description                                                               |
| ----------------------- | ------------- | -------- | ------------------------------------------------------------------------- |
| `user_id`               | `uuid`        | yes (PK) | FK -> `users(id) ON DELETE CASCADE`                                       |
| `search_type`           | `text`        | yes (PK) | One of `'all'`, `'series'`, `'person'`                                    |
| `query_hash`            | `char(64)`    | yes (PK) | SHA-256 of normalized query (shared with Layer 1 `searchQueryNormalizer`) |
| `locale`                | `text`        | yes (PK) | Request locale (`'en'` or `'pt-BR'`)                                      |
| `normalized_query`      | `text`        | yes      | Normalized search string for diagnostics                                  |
| `payload`               | `jsonb`       | yes      | Complete `SearchResponse` JSON ready for HTTP response                    |
| `referenced_series_ids` | `integer[]`   | yes      | Distinct series IDs present in `payload.items` (GIN-indexed)              |
| `referenced_person_ids` | `integer[]`   | yes      | Distinct person IDs present in `payload.items` (GIN-indexed)              |
| `created_at`            | `timestamptz` | yes      | Timestamp when entry was cached                                           |
| `expires_at`            | `timestamptz` | yes      | Expiration timestamp (`created_at + userResponseTtlMs`), indexed          |

```sql
CREATE TABLE user_search_response_cache (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  search_type TEXT NOT NULL CHECK (search_type IN ('all', 'series', 'person')),
  query_hash CHAR(64) NOT NULL,
  locale TEXT NOT NULL,
  normalized_query TEXT NOT NULL,
  payload JSONB NOT NULL,
  referenced_series_ids INTEGER[] NOT NULL DEFAULT '{}',
  referenced_person_ids INTEGER[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, search_type, query_hash, locale)
);
CREATE INDEX idx_user_search_cache_series_ids ON user_search_response_cache USING GIN (referenced_series_ids);
CREATE INDEX idx_user_search_cache_person_ids ON user_search_response_cache USING GIN (referenced_person_ids);
CREATE INDEX idx_user_search_cache_expires_at ON user_search_response_cache (expires_at);
```

#### PostgreSQL Schema — `user_series_profile_cache`

| Column          | Type          | Required | Description                                                               |
| --------------- | ------------- | -------- | ------------------------------------------------------------------------- |
| `user_id`       | `uuid`        | yes (PK) | FK -> `users(id) ON DELETE CASCADE`                                       |
| `series_id`     | `integer`     | yes (PK) | TVmaze show ID                                                            |
| `locale`        | `text`        | yes (PK) | Request locale (`'en'` or `'pt-BR'`)                                      |
| `calendar_date` | `date`        | yes      | Business calendar date (`YYYY-MM-DD`) when `streamingAvailability` was computed |
| `payload`       | `jsonb`       | yes      | Complete `SeriesProfile` JSON (lists, tracking, seasons, watchStreamings, streamingAvailability) |
| `created_at`    | `timestamptz` | yes      | Timestamp when entry was cached                                           |
| `expires_at`    | `timestamptz` | yes      | Expiration timestamp (`created_at + userResponseTtlMs`), indexed          |

```sql
CREATE TABLE user_series_profile_cache (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  series_id INTEGER NOT NULL,
  locale TEXT NOT NULL,
  calendar_date DATE NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, series_id, locale)
);
CREATE INDEX idx_user_series_cache_series_id ON user_series_profile_cache (series_id);
CREATE INDEX idx_user_series_cache_expires_at ON user_series_profile_cache (expires_at);
```

#### PostgreSQL Schema — `user_person_profile_cache`

| Column                  | Type          | Required | Description                                                               |
| ----------------------- | ------------- | -------- | ------------------------------------------------------------------------- |
| `user_id`               | `uuid`        | yes (PK) | FK -> `users(id) ON DELETE CASCADE`                                       |
| `person_id`             | `integer`     | yes (PK) | TVmaze person ID                                                          |
| `locale`                | `text`        | yes (PK) | Request locale (`'en'` or `'pt-BR'`)                                      |
| `payload`               | `jsonb`       | yes      | Complete `PersonProfile` JSON (person lists + pre-sorted credit lists)    |
| `referenced_series_ids` | `integer[]`   | yes      | Distinct series IDs across `castCredits` and `crewCredits` (GIN-indexed)  |
| `created_at`            | `timestamptz` | yes      | Timestamp when entry was cached                                           |
| `expires_at`            | `timestamptz` | yes      | Expiration timestamp (`created_at + userResponseTtlMs`), indexed          |

```sql
CREATE TABLE user_person_profile_cache (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  person_id INTEGER NOT NULL,
  locale TEXT NOT NULL,
  payload JSONB NOT NULL,
  referenced_series_ids INTEGER[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, person_id, locale)
);
CREATE INDEX idx_user_person_cache_series_ids ON user_person_profile_cache USING GIN (referenced_series_ids);
CREATE INDEX idx_user_person_cache_expires_at ON user_person_profile_cache (expires_at);
```

#### Complete Mutation-to-Invalidation Mapping

| # | Mutation Service & Action | SQL Invalidation Executed |
| - | ------------------------- | ------------------------- |
| 1 | `WatchlistService` (`add`, `updateStatus`, `remove`) & `ListMembershipService` (`updateSeriesMembership`) | `DELETE user_series_profile_cache WHERE user_id = $1 AND series_id = $2`; `DELETE user_search_response_cache WHERE user_id = $1 AND referenced_series_ids @> ARRAY[$2]::int[]`; `DELETE user_person_profile_cache WHERE user_id = $1 AND referenced_series_ids @> ARRAY[$2]::int[]` |
| 2 | `EpisodeTrackingService` (`toggleEpisode`, `markSeason`, `unmarkSeason`) | Always `DELETE user_series_profile_cache WHERE user_id = $1 AND series_id = $2`; if primary status changed, also run GIN invalidation on `user_search_response_cache` and `user_person_profile_cache` for `seriesId` |
| 3 | `UserListService` (edit/delete list) & `ListMembershipService` (`updatePersonMembership`) | List metadata edit/delete: `DELETE` all 3 tables `WHERE user_id = $1`. Person membership: `DELETE user_person_profile_cache WHERE user_id = $1 AND person_id = $2` + `DELETE user_search_response_cache WHERE user_id = $1 AND referenced_person_ids @> ARRAY[$2]::int[]` |
| 4 | `WatchStreamingService` (`create`, `update`, `delete`) | `DELETE user_series_profile_cache WHERE user_id = $1 AND series_id = $2` |
| 5 | `SubscriptionService` (`create`, `update`, `inactivate`, `delete`) | `DELETE user_series_profile_cache WHERE user_id = $1` |
| 6 | `SeriesAvailabilityService` (`create`, `update`, `delete`) | `DELETE user_series_profile_cache WHERE series_id = $1` (all users) |
| 7 | `StreamingServiceService` (`update`, `delete` by ADMIN) | `DELETE FROM user_series_profile_cache` (all users) |
| 8 | `UserManagementService` (`updateUser` role change, `deleteUser`) | Role change: `DELETE user_series_profile_cache WHERE user_id = $1`. Delete user: query contributed `series_id`s from `series_streaming_availability` first, delete user (`CASCADE` wipes own rows), then `DELETE user_series_profile_cache WHERE series_id = ANY($1::int[])` |

> **Variant (`partialData: true`):** When `SeriesService` (crew or AKAs failed) or `PersonService` (cast or crew failed) produces `partialData: true`, the response is returned to the caller normally with `X-Cache: MISS` or `STALE`, and Layer 2 `upsert` is skipped so incomplete responses are never cached for 7 days.

### API endpoints

#### Overview

| Method | Route             | Description                                                          |
| ------ | ----------------- | -------------------------------------------------------------------- |
| `GET`  | `/api/search`     | Existing search endpoint enhanced with Layer 2 cache & `X-Cache`     |
| `GET`  | `/api/series/:id` | Existing series profile enhanced with Layer 2 cache & `X-Cache`      |
| `GET`  | `/api/people/:id` | Existing person profile enhanced with Layer 2 cache & `X-Cache`      |

---

#### `GET /api/search`, `GET /api/series/:id`, `GET /api/people/:id`

All query parameters, status codes, JSON response bodies, and error envelopes remain 100% identical to existing contracts. One standard observability response header is added:

**Response Headers**

| Header    | Values                                                | When                                                                      |
| --------- | ----------------------------------------------------- | ------------------------------------------------------------------------- |
| `X-Cache` | `HIT-USER` \| `HIT-CATALOG` \| `MISS` \| `STALE`      | Always returned on `200 OK` responses for Search, Series, and Person APIs |

**Example - warm authenticated hit**

```http
GET /api/series/169
Cookie: nbw_session=...
Accept-Language: en
```

```http
HTTP/1.1 200 OK
X-Cache: HIT-USER
Content-Type: application/json
```

> Note: On `GET /api/search`, `payload.query` returned on a `HIT-USER` reflects the caller's current trimmed `query` parameter (`{ ...cachedPayload, query: input.query }`) so the frontend always sees the exact text the user typed even when served from a normalized accent/case variant hit!

## Integration points

- Depends directly on Layer 1 (`TvmazeClient`, `searchQueryNormalizer`, `CacheCleanupScheduler`) delivered by **PRD 1 (`prd-tvmaze-postgres-cache-resilience`)**.
- Reuses `getTodayCalendarDate` and `loadTimezoneConfig` (`backend/src/services/calendarDate.ts`, `backend/src/config/timezoneConfig.ts`) so `user_series_profile_cache.calendar_date` uses the exact same business timezone as `SeriesAvailabilityService`.
- CORS middleware (`backend/src/app.ts`) exposes `X-Cache` via `exposedHeaders: ['X-Cache']`.

## Testing approach

Coverage target: **>= 80%** across backend statements, branches, functions, and lines (`AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                    |
| ----- | --------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| UT-01 | `UserCacheInvalidator` dispatches exact surgical repository calls for all 8 domains | AC-04, AC-05      | Each domain method calls only the mapped delete operations and logs structured invalidation events |
| UT-02 | `SearchService` read-through/write-through, query echo preservation, and anonymous bypass | AC-01, AC-03, AC-06 | Authenticated miss caches with `referencedSeriesIds`/`referencedPersonIds`; second call returns `HIT-USER` echoing caller `query`; anonymous skips Layer 2 |
| UT-03 | `SeriesService` daily `calendar_date` rollover and `partialData` skip guard       | AC-02, AC-03        | Matching `calendar_date` returns `HIT-USER`; yesterday's `calendar_date` misses and refreshes; `partialData: true` never calls `upsertSeriesProfile` |
| UT-04 | `PersonService` Layer 2 caching, `referencedSeriesIds` extraction, and `partialData` guard | AC-01, AC-02, AC-03 | Extracts distinct credit `seriesId`s for GIN; skips write when `partialData: true`; anonymous bypasses Layer 2 |

### Integration tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                    |
| ----- | --------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| IT-01 | Migration `1765500000000_user-response-cache` + `UserResponseCacheRepository` GIN & rollover | AC-01, AC-02, AC-06 | Tables, FKs (`ON DELETE CASCADE`), GIN indexes work; GIN `@>` deletes only rows referencing target ID; `purgeExpired` removes expired rows |
| IT-02 | Multi-user isolation, bilingual locale keying, `X-Cache` transitions, and restart persistence | AC-01, AC-03, AC-06 | `MISS` -> `HIT-USER` across recreated app instance; User A vs User B isolated; `en` vs `pt-BR` isolated; anonymous returns `HIT-CATALOG`/`MISS` |
| IT-03 | Surgical invalidation on Watchlist, Episodes (same vs changed status), Custom Lists, and Watch Streamings | AC-04 | Mutating Series X invalidates Series X + matching Search/Person while leaving unrelated Search/Person at `HIT-USER`; Watch Streaming invalidates only Series X; List rename invalidates all user caches |
| IT-04 | Cross-user/global invalidation on Subscriptions, Series Availability, Admin Streaming Catalog, and Admin User delete/role | AC-05 | Subscription change invalidates user's series caches; Availability change invalidates all users on that series; Catalog edit invalidates all series caches; User delete cascades own rows + invalidates contributed series ("Former user") |

### E2E tests

| ID     | Test case name                                                                   | Acceptance criteria | Expected result                                                                                   |
| ------ | -------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------- |
| E2E-01 | Authenticated Search, Series, and Person flows show `HIT-USER` and refresh immediately after watchlist, episode, list, watch-streaming, and availability mutations | AC-01, AC-04, AC-05, AC-06 | Playwright inspects `X-Cache` responses (`MISS`/`HIT-CATALOG` -> `HIT-USER` -> refreshed after mutation) and verifies fresh UI badges, episode counts, watch streamings, and availability in `en` and `pt-BR` |

## Development sequencing

### Build order

1. **Migration, types, `.env` TTL & test DB reset (`Task 1.0`):** Provision the 3 Layer 2 JSONB tables with GIN/B-tree indexes and `CacheHeaderStatus` types.
2. **`UserResponseCacheRepository` & `UserCacheInvalidator` (`Task 2.0`):** Implement PostgreSQL persistence, surgical GIN deletion queries, and Layer 2 expiration purging.
3. **Read-through / write-through in `SearchService`, `SeriesService`, `PersonService` (`Task 3.0`):** Wire Layer 2 lookup/write, `calendar_date` rollover, `partialData` skip guard, and Layer 1 telemetry propagation.
4. **Wire `UserCacheInvalidator` across all 8 mutation services (`Task 4.0`):** Connect surgical invalidations after every relational write without introducing circular dependencies.
5. **Routes (`X-Cache` header), CORS exposure & `CacheCleanupScheduler` integration (`Task 5.0`):** Expose `X-Cache` on `/api/search`, `/api/series/:id`, `/api/people/:id`, and wire Layer 2 cleanup into periodic sweeps.
6. **Full integration & Playwright E2E validation (`Task 6.0`):** Verify all 8 invalidation domains, GIN isolation, multi-user/locale isolation, rollover, and full regression.

### Technical dependencies

- Requires **PRD 1 (`prd-tvmaze-postgres-cache-resilience`)** implemented and migrated first (`searchQueryNormalizer.ts`, Layer 1 cache telemetry, `CacheCleanupScheduler`).
- PostgreSQL 18.7 running (`npm run db:up`).

## Monitoring and observability

- HTTP `X-Cache` response header (`HIT-USER`, `HIT-CATALOG`, `MISS`, `STALE`) on Search, Series Profile, and Person Profile endpoints.
- Structured JSON logs via `logger`:
  - `info`: `User response cache hit`, `User response cache populated`, `User response cache invalidated` (`scope`, `userId`, `seriesId`, `personId`, `deletedCount`), `User response cache cleanup completed`.
- No secrets, passwords, or session tokens logged.

## Technical considerations

### Key decisions

- **Surgical delete-on-write with GIN-indexed `INTEGER[]` vs in-place JSONB patching:** In-place JSONB updates across badges, episode counts, availability overlays, and locales are brittle and error-prone; GIN-backed `DELETE` takes <1ms per mutation, keeps unrelated searches/person profiles cached, and guarantees 100% fidelity on re-hydration from Layer 1 + Postgres.
- **`calendar_date DATE` column on `user_series_profile_cache`:** `streamingAvailability` categorizes entries into `current`/`upcoming`/`past` relative to today's business calendar date; checking `calendar_date = $today` in the lookup query gives effortless midnight rollover without needing a midnight cron job.
- **Preserving caller's `query` on `HIT-USER` Search responses:** Ensures `"Breaking Bad"` and `"bréaking-bád"` hit the same cache row while still returning `response.query === req.query.q.trim()` cleanly.
- **Invalidation runs AFTER successful relational commit:** If a mutation fails validation or DB constraint checks, cached data is untouched; once committed, invalidation executes before returning the HTTP response so the client's very next GET is guaranteed fresh (read-your-own-writes consistency).

### Known risks

- **Forgetting a mutation path:** Mitigated by auditing every write path in `backend/src/services/` (all 8 mutation domains documented in the matrix) and verifying every single domain with dedicated integration tests (`IT-03`, `IT-04`).
- **Quick-add from Shared Lists / Recommended Series:** Both frontend flows call `POST /api/watchlist` or `PUT /api/series/:id/lists` (already routed through `WatchlistService` and `ListMembershipService`), so invalidation fires automatically with zero duplication.
- **Unbounded `user_search_response_cache` growth per user:** Mitigated by 7-day TTL + 6h periodic cleanup sweep (`DELETE WHERE expires_at <= NOW()`).

### Compliance with AGENTS.md and the rules

Read and verified `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/javascript-typescript.md`, `.agents/rules/node.md`, `.agents/rules/folder-structure.md`, and `.agents/rules/tests.md`:
- Every `.ts` file `<= 100` lines, every function/method `<= 30` lines, `<= 3` parameters (named parameter objects), guard clauses (`<= 3` nesting), zero code comments, zero blank lines inside functions, zero `any`.
- Reversible TypeScript `node-pg-migrate` migrations; parameterized SQL; no circular dependencies (`config -> routes -> services -> data -> types`); centralized `logger`; graceful shutdown preserved.
- Backend `npm test` (>= 80% coverage), `npm run build`, and Playwright E2E required before completion.

### Skill compliance

No frontend application code is modified in PRD 2, so the `react` skill is not applicable. Implementation follows `execute-task`, `execute-qa`, and `execute-review` workflow skills.

### Relevant and dependent files

- `backend/migrations/1765500000000_user-response-cache.ts` (new)
- `backend/.env.example` (modified)
- `backend/src/types/cache.ts` (new)
- `backend/src/config/tvmazeCacheConfig.ts` (modified)
- `backend/src/data/userResponseCacheQueries.ts` (new)
- `backend/src/data/userResponseCacheRepository.ts` (new)
- `backend/src/data/userCacheInvalidator.ts` (new)
- `backend/src/data/cacheCleanupScheduler.ts` (modified)
- `backend/src/data/testDatabase.ts` (modified)
- `backend/src/services/searchService.ts`, `seriesService.ts`, `personService.ts` (modified)
- `backend/src/services/watchlistService.ts`, `episodeTrackingService.ts`, `listMembershipService.ts`, `userListService.ts`, `watchStreamingService.ts`, `subscriptionService.ts`, `seriesAvailabilityService.ts`, `streamingServiceService.ts`, `userManagementService.ts` (modified)
- `backend/src/routes/searchRoutes.ts`, `seriesRoutes.ts`, `personRoutes.ts` (modified)
- `backend/src/app.ts`, `backend/src/registerApiRouters.ts` (modified)
- `e2e/user-response-cache.spec.ts` (new)
