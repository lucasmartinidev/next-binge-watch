# QA report - User-Personalized Final API Response Cache & Surgical Invalidation

Browser-tool evidence saved in `tasks/prd-user-response-cache-invalidation/evidences/`.

## Summary

- Date: 2026-12-18
- Status: APPROVED
- Total acceptance criteria: 6
- Acceptance criteria met: 6
- Bugs found: 1 (1 fixed and revalidated)
- Isolated QA environment used (subsequently shut down cleanly):
  - Backend: `http://localhost:3022` (`PORT=3022`, `DATABASE_URL=next_binge_watch_test`)
  - Frontend: `http://localhost:5122` (`VITE_API_URL=http://localhost:3022`)
  - PostgreSQL 18.7: `next-binge-watch-postgres` (`localhost:5432`)

## Verified acceptance criteria

| ID | Acceptance criterion | Test cases | Status | Evidence |
| --- | --- | --- | --- | --- |
| AC-01 | Layer 2 Cache Hit & Cross-Restart Persistence (`FR1`, `FR2`, `FR12`) | `UT-02`, `UT-04`, `IT-01`, `IT-02`, `E2E-01` | PASS | [01-auth-search-hit-user.png](evidences/01-auth-search-hit-user.png), [02-series-hit-user-desktop.png](evidences/02-series-hit-user-desktop.png), [06-person-profile-hit-user.png](evidences/06-person-profile-hit-user.png) (`"  bréaking-bád! "` -> `X-Cache: HIT-USER`; `/series/169` reload -> `HIT-USER`; `/people/14245` reload -> `HIT-USER`; cross-restart `HIT-USER` verified in `IT-02`) |
| AC-02 | Partial Data Protection & Daily Calendar Rollover (`FR2`) | `UT-03`, `UT-04`, `IT-01`, `IT-02` | PASS | Verified `partialData: true` skips Layer 2 writes in `UT-03`/`UT-04`, and midnight `calendar_date` rollover recomputes Series Profile in `IT-01` & `IT-02` (revalidated post `BUG-01` UTC/BRT timezone fix at 21:06 BRT / 00:06 UTC) |
| AC-03 | Strict Multi-User Isolation & Anonymous Bypass (`FR1`, `FR3`) | `UT-02`, `UT-03`, `UT-04`, `IT-02`, `E2E-01` | PASS | Logged-out browser search returned `X-Cache: MISS` (zero anonymous rows in `user_search_response_cache`); `IT-02` verified User A vs User B isolation and anonymous Layer 2 bypass |
| AC-04 | Surgical GIN Invalidation — Watchlist, Episodes, Lists, Watch Streamings (`FR4`, `FR5`, `FR6`, `FR7`) | `UT-01`, `IT-01`, `IT-03`, `E2E-01` | PASS | [03-series-after-watchlist-invalidation.png](evidences/03-series-after-watchlist-invalidation.png), [04-search-gin-invalidated-badge.png](evidences/04-search-gin-invalidated-badge.png) (setting `Watching` invalidated `/series/169` -> `HIT-CATALOG` and `Breaking Bad` search -> `HIT-CATALOG` + `Watching` badge while unrelated `Dark` search stayed `HIT-USER`; episode `S01E01` toggle invalidated `/series/169` -> `HIT-CATALOG`; full 4-domain matrix verified in `IT-03`) |
| AC-05 | Cross-User & Global Invalidation — Subscriptions, Availability, Catalog, Admin Users (`FR8`, `FR9`, `FR10`, `FR11`) | `UT-01`, `IT-04` | PASS | Verified all 4 cross-user/global domains in `UT-01` (`userCacheInvalidator.test.ts`) and `IT-04` (`userResponseCacheInvalidation.test.ts`), including `ON DELETE CASCADE` + contributed availability series invalidation (`"Former user"`) and admin role change invalidation |
| AC-06 | Bilingual Locale Keying, `X-Cache` Header & Cleanup (`FR1`, `FR12`, `FR13`) | `UT-02`, `IT-01`, `IT-02`, `E2E-01` | PASS | [05-series-ptbr-hit-user.png](evidences/05-series-ptbr-hit-user.png) (`PT-BR` rendered `Ruptura Total` / `Assistindo` / `1 / 62 episódios` -> reload `HIT-USER`; switching back to `EN` returned `HIT-USER` from independent `en` row; PostgreSQL confirmed 2 separate rows `en` & `pt-BR` with `calendar_date = 2026-12-18`; `purgeExpired()` verified in `IT-01`) |

