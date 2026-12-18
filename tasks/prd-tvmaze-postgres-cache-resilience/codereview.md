# Code review report - TVmaze PostgreSQL JSONB Cache, Deduplication & Rate Limiter

## Summary

- Date: 2026-12-18
- Branch: `refact/postgres-cache-resilience`
- Status: APPROVED

## Rule compliance

| Rule | Status | Notes |
| --- | --- | --- |
| `AGENTS.md` | OK | Backend/frontend separation preserved; reversible migration in `backend/migrations/`; `npm test` and `npm run build` pass cleanly; no frontend files altered. |
| `.agents/rules/code-standards.md` | OK | All 19 PRD 1 production `.ts` files are `<= 100` lines (`18`–`98` lines) after refactoring `tvmazeHttp.ts`, `tvmazeClient.ts`, and `registerApiRouters.ts`; all functions `<= 30` lines and `<= 3` parameters; zero comments, zero blank lines inside functions, zero magic numbers. |
| `.agents/rules/javascript-typescript.md` | OK | Strict TypeScript build (`tsc`) passes with zero errors; zero `any`; `const` preferred; immutable copies before `.sort()`; non-null assertions removed from `tvmazeRateLimiter.ts`. |
| `.agents/rules/node.md` | OK | Non-blocking `async/await` throughout; `.env` validated on startup (`tvmazeCacheConfig.ts` + `env.ts`) and documented in `backend/.env.example`; centralized `logger` used (zero `console.*`); `CacheCleanupScheduler` and `TvmazeRateLimiter` timers call `.unref()` and are disposed cleanly on `SIGTERM`/`SIGINT` in `backend/src/index.ts`. |
| `.agents/rules/folder-structure.md` | OK | Proper module placement (`migrations/`, `src/config/`, `src/data/`, `src/services/`, `src/routes/`, `e2e/`); strict dependency direction (`config -> routes -> services -> data -> types`) preserved via neutral `src/data/premiereSort.ts`. |
| `.agents/rules/tests.md` | OK | Backend coverage exceeds the `>= 80%` threshold across all metrics (`94.52%` statements, `81.53%` branches, `97.56%` functions, `97.06%` lines); FIRST-compliant unit, PostgreSQL integration, and Playwright E2E tests all pass. |
| `.agents/skills/react/SKILL.md` | NOT APPLICABLE | No frontend files were modified by `prd-tvmaze-postgres-cache-resilience`. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| --- | --- | --- |
| 9 dedicated PostgreSQL JSONB tables with typed PKs and `expires_at` indexes | YES | `backend/migrations/1765400000000_tvmaze-postgres-cache.ts` creates all 9 tables (`2` search `CHAR(64)` + `7` entity/page `INTEGER`) with reversible `down()` rollback verified in `IT-01`. |
| Unicode-NFD accent-stripped, lowercase, single-space alphanumeric normalization + SHA-256 | YES | Implemented in `backend/src/data/searchQueryNormalizer.ts` with empty-normalization fallback and covered by `UT-01`. |
| Pre-sorted person cast/crew credits preserving full `_embedded` structure | YES | `backend/src/data/tvmazeCreditSorter.ts` sorts newest-premiere-first at Layer 1 write time via shared `premiereSort.ts`; `PersonService` preserves defensive sorting without breaking existing unit tests. |
| Normalized single-flight request deduplication & atomic upserts | YES | `TvmazeHttp` coalesces concurrent normalized keys via `inFlight` Map, propagates cache outcomes (`hit`/`miss`/`stale`) to all coalesced followers (fixed in QA `0b96d9a` and preserved in refactor), and persists via `INSERT ... ON CONFLICT DO UPDATE`. |
| Proactive sliding-window `TvmazeRateLimiter` with bounded FIFO queue & global `429` cooldown | YES | `backend/src/data/tvmazeRateLimiter.ts` enforces default `18 / 10s`, FIFO queue (max `50`, wait `8000ms`), `applyCooldown`, `.unref()` timers, and graceful `dispose()` on shutdown. |
| `stale-if-error` resilience & uncached `404`/`5xx` responses | YES | Expired entries are returned on `UPSTREAM_UNAVAILABLE`, `UPSTREAM_TIMEOUT`, or `UPSTREAM_RATE_LIMITED` without mutating `expires_at`; `404`/`5xx` are never persisted. |
| Periodic `unref()` cleanup scheduler (30-day stale retention) & graceful shutdown | YES | `CacheCleanupScheduler` runs every `6h` (configurable), deletes only rows older than `staleRetentionMs` past `expires_at`, and stops cleanly alongside `rateLimiter.dispose()` on `SIGTERM`/`SIGINT`. |
| Structured JSON observability logs (`hit`, `populated`, `stale`, `deduplicated`, `cooldown`, `cleanup`) | YES | Structured `logger.info`/`logger.warn` events added for `TVmaze cache hit` and `TVmaze cache populated` (with `endpoint`, `cacheKey`, `cacheStatus`, `durationMs`) and `reason` on `stale` fallbacks. |
| Legacy in-memory `TtlCache` removed | YES | `backend/src/data/ttlCache.ts` deleted; PostgreSQL is the sole Layer 1 store. |

