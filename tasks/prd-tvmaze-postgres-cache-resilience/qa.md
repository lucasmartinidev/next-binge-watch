# QA report - TVmaze PostgreSQL JSONB Cache, Deduplication & Rate Limiter

Browser-tool evidence saved in `tasks/prd-tvmaze-postgres-cache-resilience/evidences/`.

## Summary

- Date: 2026-12-18
- Status: APPROVED
- Total acceptance criteria: 6
- Acceptance criteria met: 6
- Bugs found: 1 (1 fixed and revalidated)
- Isolated QA environment used (subsequently shut down cleanly):
  - Backend: `http://localhost:3021` (`PORT=3021`, `DATABASE_URL=next_binge_watch_test`)
  - Frontend: `http://localhost:5121` (`VITE_API_URL=http://localhost:3021`)
  - PostgreSQL 18.7: `next-binge-watch-postgres` (`localhost:5432`)

## Verified acceptance criteria

| ID | Acceptance criterion | Test cases | Status | Evidence |
| --- | --- | --- | --- | --- |
| AC-01 | Normalized Search Key & Persistence (`FR1`, `FR2`, `FR3`, `FR6`) | `UT-01`, `IT-01`, `IT-02`, `E2E-01` | PASS | [02-search-populated-desktop.png](evidences/02-search-populated-desktop.png), [03-search-normalized-cache-hit.png](evidences/03-search-normalized-cache-hit.png) (`Breaking Bad` -> `X-Cache: MISS`, `  bréaking-bád! ` -> `X-Cache: HIT-CATALOG`, 1 row in `tvmaze_search_shows_cache` with `normalized_query = 'breaking bad'`) |
| AC-02 | Dedicated Entity Tables & Pre-Sorted Person Credits (`FR3`, `FR4`, `FR5`) | `UT-02`, `UT-05`, `IT-01`, `IT-02`, `E2E-01` | PASS | [04-series-profile-desktop.png](evidences/04-series-profile-desktop.png), [05-person-profile-sorted-desktop.png](evidences/05-person-profile-sorted-desktop.png), [06-series-not-found-error.png](evidences/06-series-not-found-error.png) (Series `/series/169` & Person `/people/14245` reload with `X-Cache: HIT-CATALOG`; Bryan Cranston credits sorted descending `2026, 2020, 2015, 2013, 2013, ...`; `404` on `/series/999999999` never persisted in `tvmaze_shows_cache`) |
| AC-03 | Single-Flight Request Deduplication (`FR7`, `FR8`) | `UT-05`, `IT-02` | PASS | Live backend QA logs confirmed `TVmaze request deduplicated` under concurrent React StrictMode mounts (`shows_page:0`, `show:169`, `person:14245`, `person_cast_credits:14245`, `person_crew_credits:14245`); `UT-05` + `IT-02` verified 1 upstream call per concurrent burst and outcome propagation after `BUG-01` fix |
| AC-04 | Proactive Rate Limiter & Global `429` Cooldown (`FR9`, `FR10`, `FR11`) | `UT-03`, `UT-04`, `UT-05`, `IT-03` | PASS | Verified via `tvmazeCacheConfig.test.ts`, `tvmazeRateLimiter.test.ts` (FIFO queueing, overflow/timeout `UPSTREAM_RATE_LIMITED`, global cooldown), and `tvmazeClient.test.ts` (`429` `Retry-After` retry + cooldown) |
| AC-05 | `Stale-if-Error` Fallback (`FR12`) | `UT-05`, `IT-03` | PASS | Verified via `tvmazeClient.test.ts` (`503`/timeout/`429` fallback) and `tvmazeCacheRoutes.test.ts` (expired `tvmaze_shows_cache` row served `200` on upstream `503` with `TVmaze stale cache fallback served` warning log) |
| AC-06 | Periodic Cleanup & Graceful Shutdown (`FR13`, `FR14`) | `UT-03`, `UT-06`, `IT-01` | PASS | Verified via `tvmazeCacheRepository.test.ts` (purges only rows > 30 days past `expires_at`, retains recent stale rows), `cacheCleanupScheduler.test.ts` (`unref()` interval, error containment, clean `stop()`), and clean QA backend shutdown on `SIGTERM` |

## Executed E2E tests

