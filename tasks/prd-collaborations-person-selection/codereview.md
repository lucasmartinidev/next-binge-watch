# Code review report - Multi-Person Selection for Collaborations & 8-Person Limit

## Summary

- Date: 2026-12-02
- Branch: `feat/collaborations-person-selection`
- Status: **APPROVED**

## Rule compliance

| Rule | Status | Notes |
| ---- | ------ | ----- |
| `code-standards.md` (no comments, files `<= 100` lines, functions `<= 30` lines, `<= 3` params, no blank lines inside functions, guard clauses, named constants, no secrets) | OK | All 21 modified/added production files pass `<= 100` lines (max `100` in `collaborationService.ts`) with 0 comments, 0 blank lines inside functions, `<= 3` params, and named constants (`MAX_COLLABORATION_PEOPLE = 8`, `COLLABORATION_UPSTREAM_CONCURRENCY = 4`). Two >30-line functions found during review (`useCollaborationSelection`, `useInitialPeopleHydration`) were refactored to `<= 25` lines and revalidated. |
| `javascript-typescript.md` (`const`, `===`/`!==`, zero `any`, explicit types, simple ternaries, immutability, ESLint) | OK | Zero `any`, zero `var`, zero loose `==`/`!=`, pure immutable transformations (`map`/`filter`/spread), `unknown` catch handling, and `npm run lint` + `tsc` pass with 0 errors. |
| `node.md` (`async/await`, non-blocking bounded concurrency, dotenv, graceful shutdown, centralized `logger`, no circular dependencies) | OK | `mapWithConcurrency` bounds concurrent TVmaze calls to 4 without blocking the event loop; `CollaborationService` logs via centralized `logger` with no sensitive fields; strict one-way flow (`routes → services → data`) preserved. |
| `folder-structure.md` (independent `frontend/` & `backend/`, `e2e/` outside apps, co-located tests, `services/` boundary) | OK | No root `package.json`; all HTTP access stays inside `frontend/src/services/`; unit/integration tests co-located under `src/`; E2E specs under `e2e/`. |
| `tests.md` (`>= 80%` coverage, FIRST principle, testing pyramid, Vitest + Playwright) | OK | 192/192 automated tests pass (backend 96, frontend 76, E2E 20); both backend and frontend exceed 80% coverage across statements, branches, functions, and lines. |
| `.agents/skills/react/SKILL.md` (`$react`: small components `<= 30` lines, explicit props with zero `{...props}` spread, `useEffect` only for external sync, accessibility, Tailwind CSS) | OK | Zero JSX prop spreading; all components `<= 30` lines; `useEffect` restricted to URL hydration, `ResizeObserver` header height sync, and `Escape` key subscription; semantic `<button aria-pressed>`, polite `aria-live`, `aria-describedby`, and Tailwind utility styling throughout. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| ------------------ | ----------- | ----- |
| Backend `MAX_COLLABORATION_PEOPLE = 8` + localized `en`/`pt-BR` validation messages | YES | `backend/src/services/collaborationValidation.ts`, `enMessages.ts`, `ptBrMessages.ts`; `MIN_COLLABORATION_PEOPLE = 2` preserved. |
| Bounded upstream concurrency (`COLLABORATION_UPSTREAM_CONCURRENCY = 4`, `mapWithConcurrency`) | YES | `backend/src/services/collaborationConcurrency.ts` wired into `loadSelectedPeople` and flattened `(personId, creditType)` credit tasks in `CollaborationService`, preserving `partialData` and `failedPersonIds`. |
| Zero database migrations / zero new dependencies | YES | No schema changes and no new runtime packages added in `backend/` or `frontend/`. |
| Dual URL + `location.state` handoff (`?personIds=...` + `preselectedPeople`, legacy `?personId=` + `preselectedPerson`) with no auto-search | YES | `frontend/src/hooks/collaborationNavigation.ts`, `collaborationHookHelpers.ts`, `useCollaborations.ts`, `CollaborationsView.tsx`; deduplicates and caps at 8; survives reloads and `ProtectedRoute` login redirects. |
| Shared `useCollaborationSelection` hook + sticky `CollaborationSelectionBar` parity across `SeriesProfileView` and `ListDetailView` | YES | Identical controls, `X / 8` counter, Cancel/`Esc`, Explore (`>= 1` enabled), empty-state disabled hint, 8-person limit alert, dynamic header-offset sticky positioning (`--app-header-height`), and polite `aria-live` announcements. |
| Unified Cast & Crew deduplication (auth-only) on `SeriesProfileView` and Remove-button suppression on `ListDetailView` (`custom_list_people`) | YES | `SeriesProfileView` gates selection controls on `isAuthenticated` and deduplicates by `personId` across `CastGrid` and `CrewGrid`; `ListDetailView` mounts selection only for `entityType === 'person'` and hides per-card Remove buttons in `PersonListCard` while selecting. |

## Verified tasks