## Verified tasks

| Task | Status | Notes |
| --- | --- | --- |
| Task 1.0 — PostgreSQL JSONB migration & `resetTestDatabase` | COMPLETE | All 9 tables/indexes verified in real Postgres and reversible `up`/`down` verified in `migrationTvmazeCache.test.ts` (`IT-01`). |
| Task 2.0 — Query normalizer, credit pre-sorter & `.env` config | COMPLETE | `searchQueryNormalizer.ts`, `premiereSort.ts`, `tvmazeCreditSorter.ts`, `tvmazeCacheConfig.ts`, `env.ts`, `.env.example`, and `UT-01`/`UT-02`/`UT-03` verified. |
| Task 3.0 — Proactive outbound `TvmazeRateLimiter` | COMPLETE | FIFO queueing, overflow/timeout `UPSTREAM_RATE_LIMITED`, global `429` cooldown, `.unref()` timers, and `UT-04` verified. |
| Task 4.0 — `TvmazeCacheRepository` & `CacheCleanupScheduler` | COMPLETE | Whitelisted `tvmazeCacheTableMap.ts`, parameterized CRUD/upserts/30-day purge (`IT-01`), and scheduler `UT-06` verified. |
| Task 5.0 — Wire `TvmazeHttp`, `TvmazeClient`, routers & shutdown | COMPLETE | Refactored to `<= 100` lines/file (`tvmazeHttp.ts`, `tvmazeClient.ts`, `registerApiRouters.ts`, `mountCatalogRouters.ts`), `TtlCache` removed, shutdown disposes cleanup + rate limiter, `UT-05` verified. |
| Task 6.0 — Route integration & Playwright E2E tests | COMPLETE | `tvmazeCacheRoutes.test.ts` (`IT-02`, `IT-03` including `503`/`429` stale-if-error & rate-limit queueing) and `e2e/tvmaze-postgres-cache.spec.ts` (`E2E-01` search variants + Series/Person reloads) passing. |

## Tests

- Total tests: 261 backend tests (95 test files) + 1 Playwright E2E spec (`tvmaze-postgres-cache.spec.ts`)
- Passing: 261 backend tests + 1 Playwright E2E spec (`100%`)
- Failing: 0
- Coverage: Statements `94.52%`, Branches `81.53%`, Functions `97.56%`, Lines `97.06%` (target `>= 80%` met across all four metrics; `tvmazeHttp.ts` and `registerApiRouters.ts` at `100%` across all metrics).

## Issues found