| ID | Flow | Result | Notes |
| --- | --- | --- | --- |
| E2E-01 (Browser Tool) | Cold search `Breaking Bad` -> variant search `  bréaking-bád! ` -> Series Profile `/series/169` + reload -> Person Profile `/people/14245` (Bryan Cranston) + reload -> Not Found `/series/999999999` (`EN`/`PT-BR`) | PASS | Confirmed `X-Cache: MISS` -> `HIT-CATALOG` on normalized search, `HIT-CATALOG` on Series & Person reloads, strictly descending premiere years (`2026`..`1985` cast, `2026`..`2008` crew), localized `role="alert"` 404 state (`Series not found.` / `Série não encontrada.`), and verified persisted rows directly in PostgreSQL (`next_binge_watch_test`). |
| E2E-01 (Playwright) | `cd e2e && npx playwright test tvmaze-postgres-cache.spec.ts` | PASS | 1/1 passed (`5.0s`), zero unexpected console errors. |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| --- | --- | --- | --- | --- |
| Unit | `UT-01` | PASS | `cd backend && npm test` (`src/data/searchQueryNormalizer.test.ts`) | 3/3 passing — NFD accent removal, punctuation collapsing, SHA-256 hashing, empty-normalization fallback |
| Unit | `UT-02` | PASS | `cd backend && npm test` (`src/data/tvmazeCreditSorter.test.ts`) | 2/2 passing — newest-premiere-first sorting preserving `_embedded` immutably |
| Unit | `UT-03` | PASS | `cd backend && npm test` (`src/config/tvmazeCacheConfig.test.ts`) | 2/2 passing — 3d/7d/30d/6h/18/10000ms defaults & invalid env rejection |
| Unit | `UT-04` | PASS | `cd backend && npm test` (`src/data/tvmazeRateLimiter.test.ts`) | 3/3 passing — window cap, FIFO drain, overflow/timeout rejection, global cooldown |
| Unit | `UT-05` | PASS | `cd backend && npm test` (`src/data/tvmazeClient.test.ts`) | 4/4 passing — 5-way single-flight coalescing + follower outcome propagation (`BUG-01` regression), `429` retry/cooldown, stale-if-error, uncached 404/5xx, pre-sorted cast credits |
| Unit | `UT-06` | PASS | `cd backend && npm test` (`src/data/cacheCleanupScheduler.test.ts`) | 2/2 passing — periodic sweeps, DB error containment, clean `stop()` |
| Integration | `IT-01` | PASS | `cd backend && npm test` (`src/data/migrationTvmazeCache.test.ts`, `src/data/tvmazeCacheRepository.test.ts`) | 4/4 passing — all 9 tables/indexes/types in PostgreSQL, idempotent upserts, expiration detection, 30-day stale retention purge |
| Integration | `IT-02`, `IT-03` | PASS | `cd backend && npm test` (`src/routes/tvmazeCacheRoutes.test.ts`) | 2/2 passing — cross-restart persistence, burst deduplication, pre-sorted person credits, `503` stale-if-error via Express routes |
| Regression & Build | Full Backend | PASS | `cd backend && npm test && npm run build` | 95/95 test files, 259/259 tests passing; `tsc` build succeeded with 0 errors |
| E2E | `E2E-01` | PASS | `cd e2e && npx playwright test tvmaze-postgres-cache.spec.ts` | 1/1 passing (`5.0s`) |

- Coverage: **Statements `94.56%`**, **Branches `81.21%`**, **Functions `97.56%`**, **Lines `97.06%`** (target `>= 80%` exceeded across all four metrics).

## Accessibility

Checked across Home (`/`), Series Profile (`/series/169`), Person Profile (`/people/14245`), and Not Found error screen (`/series/999999999`) on desktop (`1440x900`) and mobile (`390x844`):

