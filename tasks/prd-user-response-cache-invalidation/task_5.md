# Task 5.0: Expose `X-Cache` HTTP header (`HIT-USER` / `HIT-CATALOG` / `MISS` / `STALE`), CORS header, and Layer 2 background cleanup

## Overview

Expose the `X-Cache` observability header on Search, Series Profile, and Person Profile HTTP responses, configure CORS to expose `X-Cache` across origins, and extend `CacheCleanupScheduler` to purge expired Layer 2 rows periodically.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Keep routes thin (no business logic), respect `<= 100` lines/file and `<= 30` lines/function, and preserve graceful shutdown timer cancellation.
</rules>

<requirements>
- FR12: Set `X-Cache` (`HIT-USER` | `HIT-CATALOG` | `MISS` | `STALE`) on `GET /api/search`, `GET /api/series/:id`, and `GET /api/people/:id`, and expose `X-Cache` in CORS.
- FR13: Extend `CacheCleanupScheduler` to purge expired Layer 2 rows alongside Layer 1 stale retention cleanup.
</requirements>

## Subtasks

- [x] 5.1 Update `backend/src/routes/searchRoutes.ts`, `backend/src/routes/seriesRoutes.ts`, and `backend/src/routes/personRoutes.ts` to emit `X-Cache` on every `200 OK` response.
- [x] 5.2 Update CORS configuration in `backend/src/app.ts` with `exposedHeaders: ['X-Cache']`.
- [x] 5.3 Update `backend/src/data/cacheCleanupScheduler.ts` and `backend/src/index.ts` so periodic sweeps purge expired rows from both `TvmazeCacheRepository` and `UserResponseCacheRepository` with structured logging.
- [x] 5.4 Update unit tests for routes and `CacheCleanupScheduler`.

## Implementation details

Follow "API endpoints" and "Monitoring and observability" in `tasks/prd-user-response-cache-invalidation/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-03
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-02 / UT-03 / UT-04 - Verify `X-Cache` header propagation and Layer 2 purge execution in `CacheCleanupScheduler`

### Integration tests (if applicable)

- N/A (full HTTP integration verified in Task 6.0).

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/routes/searchRoutes.ts`
- `backend/src/routes/seriesRoutes.ts`
- `backend/src/routes/personRoutes.ts`
- `backend/src/app.ts`
- `backend/src/data/cacheCleanupScheduler.ts`
- `backend/src/index.ts`
