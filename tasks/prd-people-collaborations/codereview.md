# Code review report - People Collaborations Explorer

## Summary

- Date: 2026-11-29
- Branch: `feat/people-collaborations`
- Status: APPROVED

## Rule compliance

| Rule | Status | Notes |
| ---- | ------ | ----- |
| `code-standards.md` | OK | Verified via TypeScript AST audit across all 30 new and modified source files: 0 files > 100 lines, 0 functions/components > 30 lines, 0 functions > 3 parameters, 0 blank lines inside functions, 0 unnecessary comments, named constants extracted (`MIN_COLLABORATION_PEOPLE`, `MAX_COLLABORATION_PEOPLE`, `DEFAULT_SUGGEST_LIMIT`, `SUGGEST_DEBOUNCE_MS`). |
| `javascript-typescript.md` | OK | Strict `const`, `===`/`!==`, zero `any`, explicit domain types, immutable array sorting (`[...results].sort(...)`), ESLint 0 errors/warnings, `tsc -b` and `tsc` builds clean. |
| `node.md` | OK | Non-blocking `async/await` throughout, centralized structured logging (`logger`), acyclic dependency flow (`routes → services → data`, shared contracts in `types/`), independent `backend/` and `frontend/` lock files. |
| `folder-structure.md` | OK | Backend contracts/validation/aggregation/service/routes placed under `backend/src/`; frontend types/services/hooks/components/views/i18n under `frontend/src/`; Playwright E2E spec under `e2e/`. |
| `tests.md` | OK | Automated unit, PostgreSQL integration, and Playwright E2E tests cover every PRD acceptance criterion (`AC-01`–`AC-12`) and TechSpec test case (`UT-01`–`UT-12`, `IT-01`–`IT-05`, `E2E-01`–`E2E-04`), exceeding the 80% coverage threshold in both applications. |
| `react` skill (`.agents/skills/react/SKILL.md`) | OK | Small single-responsibility components (`<= 30` lines), explicit props (zero `{...props}` spreading), `useEffect` restricted to debounce/abort fetch and URL hydration (zero `useEffect` for derived filtering), ARIA combobox/listbox/live-region semantics, and Tailwind CSS utilities. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| ------------------ | ----------- | ----- |
| Dedicated authenticated `GET /api/collaborations/people` endpoint (`q`, `limit <= 10`, explicit `country`, `custom_list_people` tags) | YES | Implemented in `collaborationRoutes.ts` and `collaborationService.ts` behind `requireAuth`. |
| Authenticated `POST /api/collaborations/search` endpoint (`personIds` 2–5 distinct positive ints, cast+crew full & partial matching, primary+custom Series list badges) | YES | Implemented with `collaborationValidation.ts`, `collaborationAggregator.ts`, `collaborationService.ts`, and `ListMembershipService`. |
| Graceful partial upstream degradation (`partialData: true`, `failedPersonIds`, 404 on missing person, upstream error on total failure) | YES | Verified by `UT-07` and `IT-05`. |
| Zero database migrations; user-scoped list data never stored in global `TtlCache` | YES | Reuses existing `custom_list_people`, `custom_list_series`, `watchlist_items`, and `user_lists` via `ListMembershipService`. |
| Protected `/collaborations` route, authenticated `Header` link, and `PersonProfileView` CTA preserving `?personId=` through login redirect | YES | Wired in `App.tsx`, `Header.tsx`, `PersonHeader.tsx`, and `PersonProfileView.tsx`. |
| Non-interactive `<span>` badges inside combobox `role="option"` and in-place Series badge patching via `PUT /api/series/:seriesId/lists` | YES | Implemented in `PersonSuggestionOption.tsx`, `CollaborationsView.tsx`, and `useCollaborations.ts`. |

## Verified tasks

| Task | Status | Notes |
| ---- | ------ | ----- |
| 1.0 Backend collaboration contracts, localized errors, validation & aggregation engine | COMPLETE | All 5 subtasks and `UT-01`–`UT-05` implemented and checked off. |
| 2.0 Backend collaboration service, authenticated API routes & PostgreSQL integration tests | COMPLETE | All 5 subtasks, `UT-06`–`UT-07`, and `IT-01`–`IT-05` implemented and checked off. |
| 3.0 Frontend collaboration contracts, API service, bilingual i18n & state hooks | COMPLETE | All 6 subtasks and `UT-08`–`UT-09` implemented and checked off. |
| 4.0 Frontend person search combobox & selected people tray components | COMPLETE | All 4 subtasks and `UT-10` implemented and checked off. |
| 5.0 Frontend collaboration results, `CollaborationsView`, routing & entry points | COMPLETE | All 6 subtasks and `UT-11`–`UT-12` implemented and checked off. |
| 6.0 End-to-end Playwright test suite for People Collaborations Explorer | COMPLETE | All 3 subtasks and `E2E-01`–`E2E-04` implemented and checked off. |