- [x] Keyboard navigation (`Tab`, `Enter`, `Esc`): Logical focus progression (`NEXT BINGE WATCH` -> `EN` -> `PT-BR` -> `Sign In` -> Search input -> Search button -> filter tabs -> result cards); `Enter` submits search and activates result links cleanly.
- [x] Interactive elements have descriptive labels: Buttons, links, combobox (`Watch status`), episode checkboxes (`S01E01 Pilot`, etc.), searchbox (`Search series title or person name...`), and mobile menu button (`Open menu`) all expose accessible names.
- [x] Images have appropriate alternative text (`alt`): All series posters and person portraits expose meaningful `alt` text.
- [x] Adequate color contrast: High-contrast dark theme typography (`Space Grotesk`, `Inter`, `JetBrains Mono`) legible across all desktop and mobile captures.
- [x] Forms have labels associated with fields: Search input is inside a `<search>` landmark with accessible label. *(Non-blocking pre-existing DevTools note: home search `<input>` lacks `id`/`name` attribute for browser autofill; pre-existing series season `<summary>` contains `"Mark season watched"` `<button>`.)*
- [x] Error messages are clear and accessible: `role="alert"` (`aria-live="assertive"`, `aria-atomic="true"`) renders localized `Series not found.` / `Série não encontrada.` with retry button; API health badge uses `role="status"` (`aria-live="polite"`).
- [x] Fonts have an appropriate size: Clear hierarchy and readability across desktop (`1440x900`) and mobile (`390x844`) viewports with zero horizontal overflow.

### Visual and responsive evidence

- [01-home-empty-desktop.png](evidences/01-home-empty-desktop.png) — Home initial state (`1440x900`, `API Online`)
- [02-search-populated-desktop.png](evidences/02-search-populated-desktop.png) — Cold search `Breaking Bad` (`X-Cache: MISS`)
- [03-search-normalized-cache-hit.png](evidences/03-search-normalized-cache-hit.png) — Variant search `  bréaking-bád! ` (`X-Cache: HIT-CATALOG`)
- [04-series-profile-desktop.png](evidences/04-series-profile-desktop.png) — Series Profile `/series/169` (`X-Cache: HIT-CATALOG` on reload)
- [05-person-profile-sorted-desktop.png](evidences/05-person-profile-sorted-desktop.png) — Person Profile `/people/14245` pre-sorted credits (`X-Cache: HIT-CATALOG` on reload)
- [06-series-not-found-error.png](evidences/06-series-not-found-error.png) — Error / Not Found state `/series/999999999` (`role="alert"`, uncached `404`)
- [07-mobile-series-profile.png](evidences/07-mobile-series-profile.png) — Mobile responsiveness (`390x844`) Series Profile
- [08-mobile-home-full.png](evidences/08-mobile-home-full.png) — Mobile responsiveness (`390x844`) Home full page

*(Non-blocking pre-existing observation: visiting `/series/169` while unauthenticated triggers 4 background social endpoints returning `401 Unauthorized` for the Share modal hooks, unrelated to Layer 1 TVmaze caching.)*

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BUG-01 | Coalesced single-flight follower requests joining `TvmazeHttp.inFlight` returned the shared promise directly without invoking `recordTvmazeOutcome` or `onCacheOutcome` in their own `AsyncLocalStorage` request context. Under concurrent cold-cache requests (observed live via React StrictMode on `/series/169` and `/people/14245`), the follower request saw an empty outcomes list and misreported `X-Cache: HIT-CATALOG` on a cold `MISS` (or `STALE`). | High | Fixed | Updated `backend/src/data/tvmazeHttp.ts` so `inFlight` resolves `{ payload, outcome }` and `getJson` invokes `recordTvmazeOutcome(resolved.outcome)` and `onCacheOutcome?.(resolved.outcome)` for every caller (leader and coalesced followers) before returning `payload`. | Updated `UT-05` in `backend/src/data/tvmazeClient.test.ts` to run 5 concurrent normalized requests through `runWithTvmazeTracker` and assert all 5 callers receive `outcome: 'miss'` and `cacheStatus: 'MISS'`. | Live QA backend logs (`TVmaze request deduplicated` for `show:169` & `person:14245`) + revalidated `npm test` (`259/259`) & Playwright (`1/1`). |

## Conclusion

All 6 acceptance criteria (`AC-01` through `AC-06`), all TechSpec unit/integration/E2E test cases (`UT-01`–`UT-06`, `IT-01`–`IT-03`, `E2E-01`), accessibility checks, and desktop/mobile responsive checks passed after fixing and revalidating `BUG-01`. Backend test coverage (`94.56%` statements / `81.21%` branches / `97.56%` functions / `97.06%` lines) exceeds the `>= 80%` threshold, `tsc` build passes cleanly, and all isolated QA processes (`:3021`, `:5121`) have been shut down. QA status: **APPROVED**.
