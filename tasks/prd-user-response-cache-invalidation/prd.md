# Product Requirements Document (PRD) — User-Personalized Final API Response Cache & Surgical Invalidation

## Overview

Even with Layer 1 TVmaze catalog data cached in PostgreSQL (`prd-tvmaze-postgres-cache-resilience`), every authenticated request to Search (`GET /api/search`), Series Profile (`GET /api/series/:id`), and Person Profile (`GET /api/people/:id`) still runs multiple relational queries and in-memory assembly passes per request—hydrating custom list badges, watchlist tracking state, watched episode flags across all seasons, personal "Where I Watch / Watched" streaming entries, active subscriptions, and community "Where to Stream" availability overlays.

This feature (`prd-user-response-cache-invalidation`) introduces **Layer 2: per-user final API response caching in PostgreSQL JSONB** for authenticated users, keyed by `(user_id, domain_key, locale)` across dedicated tables for Search, Series Profile, and Person Profile. Every backend mutation affecting a user's personalized view (or global streaming/availability data) performs **surgical delete-on-write invalidation**—using PostgreSQL `INTEGER[]` reference columns with GIN indexes so unrelated cached searches and person profiles remain warm—while exposing `X-Cache` observability headers (`HIT-USER`, `HIT-CATALOG`, `MISS`, `STALE`) and preserving strict multi-user privacy isolation.

## Objectives

- **Sub-10ms warm authenticated reads:** Serve repeated authenticated Search, Series Profile, and Person Profile requests via a single primary-key PostgreSQL JSONB read (`X-Cache: HIT-USER`), skipping relational hydration and payload assembly.
- **100% consistency on every user and catalog mutation:** Guarantee that every mutation across all 8 mapped mutation domains immediately invalidates affected user cache entries so the very next read reflects fresh state with zero stale-UI glitches.
- **Surgical invalidation precision:** Avoid wiping a user's entire cache when editing a single series or person by indexing `referenced_series_ids` and `referenced_person_ids` with PostgreSQL GIN indexes.
- **Automatic calendar-day freshness for availability windows:** Automatically bypass/repopulate cached Series Profiles across midnight date rollovers so `streamingAvailability` `current`/`upcoming`/`past` classifications stay exact.
- **Strict tenant isolation & anonymous efficiency:** Guarantee zero cross-user leakage (`user_id` composite primary key with `ON DELETE CASCADE`) while keeping anonymous visitors reading directly from Layer 1 without creating anonymous rows in Layer 2 tables.

## User stories

- **US1:** As a signed-in user browsing search results, series profiles, and person profiles repeatedly, I want my complete personalized view (including my list badges, watched episodes, personal streaming logs, and subscription highlights) to load instantaneously from cache.
- **US2:** As a signed-in user updating my watchlist status, marking episodes watched, editing custom lists, logging where I watch a series, or updating my subscriptions, I want the affected series, person, and search pages to reflect my changes immediately on the next request without losing unrelated cached queries.
- **US3:** As a signed-in user viewing a series where another user or administrator updates "Where to Stream" availability or streaming catalog details (logo, name, active status), I want my cached series profile to refresh automatically on the next visit.
- **US4:** As an anonymous visitor, I want searches and series/person profiles to remain fast via Layer 1 catalog caching without seeing any user-specific data or writing anonymous rows to user cache tables.
- **US5:** As a developer or operator, I want a clear `X-Cache` HTTP response header (`HIT-USER`, `HIT-CATALOG`, `MISS`, `STALE`) and structured logs so cache effectiveness and invalidations can be verified effortlessly.

## Core features

### 1. Dedicated Per-User Final Response JSONB Tables (Layer 2)
Stores complete, ready-to-return API payloads per authenticated user and locale in PostgreSQL JSONB with a 7-day default TTL.
- **FR1:** Provision three dedicated PostgreSQL JSONB tables via reversible `node-pg-migrate` migration with `user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE` and default **7-day TTL** (configurable via `.env`):
  - `user_search_response_cache`: composite PK `(user_id, search_type, query_hash, locale)`, storing `normalized_query`, `payload JSONB` (`SearchResponse`), `referenced_series_ids INTEGER[]` (GIN-indexed), `referenced_person_ids INTEGER[]` (GIN-indexed), `created_at`, `expires_at`.
  - `user_series_profile_cache`: composite PK `(user_id, series_id, locale)`, storing `calendar_date DATE`, `payload JSONB` (`SeriesProfile`), `created_at`, `expires_at`, plus indexes on `series_id` and `expires_at`.
  - `user_person_profile_cache`: composite PK `(user_id, person_id, locale)`, storing `payload JSONB` (`PersonProfile`), `referenced_series_ids INTEGER[]` (GIN-indexed), `created_at`, `expires_at`.