## Tests

- Total tests: `158` (`93` backend unit/integration + `61` frontend unit/component + `4` feature Playwright E2E)
- Passing: `158`
- Failing: `0`
- Coverage:
  - **Backend (`cd backend && npm test`):** `93.99%` statements, `81.21%` branches, `97.04%` functions, `96.76%` lines (target `>= 80%`).
  - **Frontend (`cd frontend && npm test`):** `89.64%` statements, `80.93%` branches, `87.13%` functions, `92.65%` lines (target `>= 80%`).

## Issues found

All 13 code-standards sizing violations discovered during the review audit were fixed and re-validated prior to approval:

| Severity | File | Line | Description | Suggestion |
| -------- | ---- | ---- | ----------- | ---------- |
| Medium | `backend/src/types/error.ts` | 1 | File reached 103 lines (> 100-line limit) after adding `collaborations.*` message keys. | **Fixed:** Extracted `MessageKey` to `backend/src/types/messageKey.ts` and re-exported from `error.ts`. |
| Medium | `backend/src/services/collaborationAggregator.ts` | 1 | File reached 124 lines (> 100-line limit). | **Fixed:** Extracted comparator, base mapper, and accumulator types into `backend/src/services/collaborationAggregatorHelpers.ts`. |
| Medium | `frontend/src/hooks/useCollaborations.ts` | 1, 42, 75 | File reached 116 lines (> 100) and `useInitialPersonHydration` (32) / `useCollaborations` (41) exceeded 30-line limit. | **Fixed:** Extracted helpers and `useInitialPersonHydration` to `frontend/src/hooks/collaborationHookHelpers.ts` and extracted `useCollaborationSearchState`. |
| Medium | `frontend/src/hooks/usePersonSuggestions.ts` | 10 | `usePersonSuggestions` was 35 lines (> 30). | **Fixed:** Extracted `scheduleSuggestionFetch` helper. |
| Medium | `frontend/src/components/collaborations/PersonSearchCombobox.tsx` | 48 | `PersonSearchCombobox` was 49 lines (> 30). | **Fixed:** Extracted `SuggestionDropdown.tsx` and `useComboboxControl`. |
| Medium | `frontend/src/components/collaborations/PersonSuggestionOption.tsx`, `SelectedPeopleTray.tsx`, `CollaborationResultCard.tsx`, `CollaborationResultsSection.tsx`, `CollaborationsView.tsx`, `PersonHeader.tsx` | various | Components ranged from 33 to 47 lines (> 30-line limit). | **Fixed:** Extracted cohesive sub-components (`SelectedIndicator`, `TrayHeader`, `SeriesCardHeader`, `PartialWarningBanner`, `GroupedResultsBody`, `CollaborationsPickerPanel`, `PersonHeaderActions`). |

## Strengths

- Clean reuse of existing `TvmazeClient` caching/deduplication, `ListMembershipService` user-scoped queries, `ProtectedRoute`, `ListMembershipBadges`, and `ListMembershipModal` with zero database migrations.
- Strong defense-in-depth: 2–5 person bounds and authentication are enforced independently in both UI and backend, and multi-user isolation is verified directly against PostgreSQL.
- Pure, deterministic collaboration aggregation (`collaborationAggregator.ts`) with full cast/crew deduplication and clear partial-failure resilience (`partialData: true`).
- Accessible ARIA combobox/listbox keyboard navigation, polite live announcements, responsive `375px` mobile layout, and full `en`/`pt-BR` localization.

## Recommendations

- Consider adding `frontend/coverage/` to `.gitignore` if generated coverage HTML artifacts are not intended to be tracked in git history.

## Conclusion

All code-standard, TypeScript, Node.js, React 19, and TechSpec alignment checks pass with zero remaining violations after refactoring. Backend tests (`93/93`, `93.99%` stmts), frontend tests (`61/61`, `89.64%` stmts), ESLint, TypeScript builds, and Playwright E2E tests (`4/4`) all pass, and Docker PostgreSQL was cleanly shut down. **Code Review Verdict: APPROVED.**