| Severity | File | Line | Description | Suggestion |
| --- | --- | --- | --- | --- |
| Medium | `backend/src/data/tvmazeHttp.ts`, `backend/src/data/tvmazeClient.ts`, `backend/src/registerApiRouters.ts` | 1-139 | Files exceeded the `<= 100` lines/file rule (`136`, `139`, and `116` lines) and `registerApiRouters` exceeded `<= 30` lines/function (`46` lines), plus magic numbers (`10`, `1000`, `0`/`1`). | **Resolved:** Extracted HTTP types/helpers into `tvmazeHttpUtils.ts` (`80` lines), deduplicated array/search helpers in `tvmazeClient.ts` (`98` lines), and extracted `mountCatalogRouters.ts` (`65` lines) + `createTvmazeClient` (`tvmazeHttp.ts` `90` lines, `registerApiRouters.ts` `95` lines; all functions `<= 30` lines; named constants added). |
| Medium | `backend/src/data/tvmazeHttp.ts` | 58-79 | Missing structured `TVmaze cache hit` / `TVmaze cache populated` info logs (`durationMs`, `cacheStatus`) and `reason` field on `stale` fallback specified in TechSpec Monitoring & Observability. | **Resolved:** Added structured `logger.info` for hits/populates with `durationMs` and `cacheStatus`, plus `reason` on `stale` warnings. |
| Medium | `backend/src/data/tvmazeRateLimiter.ts`, `backend/src/index.ts`, `backend/src/app.ts` | 50-95 | Queue wait `setTimeout` did not call `.unref()`, `TvmazeRateLimiter.dispose()` was not wired into `SIGTERM`/`SIGINT` graceful shutdown, and two non-null assertions (`queue.shift()!`) were present. | **Resolved:** Added `.unref()` on waiter timeout, removed `!` assertions, added optional `rateLimiter` to `AppDependencies`, and wired `rateLimiter.dispose()` into `index.ts` shutdown. |
| Low | `backend/src/data/migrationTvmazeCache.test.ts`, `backend/src/routes/tvmazeCacheRoutes.test.ts`, `e2e/tvmaze-postgres-cache.spec.ts` | — | `IT-01` lacked explicit migration `down()` rollback verification, `IT-03` only tested `503` stale fallback without `429`/rate-limit queueing via Express routes, and `E2E-01` omitted Series/Person reload `X-Cache` assertions. | **Resolved:** Added reversible `up`/`down` verification in `IT-01`, `429` stale-if-error + rate-limit queueing test in `IT-03`, and Series + Person profile reload `X-Cache: HIT-CATALOG` checks in `E2E-01`. |
| Low | `tasks/prd-tvmaze-postgres-cache-resilience/task_1.md`..`task_6.md` | — | Individual subtask and task-test checkboxes remained unchecked despite tasks being marked complete in `tasks.md`. | **Resolved:** Verified and checked off all completed subtasks and task tests across `task_1.md`–`task_6.md`. |

## Strengths

- Clean separation between pure Layer 1 primitives (`searchQueryNormalizer`, `premiereSort`, `tvmazeCreditSorter`, `tvmazeRateLimiter`), whitelisted parameterized PostgreSQL persistence (`tvmazeCacheTableMap` + `tvmazeCacheRepository`), and HTTP orchestration (`tvmazeHttp`, `tvmazeClient`).
- Zero breaking changes to any existing TVmaze consumer service or public HTTP contract.
- Deterministic fake-timer unit tests paired with real PostgreSQL integration tests and live Playwright E2E validation (`qa.md` APPROVED).

## Recommendations

- Proceed with `/execute-qa --prd prd-user-response-cache-invalidation` and `/execute-review --prd prd-user-response-cache-invalidation` next to validate and stabilize Layer 2 user response caching and surgical invalidation before merging PR #10.

## Conclusion

All rule compliance, observability, lifecycle, file/function size, and test completeness issues for `prd-tvmaze-postgres-cache-resilience` have been resolved and validated against the full backend test suite (`261/261` passing, `94.52%` statements / `81.53%` branches), TypeScript build, and Playwright E2E spec. Verdict: **APPROVED**.
