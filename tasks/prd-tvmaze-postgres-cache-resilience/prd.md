# Product Requirements Document (PRD) — TVmaze PostgreSQL JSONB Cache, Deduplication & Rate Limiter

## Overview

**NEXT BINGE WATCH** currently caches upstream TVmaze API responses in a volatile, single-process in-memory `TtlCache` (500-entry cap, 5-minute TTL) that loses all cached catalog data on every server restart. Additionally, outbound requests to the public TVmaze API lack proactive rate limiting (relying solely on a single reactive retry after receiving HTTP `429`), and in-flight request deduplication keys raw search strings without normalizing casing, accents, or punctuation.

This feature (`prd-tvmaze-postgres-cache-resilience`) introduces a persistent, platform-wide **Layer 1 TVmaze JSONB cache in PostgreSQL**—with dedicated tables per TVmaze endpoint, accent-insensitive normalized SHA-256 search keys, pre-sorted person cast/crew credits, normalized single-flight request deduplication, a proactive outbound rate limiter with bounded FIFO queueing and global `429` cooldown, `stale-if-error` fallback resilience, and automatic background cleanup. It lays the foundation for personalized user-level response caching (`prd-user-response-cache-invalidation`) while immediately accelerating all catalog consumers (Search, Series Profile, Person Profile, Collaborations, Recommendations, and Watchlist hydration).

## Objectives