## Executed E2E tests

| ID | Flow | Result | Notes |
| --- | --- | --- | --- |
| E2E-01 (Browser Tool) | Anonymous search (`MISS`) -> Sign in -> Authenticated search `Breaking Bad` (`HIT-CATALOG`) -> variant `"  bréaking-bád! "` (`HIT-USER`) -> unrelated search `Dark` (`MISS`) -> `/series/169` (`MISS` -> reload `HIT-USER`) -> set `Watching` -> reload (`HIT-CATALOG` -> `HIT-USER`) -> Home `Breaking Bad` (`HIT-CATALOG` + `Watching` badge) & `Dark` (`HIT-USER`) -> toggle `S01E01` -> reload (`HIT-CATALOG`) -> switch `PT-BR` (`MISS` for cold `show_akas` -> reload `HIT-USER`) -> switch `EN` (`HIT-USER`) -> Bryan Cranston `/people/14245` (`MISS` -> reload `HIT-USER` with `Watching` badge) | PASS | Verified every `X-Cache` transition live (`access-control-expose-headers: X-Cache`), confirmed persisted rows directly in PostgreSQL (`user_search_response_cache`: 2 rows, `user_series_profile_cache`: 2 locale rows, `user_person_profile_cache`: 1 row with 14 `series_refs`), zero application console errors. |
| E2E-01 (Playwright) | `cd e2e && npx playwright test user-response-cache.spec.ts` | PASS | 1/1 passed (`4.4s`). |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| --- | --- | --- | --- | --- |
| Unit | `UT-01` | PASS | `cd backend && npm test` (`src/data/userCacheInvalidator.test.ts`) | All 8 mutation domain dispatch paths & structured logging verified |
| Unit | `UT-02`, `UT-03`, `UT-04` | PASS | `cd backend && npm test` (`src/services/userResponseCacheServices.test.ts`, `searchService.test.ts`, `seriesService.test.ts`, `personService.test.ts`) | Read-through/write-through, search query echo preservation, anonymous bypass, `calendar_date` rollover, `referencedSeriesIds`/`referencedPersonIds` extraction, and `partialData` skip guard passing |
| Integration | `IT-01` | PASS | `cd backend && npm test` (`src/data/migrationUserResponseCache.test.ts`, `src/data/userResponseCacheRepository.test.ts`) | 3 JSONB tables, `ON DELETE CASCADE`, GIN `@>` surgical deletions, `calendar_date` filter, and `purgeExpired()` verified against PostgreSQL 18.7 |
| Integration | `IT-02` | PASS | `cd backend && npm test` (`src/routes/userResponseCacheRoutes.test.ts`) | Multi-user & `en`/`pt-BR` locale isolation, `X-Cache` transitions, cross-restart persistence, guest bypass, and `calendar_date` rollover passing after `BUG-01` fix |
| Integration | `IT-03`, `IT-04` | PASS | `cd backend && npm test` (`src/routes/userResponseCacheInvalidation.test.ts`) | All 8 mutation domains + GIN isolation of unrelated caches verified end-to-end against PostgreSQL |
| Regression & Build | Full Backend | PASS | `cd backend && npm test && npm run build` | 95/95 test files, 261/261 tests passing; `tsc` build succeeded with 0 errors |
| E2E | `E2E-01` | PASS | `cd e2e && npx playwright test user-response-cache.spec.ts` | 1/1 passing (`4.4s`) |

- Coverage: **Statements `94.52%`**, **Branches `81.53%`**, **Functions `97.56%`**, **Lines `97.06%`** (target `>= 80%` exceeded across all four metrics; `seriesService.ts` `100%` across all metrics, `searchService.ts` `100%` statements/functions/lines & `94%` branches, `personService.ts` `100%` statements/functions/lines & `89.47%` branches).

## Accessibility

Checked across Home (`/`), Login (`/login`), Series Profile (`/series/169` in `EN` and `PT-BR`), and Person Profile (`/people/14245`) on desktop (`1440x900`) and mobile (`390x844`), including Lighthouse Accessibility audits (**97 / 100** desktop & mobile, Best Practices **100 / 100**):

