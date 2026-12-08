# Task 3.0: Implement backend repository, `WatchStreamingService`, atomic list commit, batch hydration, and CRUD routes

## Overview

Implement PostgreSQL persistence (`watchStreamingRowMapper.ts`, `watchStreamingRepository.ts` with single-query `EXISTS` active-subscription `isSubscribed` join and deterministic ordering), `WatchStreamingService`, atomic transactional creation inside `PUT /api/series/:seriesId/lists` (`listSeriesCommit.ts` / `listMembershipService.ts` / `listRoutes.ts`), zero-N+1 batch hydration across `WatchlistService` (via extracted `watchlistHydrator.ts`), `listDetailLoader.ts`, and `SeriesService`, dedicated `/api/series/:seriesId/watch-streamings*` CRUD routes, service unit tests, and PostgreSQL integration tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Enforce strict `routes -> services -> data` layering without circular dependencies.
- Keep every `.ts` file `<= 100` lines (extract `watchlistHydrator.ts` so `watchlistService.ts` and `listMembershipService.ts` stay strictly `<= 100` lines), every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Use `TO_CHAR(..., 'YYYY-MM-DD')` for calendar date reads and centralized `logger.info` for audit logging.
- Run `npm test` (`>= 80%` coverage) and `npm run build` from `backend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR3–FR9: Keep streaming optional on list saves; support atomic list + watch streaming creation inside `PUT /api/series/:seriesId/lists` (rolling back completely on validation failure); support multiple entries per series with deterministic `watching -> want_to_watch -> watched` ordering, editing (preserving admin-deactivated services unless switching to a deactivated service), deletion, and live `isSubscribed` flags from Delivery 2 active subscriptions.
- FR12–FR14: Hydrate `watchStreamings` in batch across Watchlist, List Detail, and Series Profile without N+1 queries, strictly isolated to the authenticated user (`401` when unauthenticated; `watchStreamings: []` on anonymous `GET /api/series/:id`).
</requirements>

## Subtasks

- [ ] 3.1 Create `backend/src/data/watchStreamingRowMapper.ts` and `backend/src/data/watchStreamingRepository.ts` implementing `WatchStreamingStore` (`listBySeriesForUser`, `listBySeriesIdsForUser` with `ANY($2::int[])`, `findByIdForUser`, transaction-aware `create(input, dbClient?)`, `update`, `deleteForUser`) with `TO_CHAR` date selects, `EXISTS` active-subscription `is_subscribed` join, and `watching -> want_to_watch -> watched` ordering.
- [ ] 3.2 Create `backend/src/services/watchStreamingService.ts` and `backend/src/services/watchStreamingService.test.ts` covering `UT-04`, `UT-05`, and `UT-06` with in-memory fakes and an injected clock.
- [ ] 3.3 Extend `backend/src/services/listSeriesCommit.ts`, `backend/src/services/listMembershipService.ts`, and `backend/src/routes/listRoutes.ts` to accept optional `watchStreaming` in `PUT /api/series/:seriesId/lists` (validating up front, rejecting if `targetStatus === null`, inserting inside the same `runTransaction` block, and returning `watchStreamings` in `UpdateSeriesListsResponse`).
- [ ] 3.4 Extract `backend/src/services/watchlistHydrator.ts` and update `watchlistService.ts`, `watchlistMapper.ts`, `listDetailLoader.ts`, `seriesService.ts`, and `seriesProfileMapper.ts` to hydrate `watchStreamings` in batch while keeping every modified file `<= 100` lines.
- [ ] 3.5 Create `backend/src/routes/watchStreamingRoutes.ts` (`GET`, `POST`, `PATCH /:entryId`, `DELETE /:entryId` under `/series/:seriesId/watch-streamings` protected by `requireAuth`) and wire everything in `backend/src/registerApiRouters.ts`.
- [ ] 3.6 Create `backend/src/routes/watchStreamingRoutes.test.ts` covering `IT-01` through `IT-07` against isolated `TEST_DATABASE_URL`, then run `npm test` and `npm run build` from `backend/`.

## Implementation details

See `techspec.md` sections **Implementation design > Primary interfaces**, **Implementation design > API endpoints**, **Integration points**, **Technical considerations > Key decisions**, and **Development sequencing > Build order (step 3)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

- [ ] UT-04 - `WatchStreamingService.create`: verifies tracked series & active service, generates UUID
- [ ] UT-05 - `WatchStreamingService.update`: validates merged status/date tuple and allows editing admin-deactivated entry
- [ ] UT-06 - `WatchStreamingService.delete` & `getSeriesWatchStreamingsMap`: removes owned entry & hydrates batch map

### Integration tests

- [ ] IT-01 - `PUT /api/series/:id/lists`: saves without streaming, saves atomically with `want_to_watch` streaming, and rolls back on invalid streaming
- [ ] IT-02 - `POST` / `PATCH` `/api/series/:id/watch-streamings`: enforces `watching` and `watched` date rules (`en` & `pt-BR`)
- [ ] IT-03 - Multiple entries per series return in `watching -> want_to_watch -> watched` order and hydrate `GET /api/series/:id`
- [ ] IT-04 - Batch hydration in `GET /api/watchlist` & `GET /api/lists/:listId`, custom-list preservation, and watchlist `ON DELETE CASCADE`
- [ ] IT-05 - `isSubscribed` reflects Delivery 2 active vs. inactive/unsubscribed platforms accurately
- [ ] IT-06 - Resilience after `ADMIN` deactivates service + Delivery 1 `DELETE` blocked (`409 streamingServices.inUse`)
- [ ] IT-07 - Multi-user isolation & unauthenticated access boundaries

### E2E tests

Not applicable to Task 3.0 (covered in Task 7.0).

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `backend/src/data/watchStreamingRowMapper.ts` (new)
- `backend/src/data/watchStreamingRepository.ts` (new)
- `backend/src/services/watchStreamingService.ts` (new)
- `backend/src/services/watchStreamingService.test.ts` (new)
- `backend/src/services/watchlistHydrator.ts` (new)
- `backend/src/services/listSeriesCommit.ts` (modified)
- `backend/src/services/listMembershipService.ts` (modified)
- `backend/src/services/watchlistService.ts` (modified)
- `backend/src/services/watchlistMapper.ts` (modified)
- `backend/src/services/listDetailLoader.ts` (modified)
- `backend/src/services/seriesService.ts` (modified)
- `backend/src/services/seriesProfileMapper.ts` (modified)
- `backend/src/routes/watchStreamingRoutes.ts` (new)
- `backend/src/routes/watchStreamingRoutes.test.ts` (new)
- `backend/src/routes/listRoutes.ts` (modified)
- `backend/src/registerApiRouters.ts` (modified)