- **FR2:** Execute the two-tier lookup flow on authenticated requests:
  1. Check Layer 2 (`user_*_cache`) for `(userId, domainKey, locale)` where `expires_at > NOW()` (and `calendar_date === today` for Series Profile). On hit, return cached JSONB immediately (`X-Cache: HIT-USER`).
  2. On miss/expiration/rollover, resolve via Layer 1 (`TvmazeClient` Postgres cache) + user relational data, assemble the final response, persist into Layer 2 **only when `partialData !== true`**, and return (`X-Cache: HIT-CATALOG`, `MISS`, or `STALE` depending on Layer 1 outcome).
- **FR3:** For unauthenticated (anonymous) requests, bypass Layer 2 read/write completely and compose directly from Layer 1 (`X-Cache: HIT-CATALOG`, `MISS`, or `STALE`).

### 2. Complete Surgical Delete-on-Write Invalidation (8 Mutation Domains)
Removes only the exact affected Layer 2 cache entries whenever underlying state changes so the next request repopulates fresh data cleanly.
- **FR4 (Watchlist & Primary Status — `WatchlistService`, `ListMembershipService`):** Any series watchlist add/update/remove or series list-membership change invalidates `user_series_profile_cache(userId, seriesId)` AND surgically invalidates `user_search_response_cache` and `user_person_profile_cache` rows for `userId` where `referenced_series_ids @> ARRAY[seriesId]`.
- **FR5 (Episode & Season Tracking — `EpisodeTrackingService`):** Toggling an episode or marking/unmarking a season invalidates `user_series_profile_cache(userId, seriesId)`; if the action automatically transitions the series' primary watch status (e.g., `want_to_watch` -> `watching` -> `watched`), also surgically invalidates matching `user_search_response_cache` and `user_person_profile_cache` rows via `referenced_series_ids`.
- **FR6 (Custom Lists & Person Membership — `UserListService`, `ListMembershipService`):**
  - Renaming, changing color/icon, or deleting any list (primary customization or custom list) invalidates all Layer 2 rows (`search`, `series`, `person`) for `userId`.
  - Adding/removing a person to/from lists invalidates `user_person_profile_cache(userId, personId)` and `user_search_response_cache` rows for `userId` where `referenced_person_ids @> ARRAY[personId]`.
  - Adding/removing a series to/from a specific custom list invalidates `user_series_profile_cache(userId, seriesId)` plus matching `search` and `person` rows via `referenced_series_ids`.
- **FR7 (Personal Watch Streamings — `WatchStreamingService`):** Adding, updating, or deleting a user's watch streaming record invalidates only `user_series_profile_cache(userId, seriesId)`.
- **FR8 (User Subscriptions — `SubscriptionService`):** Creating, updating, inactivating, or deleting a user's streaming subscription invalidates all `user_series_profile_cache` rows for `userId` (because `streamingAvailability[].isSubscribed` changes).
- **FR9 (Community "Where to Stream" Availability — `SeriesAvailabilityService`):** Creating, updating, or deleting an availability entry for `seriesId` invalidates `user_series_profile_cache` for **all users** matching that `seriesId`.
- **FR10 (Global Streaming Services Catalog — `StreamingServiceService`):** Admin updates (name, logo, website URL, active status) or deletion of a catalog streaming service invalidate `user_series_profile_cache` across all users.
- **FR11 (Admin User Management — `UserManagementService`):**
  - Deleting a user cascades deletion of all that user's Layer 2 cache rows (`ON DELETE CASCADE`) AND invalidates `user_series_profile_cache` for every `seriesId` where the deleted user contributed `series_streaming_availability` entries (so `submittedByUsername` updates to `"Former user"`).
  - Changing a user's role (`USER` <-> `ADMIN`) invalidates all `user_series_profile_cache` rows for that user (so `canEdit`/`canDelete` permissions update).

### 3. Observability (`X-Cache` Header) & Background Cleanup
Provides transparent cache telemetry and automatic pruning of expired user cache rows.
- **FR12:** Attach the HTTP response header `X-Cache` on `GET /api/search`, `GET /api/series/:id`, and `GET /api/people/:id` with values `HIT-USER`, `HIT-CATALOG`, `MISS`, or `STALE`, and emit structured `logger.info` events for Layer 2 hits, writes, and surgical invalidations.
- **FR13:** Extend the periodic `CacheCleanupScheduler` (from PRD 1) to also delete expired Layer 2 rows (`expires_at <= NOW()`) on its background schedule.

## Acceptance criteria

