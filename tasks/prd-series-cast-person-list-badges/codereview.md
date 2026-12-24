# Code review report - Series Cast & Crew Person List Badges (`prd-series-cast-person-list-badges`)

## Summary

- Date: 2026-12-22
- Branch: `feat/user-share-preferences`
- Status: **APPROVED**

## Rule compliance

| Rule                                  | Status | Notes                                                                                                                   |
| ------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                           | OK     | Frontend/backend separation preserved, reversible migration in `backend/migrations/`, `en`/`pt-BR` localized, all checks pass. |
| `.agents/rules/code-standards.md`     | OK     | All 16 new/modified production files `<= 100` lines (`seriesService.ts` = `100`, `userResponseCacheRepository.ts` = `97`), functions `<= 30` lines, `<= 3` params, zero comments, zero blank lines inside functions, named constants (`16`, `13`). |
| `.agents/rules/javascript-typescript.md` | OK  | `const` by default, strict `===`/`!==`, zero `any`, explicit domain types, immutable reductions/sets, frontend ESLint clean. |
| `.agents/rules/node.md`               | OK     | `async/await` throughout, no event-loop blocking, no circular dependencies (`routes -> services -> data -> types`).     |
| `.agents/rules/folder-structure.md`   | OK     | Backend types/services/data/migrations, frontend components/i18n/types, and Playwright spec in `e2e/` follow layout.    |
| `.agents/rules/tests.md`              | OK     | Unit, integration, and E2E pyramid respected; coverage exceeds `>= 80%` threshold across all metrics in both apps.      |
| `.agents/skills/react/SKILL.md`       | OK     | `PersonListSummaryPill` is 21 lines, explicit props (no spread), non-interactive `<span>` with `title` & `aria-label`, Tailwind + `LIST_COLOR_STYLES`. |

## TechSpec alignment

| Technical decision                                                                     | Implemented | Notes                                                                                                           |
| -------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------- |
| Migration `1765600000000_series-cache-person-ids.ts` (`referenced_person_ids` + GIN + `TRUNCATE`) | YES | Reversible `up`/`down` verified in `migrationSeriesCachePersonIds.test.ts` and against PostgreSQL 18.7.        |
| Surgical Layer 2 invalidation in `UserResponseCacheRepository.deletePersonBadgesForUser` | YES | Deletes from `user_person_profile_cache`, `user_search_response_cache`, and `user_series_profile_cache` in parallel. |
| Single batched `getPersonBadgesMap` lookup in `SeriesService` for Cast & Crew          | YES         | Deduplicates cast + crew person IDs via `seriesPersonIds.ts`; skips call and returns `[]` for unauthenticated.  |
| Pure frontend shortest-name selection, tie-breaker, 16-char cap (`13` + `...`), `+N`   | YES         | Implemented in `personListBadgeUtils.ts` with `100%` test coverage.                                             |
| Non-interactive colored pill + comma-separated tooltip on both `CastGrid` & `CrewGrid` | YES         | Implemented in `PersonListSummaryPill.tsx` and wired through `PersonCreditCard`, `CastGrid`, and `CrewGrid`.    |

## Verified tasks

| Task                                                                                                   | Status   | Notes                                                                                     |
| ------------------------------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------- |
| Task 1.0 - Add `referenced_person_ids` migration and surgical Layer 2 series cache invalidation        | COMPLETE | Subtasks `1.1`–`1.4`, `UT-06`, `IT-02`, `IT-03` implemented and verified (`c91fb9b`).     |
| Task 2.0 - Hydrate cast and crew people-list memberships in `SeriesService`                            | COMPLETE | Subtasks `2.1`–`2.5`, `UT-04`, `IT-01` implemented and verified (`7c505fc`).               |
| Task 3.0 - Implement frontend person list badge utility, summary pill, localization, and Cast/Crew integration | COMPLETE | Subtasks `3.1`–`3.6`, `UT-01`, `UT-02`, `UT-03`, `UT-05` implemented and verified (`53c3bee`). |
| Task 4.0 - Add Playwright E2E test for series cast and crew person list badges                         | COMPLETE | Subtasks `4.1`–`4.3`, `E2E-01` implemented and verified (`e84cd1c`).                       |

## Tests

- Total tests: **438** (`268` backend + `169` frontend + `1` Playwright E2E)
- Passing: **438**
- Failing: **0**
- Coverage (target `>= 80%`):
  - **Backend (`98/98` files):** **94.62%** statements, **81.94%** branches, **97.66%** functions, **97.20%** lines (`seriesPersonIds.ts` and `seriesService.ts` both at `100%` across all metrics).
  - **Frontend (`71/71` files):** **88.31%** statements, **80.70%** branches, **83.60%** functions, **92.33%** lines (`personListBadgeUtils.ts` and `PersonListSummaryPill.tsx` at `100%`).
  - **Build & Lint:** Backend `tsc` 0 errors; Frontend `eslint`, `tsc -b`, and `vite build` 0 errors.

## Issues found

| Severity | File                                          | Line | Description                                                                                             | Suggestion / Action Taken                                                                      |
| -------- | --------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Low      | `backend/src/services/seriesPersonIds.ts`     | 6, 14 | Null-embed / `crew: null` fallback branches were at `66.66%` branch coverage before review.            | **Fixed:** Added `backend/src/services/seriesPersonIds.test.ts`, bringing branch coverage to `100%`. |

## Strengths

- Clean surgical GIN invalidation mirroring the existing Layer 2 cache architecture without touching unrelated users or unrelated cached series.
- Single batched membership lookup across deduplicated cast and crew IDs (zero N+1 queries and zero extra TVmaze calls).
- Non-interactive `<span>` pill design preserves valid HTML semantics and keyboard accessibility inside both `<Link>` (normal mode) and `<button>` (collaboration selection mode).
- Dynamic migration rollback tests (`migrationSeriesShares.test.ts` and `migrationUserResponseCache.test.ts`) were hardened so future migrations in Deliveries 2 and 3 won't break hardcoded counts.

## Recommendations

- None blocking. Ready to commit review updates (including coverage HTML if desired) and proceed to Delivery 2 (`prd-audio-subtitle-preferences-and-availability`).

## Conclusion

Code review for **Series Cast & Crew Person List Badges (`prd-series-cast-person-list-badges`)** is **APPROVED**. All project rules, React guidelines, TechSpec contracts, task checklists, and automated test/coverage requirements are fully satisfied.