- [x] Keyboard navigation (`Tab`, `Enter`, `Esc`): Tab traversal reaches header links and `Account menu for super-admin`; `Enter` opens the account menu (`aria-expanded="true"`); `Escape` closes it cleanly.
- [x] Interactive elements have descriptive labels: Login inputs, searchbox, `Watch status` combobox, episode checkboxes (`S01E01 Pilot`, etc.), and mobile menu button expose clear accessible names.
- [x] Images have appropriate alternative text (`alt`): All series posters and cast/crew/person portraits have descriptive `alt` text (Lighthouse `image-alt` passed).
- [x] Adequate color contrast: Lighthouse contrast checks passed; amber/purple badges and light text on dark theme remain crisp across desktop and mobile captures.
- [x] Forms have labels associated with fields: Login form, Home search form, and Series tracking controls have proper associated labels.
- [x] Error messages are clear and accessible: Login error uses `role="alert"` (`aria-live="assertive"`), search result counts use `aria-live="polite"`, and API status uses `role="status"`.
- [x] Fonts have an appropriate size: Lighthouse legibility and visual desktop/mobile captures verified with zero horizontal overflow at `390x844`.

*(Non-blocking pre-existing UI findings unrelated to Layer 2 caching noted for backlog: progressbar `aria-label`, account button avatar initials `aria-hidden="true"`, and `"Mark season watched"` `<button>` nested inside `<summary>`.)*

### Visual and responsive evidence

- [01-auth-search-hit-user.png](evidences/01-auth-search-hit-user.png) — Authenticated normalized search `"  bréaking-bád! "` (`X-Cache: HIT-USER`)
- [02-series-hit-user-desktop.png](evidences/02-series-hit-user-desktop.png) — Authenticated Series Profile `/series/169` warm reload (`X-Cache: HIT-USER`)
- [03-series-after-watchlist-invalidation.png](evidences/03-series-after-watchlist-invalidation.png) — Series Profile after watchlist `Watching` mutation (invalidated `HIT-CATALOG` -> re-warmed `HIT-USER`)
- [04-search-gin-invalidated-badge.png](evidences/04-search-gin-invalidated-badge.png) — Search `Breaking Bad` surgically invalidated via GIN (`HIT-CATALOG`) displaying updated `Watching` badge while `Dark` stayed `HIT-USER`
- [05-series-ptbr-hit-user.png](evidences/05-series-ptbr-hit-user.png) — Bilingual `PT-BR` Series Profile (`Ruptura Total`, `Assistindo`, `1 / 62 episódios`, `X-Cache: HIT-USER` on reload)
- [06-person-profile-hit-user.png](evidences/06-person-profile-hit-user.png) — Person Profile `/people/14245` warm reload (`X-Cache: HIT-USER`) preserving `Watching` badge in Cast & Crew credits
- [07-mobile-auth-series-profile.png](evidences/07-mobile-auth-series-profile.png) — Mobile responsiveness (`390x844`) authenticated Series Profile with zero horizontal overflow

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BUG-01 | `IT-02` (`backend/src/routes/userResponseCacheRoutes.test.ts:97`) simulated calendar rollover using PostgreSQL UTC `CURRENT_DATE - INTERVAL '1 day'`. Between `21:00` and `23:59` `America/Sao_Paulo` (`00:00`–`02:59 UTC`), PostgreSQL `CURRENT_DATE` is already the next UTC day, so `CURRENT_DATE - INTERVAL '1 day'` equaled today's `APP_TIMEZONE` business date (`2026-12-18`), causing `IT-02` to receive `HIT-USER` instead of `HIT-CATALOG`. | Medium | Fixed | Updated `backend/src/routes/userResponseCacheRoutes.test.ts` to roll back relative to the stored business date (`SET calendar_date = calendar_date - INTERVAL '1 day'`), making rollover verification timezone-independent at all hours. | Re-executed `src/routes/userResponseCacheRoutes.test.ts` (`IT-02`) directly during the UTC/BRT midnight window (`21:06 BRT` / `00:06 UTC`) — passed `2/2` alongside full `261/261` backend suite. | `npm test` run at `2026-12-19T00:06:09Z` (`95/95` test files, `261/261` tests passing). |

## Conclusion

All 6 acceptance criteria (`AC-01` through `AC-06`), all TechSpec unit/integration/E2E test cases (`UT-01`–`UT-04`, `IT-01`–`IT-04`, `E2E-01`), Lighthouse accessibility audits (`97/100`), and desktop/mobile responsive checks passed after fixing and revalidating `BUG-01`. Backend test coverage (`94.52%` statements / `81.53%` branches / `97.56%` functions / `97.06%` lines) exceeds the `>= 80%` threshold, `tsc` build passes cleanly, and all isolated QA processes (`:3022`, `:5122`) have been shut down. QA status: **APPROVED**.
