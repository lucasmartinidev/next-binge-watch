# Task 4.0: Implement `TvmazeCacheRepository` and `CacheCleanupScheduler` for PostgreSQL JSONB persistence and purging

## Overview

Create the PostgreSQL JSONB repository for reading, atomically upserting, and purging expired rows across all 9 TVmaze cache tables, along with a lightweight `unref()` background cleanup scheduler.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Use strictly parameterized queries and a static whitelisted table map (no string interpolation of external input), `setInterval(...).unref()` for non-blocking background timers, centralized `logger`, `<= 100` lines/file, and `<= 30` lines/function.
</rules>

<requirements>
- FR3, FR8: Typed `get` (returning `isExpired` flag for `stale-if-error`) and atomic `INSERT ... ON CONFLICT DO UPDATE` upserts across all 9 tables.
- FR13, FR14: Periodic cleanup deleting rows older than `staleRetentionMs` (default 30 days) past `expires_at` with structured logs and clean cancellation.
</requirements>

## Subtasks

- [x] 4.1 Create `backend/src/data/tvmazeCacheTableMap.ts` mapping each `TvmazeCacheEndpoint` to its exact table name, primary key column, and whether it stores `normalized_query`.
- [x] 4.2 Create `backend/src/data/tvmazeCacheRepository.ts` implementing `get`, `upsert`, and `purgeExpired`.
- [x] 4.3 Create `backend/src/data/cacheCleanupScheduler.ts` implementing `start()`, `runOnce()`, and `stop()` with `unref()` timer and safe error logging.
- [x] 4.4 Write integration tests (`backend/src/data/tvmazeCacheRepository.test.ts`) and unit tests (`backend/src/data/cacheCleanupScheduler.test.ts`).

## Implementation details

Follow `TvmazeCacheRepository` and `CacheCleanupScheduler` in `tasks/prd-tvmaze-postgres-cache-resilience/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-06 - `CacheCleanupScheduler` runs periodic sweeps with `unref()` and stops cleanly

### Integration tests (if applicable)

- [x] IT-01 - `TvmazeCacheRepository` CRUD, atomic upserts, expiration detection, and 30-day stale retention purge

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/data/tvmazeCacheTableMap.ts`
- `backend/src/data/tvmazeCacheRepository.ts`
- `backend/src/data/tvmazeCacheRepository.test.ts`
- `backend/src/data/cacheCleanupScheduler.ts`
- `backend/src/data/cacheCleanupScheduler.test.ts`