| Task | Status | Notes |
| ---- | ------ | ----- |
| 1.0 Backend: Expand collaboration limit to 8 people and add bounded upstream concurrency | COMPLETE | All 4 subtasks implemented; `AC-01` tracked; `UT-01`–`UT-03` & `IT-01` present and passing (`a03b3d6`). |
| 2.0 Frontend Core: 8-person limit, multi-person URL/state handoff, and shared selection foundation | COMPLETE | All 5 subtasks implemented; `AC-01`, `AC-03`, `AC-04`, `AC-06`, `AC-08`–`AC-10` tracked; `UT-04`–`UT-08` & `IT-05` present and passing (`e30fa5d`, refined during review). |
| 3.0 Frontend Integrations: Unified selection mode on Series Profile and Custom People Lists | COMPLETE | All 4 subtasks implemented; `AC-02`–`AC-08`, `AC-10` tracked; `IT-02`–`IT-04` present and passing (`a5e1ed5`, refined during QA/review). |
| 4.0 End-to-End tests and full regression validation | COMPLETE | All 3 subtasks implemented; `AC-01`–`AC-10` tracked; `E2E-01`–`E2E-04` in `e2e/collaborations-person-selection.spec.ts` and updated 8-person bounds in `e2e/people-collaborations.spec.ts` passing (`62da0d6`, expanded in `fd37f74`). |

## Tests

- Total tests: **192** (Backend: 96 across 37 files; Frontend: 76 across 30 files; Playwright E2E: 20)
- Passing: **192**
- Failing: **0**
- Build & static checks: Backend `tsc`, Frontend `eslint .`, `tsc -b`, and `vite build` all passed with 0 errors.
- Coverage:
  - Backend: **94.06%** statements, **81.26%** branches, **97.08%** functions, **96.78%** lines (target `>= 80%` — PASS)
  - Frontend: **90.83%** statements, **82.85%** branches, **88.42%** functions, **94.03%** lines (target `>= 80%` — PASS)

## Issues found

All issues identified during this code review were fixed and revalidated before approval:

| Severity | File | Line | Description | Suggestion / Resolution |
| -------- | ---- | ---- | ----------- | ----------------------- |
| Medium | `frontend/src/hooks/useCollaborationSelection.ts` | 20–56 | `useCollaborationSelection` spanned 37 lines, exceeding the 30-line function limit in `code-standards.md`, and did not automatically reset draft selection when navigating directly between two `/series/:id` or `/watchlist/:listId` routes reusing the same view component (PRD FR11). | **Fixed:** Extracted pure helpers `createIdleDraft` and `toggleDraftPerson`, scoped `DraftSelection` by `scopeKey` (derived during render with zero `useEffect`), reduced `useCollaborationSelection` to 23 lines, passed `id`/`listId` from `SeriesProfileView`/`ListDetailView`, and added a unit test in `useCollaborationSelection.test.tsx`. |
| Medium | `frontend/src/hooks/collaborationHookHelpers.ts` | 34–64 | `useInitialPeopleHydration` spanned 31 lines, exceeding the 30-line function limit by 1 line. | **Fixed:** Extracted pure helper `getMissingInitialIds`, reducing `useInitialPeopleHydration` to 24 lines. |
| Low | `frontend/src/components/collaborations/CollaborationSelectionBar.tsx` | 52–58 | Localized ARIA announcement keys `collaborationsSelectActiveAnnouncement` and `collaborationsSelectCancelledAnnouncement` were defined in `en`/`pt-BR` dictionaries but not emitted in the polite `aria-live` region when entering or cancelling selection mode. | **Fixed:** Added `formatLiveAnnouncement` to emit active-mode, count/limit, and cancelled announcements via the polite `aria-live` region and added regression coverage in `CollaborationSelectionBar.test.tsx`. |

## Strengths

- Clean, zero-dependency bounded concurrency (`mapWithConcurrency`) keeps TVmaze upstream traffic controlled for up to 8 uncached people while preserving partial-data degradation and exact input ordering.
- Dual URL + `location.state` handoff provides zero-latency in-app transitions while surviving page reloads, deep links, deduplication/capping, and `ProtectedRoute` login redirects without breaking legacy `?personId=` links.
- Shared `useCollaborationSelection` + `CollaborationSelectionBar` guarantees behavioral, visual, bilingual (`en`/`pt-BR`), and accessibility parity across Series Profile and Custom People Lists with strong test coverage (`> 90%` statements in both applications).

## Recommendations

- Non-blocking: Keep `backend/src/services/collaborationService.ts` (currently at 100/100 lines) in mind for any future additions — extract credit loading into a dedicated collaborator module if further responsibilities are added.

## Conclusion

The `prd-collaborations-person-selection` implementation aligns with `techspec.md`, completes all 4 implementation tasks, complies with all project rules (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`, and the `react` skill), and passes all 192 automated backend, frontend, and Playwright E2E tests above coverage thresholds. All 3 review findings were resolved and revalidated. Verdict: **APPROVED**.