- **Eliminate redundant TVmaze upstream calls:** Achieve >= 95% cache hit rate on repeated catalog/search queries across server restarts within the configured multi-day TTL windows (3 days for search endpoints, 7 days for entity/profile/page endpoints).
- **Eliminate duplicate concurrent outbound requests:** Coalesce 100% of simultaneous requests targeting equivalent normalized search terms (e.g., `"Breaking Bad"` and `"  bréaking-bád! "`) or identical entity IDs into a single upstream TVmaze HTTP call.
- **Prevent TVmaze HTTP `429` throttling spikes:** Enforce a proactive outbound rate limit (default 18 requests / 10 seconds, safely below TVmaze's 20 / 10s limit) using a bounded FIFO queue and global `Retry-After` cooldown.
- **Pre-sort person credits at catalog cache write time:** Persist person cast and crew credits already sorted chronologically (newest premiere first) while retaining the full TVmaze `_embedded` structure so both Person Profile and Collaborations consume pre-sorted cached data with zero repeated sorting cost.
- **Maintain catalog availability during upstream outages:** Serve expired cached TVmaze payloads (`stale-if-error`) whenever the upstream API returns `5xx`, times out, or exhausts rate-limit wait budgets.

## User stories

- **US1:** As any visitor or signed-in user searching for series or people, I want repeated searches (even with different capitalization, accents, or extra punctuation) to return instantly from PostgreSQL without waiting on the TVmaze API.
- **US2:** As a signed-in user viewing Series Profiles, Person Profiles, or running Multi-Person Collaborations, I want show metadata, episodes, cast, crew, AKAs, and person credits (already sorted newest-first) to persist across backend restarts so navigation stays fast and consistent.
- **US3:** As a platform operator, I want concurrent bursts and high traffic to never overwhelm the public TVmaze API limit (20 requests / 10s), queuing excess calls smoothly and falling back to stale cached data if TVmaze becomes temporarily unavailable.
- **US4:** As a platform operator, I want expired cache entries to be purged automatically on a safe background schedule (retaining a 30-day stale grace window for resilience) so PostgreSQL storage stays bounded without manual intervention.

## Core features

### 1. Search Query Normalization & Deterministic Hashing
Standardizes free-text search terms before deduplication, cache lookup, and upstream querying so cosmetic text variations share the exact same cache entry.
- **FR1:** Normalize every search query by applying Unicode NFD decomposition, stripping combining diacritical marks, lowercasing, replacing any sequence of non-alphanumeric characters (`[^a-z0-9]+`) with a single ASCII space, and trimming leading/trailing whitespace; compute a deterministic lowercase hex SHA-256 hash (`query_hash`) from the normalized string.
- **FR2:** Preserve single spaces between alphanumeric tokens (e.g., `"  Bréaking-Bád!! "` → `"breaking bad"`) to prevent false collisions between distinct multi-word queries while collapsing formatting/accent variants into one key.

### 2. Dedicated PostgreSQL JSONB Tables per TVmaze Endpoint
Replaces volatile in-memory caching (`TtlCache`) with PostgreSQL JSONB persistence as the single source of truth for all TVmaze endpoints.
- **FR3:** Provision dedicated PostgreSQL JSONB tables via reversible `node-pg-migrate` migration for every TVmaze endpoint used by the backend:
  - Search endpoints (**TTL: 3 days**): `tvmaze_search_shows_cache` and `tvmaze_search_people_cache` keyed by `query_hash` (storing `normalized_query`, `payload JSONB`, `fetched_at`, `expires_at`).
  - Entity/catalog endpoints (**TTL: 7 days**): `tvmaze_shows_cache`, `tvmaze_show_crew_cache`, `tvmaze_show_akas_cache`, `tvmaze_people_cache`, `tvmaze_person_cast_credits_cache`, `tvmaze_person_crew_credits_cache`, and `tvmaze_shows_page_cache`.
- **FR4:** Before persisting `tvmaze_person_cast_credits_cache` and `tvmaze_person_crew_credits_cache`, sort the credit entries using the canonical newest-premiere-first ordering rule while preserving the complete TVmaze JSON fields (`_embedded.show`, `_embedded.character`, `type`) so `PersonService` and `CollaborationService` share the exact same cached records without re-sorting.
- **FR5:** Never persist HTTP error responses (`4xx`/`5xx`), timeout failures, or incomplete upstream payloads into PostgreSQL cache tables; `404 Not Found` entity responses must remain uncached (returning `null` as before).
- **FR6:** Remove the legacy in-memory `TtlCache` from TVmaze runtime wiring so PostgreSQL is the sole authoritative Layer 1 cache store.

### 3. Normalized Single-Flight Request Deduplication
Prevents cache stampedes when multiple requests miss simultaneously.
- **FR7:** Coalesce concurrent in-process requests targeting the same normalized cache key (e.g., `search:shows:<query_hash>`, `show:<id>`, `person:cast:<id>`) onto a single shared `Promise`, guaranteeing at most one PostgreSQL lookup + one outbound TVmaze HTTP request per in-flight key.
- **FR8:** Persist fetched payloads using atomic idempotent upserts (`INSERT ... ON CONFLICT DO UPDATE`) so near-simultaneous writes never fail with unique constraint violations.

### 4. Proactive Outbound TVmaze Rate Limiter & Global `429` Cooldown
Protects the application against TVmaze's 20 requests / 10 seconds IP quota.
- **FR9:** Gate all actual outbound HTTP fetches to TVmaze (cache misses only; cache hits bypass the limiter completely) through a proactive sliding-window / token-bucket rate limiter configured via `.env` (defaults: `18` requests per `10000ms`, max FIFO queue depth `50`, queue wait timeout `8000ms`).
- **FR10:** Queue excess outbound misses in FIFO order until a rate-limit slot opens. If the queue is full or a queued caller exceeds the wait timeout, abort the upstream attempt with `UPSTREAM_RATE_LIMITED` (eligible for `stale-if-error` fallback).
- **FR11:** If TVmaze still responds with HTTP `429`, record a shared cooldown window honoring the `Retry-After` header (clamped safely) so all concurrent/subsequent outbound calls pause until cooldown expires, retrying once before failing over to `stale-if-error` or `UPSTREAM_RATE_LIMITED`.

### 5. `Stale-if-Error` Resilience, Observability & Automatic Cleanup
Ensures graceful degradation and bounded database growth.
- **FR12:** When a cached row exists in PostgreSQL with `expires_at <= NOW()`, attempt a fresh upstream fetch; if the upstream call fails (`UPSTREAM_UNAVAILABLE`, `UPSTREAM_TIMEOUT`, or `UPSTREAM_RATE_LIMITED`), return the expired cached `payload` as a resilient stale fallback and emit a structured warning log (`cacheStatus: 'stale'`).
- **FR13:** Run a lightweight periodic background cleanup task (`setInterval(...).unref()`, default every 6 hours, configurable via `.env`) that deletes Layer 1 cache rows whose `expires_at` is older than the stale retention window (default **30 days** past expiration), and cleanly cancels the interval during graceful `SIGTERM`/`SIGINT` shutdown.
- **FR14:** Emit structured JSON log events via `logger` for cache hits, misses, stale fallbacks, coalesced single-flight joins, rate-limiter waits, and cleanup runs without logging sensitive data.

## Acceptance criteria

- **AC-01 (Normalized Search Key & Persistence — FR1, FR2, FR3, FR6):** Given an empty cache, when a client searches for `"Bréaking-Bád!!"` and subsequently searches for `"  breaking   bad "` (including after recreating the app instance / simulating restart), then TVmaze `/search/shows` is called exactly once and the second request is served from `tvmaze_search_shows_cache`.
- **AC-02 (Dedicated Entity Tables & Pre-Sorted Person Credits — FR3, FR4, FR5):** Given a cold cache, when `PersonService` or `CollaborationService` loads a person's cast and crew credits, then `tvmaze_person_cast_credits_cache` and `tvmaze_person_crew_credits_cache` store the full TVmaze objects already sorted newest-premiere-first, subsequent reads hit PostgreSQL with zero TVmaze calls, and upstream `404`/`5xx` responses are never cached.
- **AC-03 (Single-Flight Request Deduplication — FR7, FR8):** Given a cold cache, when 5 concurrent requests ask for `"Breaking Bad"`, `"breaking bad"`, and `"BRÉAKING  BAD!"` (or the same show ID) simultaneously, then exactly 1 outbound HTTP call is made to TVmaze, all 5 callers resolve with the identical payload, and PostgreSQL contains 1 valid row.
- **AC-04 (Proactive Rate Limiter & Global `429` Cooldown — FR9, FR10, FR11):** Given a configured rate limit of `N` requests per window, when `N + 3` distinct cache-miss calls are issued concurrently, then the first `N` execute immediately, the remaining `3` wait in FIFO order until the window advances without triggering `429`; if the queue overflows or times out, `UPSTREAM_RATE_LIMITED` is raised; if upstream returns `429` with `Retry-After`, all queued callers honor the shared cooldown.
- **AC-05 (`Stale-if-Error` Fallback — FR12):** Given an expired row (`expires_at < NOW()`) in a TVmaze cache table, when a request triggers revalidation and TVmaze fails with `503`, timeout, or `429`, then the backend returns the stale cached payload successfully and logs a structured `stale` event instead of failing the request.
- **AC-06 (Periodic Cleanup & Graceful Shutdown — FR13, FR14):** Given rows expired by more than 30 days and rows expired by 2 days (still within the 30-day stale grace window), when the cleanup routine executes, then only rows older than 30 days past `expires_at` are deleted while recent stale rows remain available for fallback; server shutdown cancels the timer cleanly.

## User experience

- Transparent to end users: all existing HTTP response schemas, localized `en`/`pt-BR` payloads, and error envelopes remain unchanged.
- Noticeably faster repeat searches, series views, person profiles, and multi-person collaborations, including immediately after backend restarts.
- Higher perceived reliability during TVmaze slowdowns or transient outages thanks to `stale-if-error`.

## High-level technical constraints

- Must use the existing PostgreSQL 18.7 instance (`pg` pool) and manage all schema changes via reversible TypeScript `node-pg-migrate` migrations in `backend/migrations/`.
- Must preserve zero breaking changes to existing API contracts and all existing `TvmazeClient` consumers (`SearchService`, `SeriesService`, `PersonService`, `CollaborationService`, `RecommendationService`, `WatchlistService`, `UserListService`, `ListMembershipService`, `EpisodeTrackingService`, `SeriesAvailabilityService`, `SeriesShareService`).
- All TTLs, rate-limiter bounds, and cleanup intervals must have safe defaults and be configurable through `.env` (documented in `backend/.env.example`).
- Must not block the Node.js event loop and must comply with graceful `SIGTERM`/`SIGINT` shutdown rules.

## Out of scope

- User-personalized final response caching (`user_search_response_cache`, `user_series_profile_cache`, `user_person_profile_cache`) and user-mutation invalidation hooks (covered in **PRD 2 — `prd-user-response-cache-invalidation`**).
- HTTP `X-Cache` response headers on user-facing routes (introduced cleanly in **PRD 2** once both Layer 1 and Layer 2 states exist).
- Multi-replica distributed rate limiting via Redis or PostgreSQL advisory locks (single-process Node.js rate limiter + Postgres atomic upserts are sufficient for the current deployment topology).
- Frontend UI changes (none required for Layer 1 catalog caching).