- **AC-01 (Layer 2 Cache Hit & Cross-Restart Persistence — FR1, FR2, FR12):** Given an authenticated user requesting `GET /api/search`, `GET /api/series/:id`, or `GET /api/people/:id`, when the same request (or accent/case-variant search query) is issued again—including after restarting/recreating the app instance—then the backend serves the identical JSON response from Layer 2 with `X-Cache: HIT-USER` and zero TVmaze or relational hydration queries.
- **AC-02 (Partial Data Protection & Daily Calendar Rollover — FR2):** Given a Series or Person response with `partialData: true`, it is never written to Layer 2; given a cached `user_series_profile_cache` row whose `calendar_date` is yesterday, when the user requests `/api/series/:id` today, then Layer 2 treats it as stale/missed, recomputes `streamingAvailability` statuses for today, and overwrites the cache row with today's `calendar_date`.
- **AC-03 (Strict Multi-User Isolation & Anonymous Bypass — FR1, FR3):** Given User A and User B requesting the same series, person, or search query, each user receives only their own lists, tracking, subscriptions, and watch streamings from their own `user_id` cache rows; anonymous requests never read or write Layer 2 tables and return `X-Cache: HIT-CATALOG`, `MISS`, or `STALE`.
- **AC-04 (Surgical GIN Invalidation — Watchlist, Episodes, Lists, Watch Streamings — FR4, FR5, FR6, FR7):**
  - Updating watchlist/lists for Series X invalidates `user_series_profile_cache(user, X)` and only `search`/`person` cache rows referencing Series X, while unrelated cached searches (e.g., Series Y) and unrelated person profiles remain `HIT-USER`.
  - Toggling an episode without changing primary status or adding/editing/deleting a watch streaming entry invalidates only `user_series_profile_cache(user, X)` without invalidating search/person caches; an episode toggle that transitions primary status also invalidates matching search/person rows.
  - Renaming/recoloring/deleting a custom list invalidates all Layer 2 rows for that user; updating a person's list membership invalidates that person's profile and matching searches via `referenced_person_ids`.
- **AC-05 (Cross-User & Global Invalidation — Subscriptions, Availability, Catalog, Admin Users — FR8, FR9, FR10, FR11):**
  - Changing a user's subscriptions invalidates their `user_series_profile_cache` rows (reflecting updated `isSubscribed`).
  - Adding/editing/deleting `series_streaming_availability` for Series X invalidates `user_series_profile_cache` for **all users** on Series X.
  - Admin editing/deactivating a `streaming_service` invalidates `user_series_profile_cache` across users.
  - Admin deleting a user removes their Layer 2 cache via `CASCADE` and invalidates `user_series_profile_cache` for series where they contributed availability (`"Former user"`).
- **AC-06 (Bilingual Locale Keying, `X-Cache` Header & Cleanup — FR1, FR12, FR13):** Given a user switching between `en` and `pt-BR`, both locales maintain independent Layer 2 rows (`en` never leaks Portuguese labels or vice versa), `X-Cache` accurately reports `HIT-USER` / `HIT-CATALOG` / `MISS` / `STALE`, and expired Layer 2 rows are purged by the background cleanup scheduler.

## User experience

- Completely seamless for frontend users: existing UI components require zero changes while experiencing noticeably snappier repeat navigation across Search, Series Profiles, and Person Profiles.
- Every mutation immediately reflects in the UI on the next fetch with zero stale badges, stale episode counts, stale streaming labels, or stale availability statuses.

## High-level technical constraints

- Depends on **PRD 1 (`prd-tvmaze-postgres-cache-resilience`)** for normalized search query hashing (`searchQueryNormalizer.ts`), Layer 1 TVmaze Postgres cache hit/miss/stale telemetry, and `CacheCleanupScheduler`.
- Must preserve strict separation between `frontend/` and `backend/`; all schema changes managed via reversible TypeScript `node-pg-migrate` migrations in `backend/migrations/`.
- Must respect CORS `Access-Control-Expose-Headers: X-Cache` if clients/E2E inspect `X-Cache` across origins (e.g., frontend `:5173` -> backend `:3000`).
- Must avoid circular dependencies between services and repositories (`config -> routes -> services -> data -> types`).

## Out of scope

- Caching other endpoints such as `/api/watchlist`, `/api/lists`, `/api/collaborations`, `/api/recommendations`, `/api/friends`, or `/api/shared` (focused strictly on Search, Series Profile, and Person Profile per user scope).
- In-place JSONB patching on writes (explicitly replaced by surgical delete-on-write for guaranteed consistency).
- Redis or external distributed cache servers.
- Frontend UI changes to display `X-Cache` headers visually.
