# Task 5.0: Wire Postgres cache, normalized single-flight deduplication, rate limiter, stale-if-error, and graceful shutdown

## Overview

Integrate `TvmazeCacheRepository`, `TvmazeRateLimiter`, search normalization, credit pre-sorting, single-flight deduplication, and `stale-if-error` into `TvmazeHttp` and `TvmazeClient`; remove legacy `TtlCache`; and wire `CacheCleanupScheduler` into server startup and graceful shutdown.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Enforce graceful `SIGTERM`/`SIGINT` timer disposal, zero circular dependencies, `<= 100` lines/file, `<= 30` lines/function, and update all existing unit tests affected by replacing `TtlCache`.
</rules>

<requirements>
- FR1–FR14: Full Layer 1 pipeline active across all `TvmazeClient` consumers (`SearchService`, `SeriesService`, `PersonService`, `CollaborationService`, `RecommendationService`, etc.) with legacy `TtlCache` removed.
</requirements>

## Subtasks

- [ ] 5.1 Refactor `backend/src/data/tvmazeHttp.ts` to coordinate normalized single-flight `inFlight` deduplication, `TvmazeCacheRepository` lookup/upsert, `TvmazeRateLimiter` gating + `429` global cooldown, `stale-if-error` fallback, optional transform hook, and structured cache logging (keep file `<= 100` lines by extracting small helper module if needed).
- [ ] 5.2 Refactor `backend/src/data/tvmazeClient.ts` to pass endpoint identifiers, normalized/hashed search keys, configured TTLs (3d search / 7d entity), and `sortTvmazeCastCredits` / `sortTvmazeCrewCredits` transforms.
- [ ] 5.3 Update `backend/src/registerApiRouters.ts`, `backend/src/app.ts`, and `backend/src/index.ts` to instantiate `TvmazeCacheRepository`, `TvmazeRateLimiter`, and `CacheCleanupScheduler` (stopping scheduler on `SIGTERM`/`SIGINT`), and remove `backend/src/data/ttlCache.ts`.
- [ ] 5.4 Update `backend/src/data/tvmazeClient.test.ts` (and any existing tests referencing `TtlCache`) and verify `UT-05`.

## Implementation details

Follow the end-to-end Layer 1 data flow diagram and component wiring in `tasks/prd-tvmaze-postgres-cache-resilience/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [ ] UT-05 - `TvmazeHttp` coalesces concurrent normalized keys, skips caching 404/5xx, and serves stale-if-error

### Integration tests (if applicable)

- N/A (route-level integration tests covered in Task 6.0).

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/data/tvmazeHttp.ts`
- `backend/src/data/tvmazeClient.ts`
- `backend/src/data/tvmazeClient.test.ts`
- `backend/src/data/ttlCache.ts` (removed)
- `backend/src/registerApiRouters.ts`
- `backend/src/app.ts`
- `backend/src/index.ts`
