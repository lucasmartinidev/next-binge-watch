# Code review report - Private Contact Circles (`prd-friend-circles`)

## Summary

- Date: 2026-12-12
- Branch: `feat/user-profile-and-share`
- Status: **APPROVED**

## Rule compliance

| Rule | Status | Notes |
| ---- | ------ | ----- |
| `code-standards.md` | OK | Every feature file is strictly `<= 98` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, named constants for limits/regexes. |
| `javascript-typescript.md` | OK | `const` default, strict `===`/`!==`, zero `any`, explicit types and `Promise<T>`, `unknown` catch blocks, ESLint + `tsc -b` + `tsc` pass with zero errors. |
| `node.md` | OK | Non-blocking `async/await` I/O, atomic PostgreSQL transactions (`runInTransaction`), unidirectional imports (`routes -> services -> data -> types`), structured non-PII `logger` audit events. |
| `folder-structure.md` | OK | Strict `backend/`, `frontend/`, and `e2e/` separation preserved; no root `package.json`; co-located tests and Playwright E2E spec under `e2e/`. |
| `tests.md` | OK | Coverage exceeds `>= 80%` threshold across both backend and frontend; FIRST/AAA principles followed; full regression suite green. |
| `react` skill | OK | Small semantic components (`<= 30` lines), explicit props, zero `setInterval` polling, WCAG 2.1 AA semantics (`aria-pressed`, `role="dialog"`, `role="alertdialog"`, `role="alert"`, focus management), Cyber-Neon `LIST_COLOR_STYLES` reuse. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| ------------------ | ----------- | ----- |
| Reversible migration `1765100000000_friend-circles.ts` (`friend_circles`, `friend_circle_members`) | YES | Enforces `UNIQUE (user_id, LOWER(name))`, 8-color palette check, `1..50` trimmed name check, `<= 140` description check, and `ON DELETE CASCADE`. |
| Transactional `createCircleCleanupHook()` registered in `FriendshipService` | YES | Wired in `mountSocialRouters.ts`; purges mutual memberships atomically in both directions on Unfriend/Block. |
| Strict owner-only `404` isolation and accepted-friend-only membership enforcement | YES | `FriendCircleService` scopes all reads/writes to `ownerUserId`, rejects non-friends/self with `400 circles.memberMustBeFriend`, and returns `404 circles.notFound` for foreign circle UUIDs. |
| Reusable `CircleFriendPicker` with explicit snapshot semantics | YES | Expands circle members into deduplicated `selectedUserIds` array; ready for Delivery 4 (`prd-shared-lists`) and Delivery 5 (`prd-series-sharing-inbox`). |
| `/friends` **Circles** tab + **My Friends** `CircleFilterBar` + `FriendCirclesAssignModal` | YES | Integrated cleanly with automatic circle reload on Unfriend/Block. |

## Verified tasks

| Task | Status | Notes |
| ---- | ------ | ----- |
| 1.0 Database migration & test DB reset | COMPLETE | `1765100000000_friend-circles.ts`, `testDatabase.ts`, `migrationFriendCircles.test.ts` (`IT-01`). |
| 2.0 Backend circle types, i18n & validation | COMPLETE | `types/friendCircle.ts`, `friendCircleMessages.ts`, `friendCircleValidation.ts` (`UT-01`). |
| 3.0 Backend repository, cleanup hook, service & HTTP routes | COMPLETE | `friendCircleQueries.ts`, `friendCircleRowMapper.ts`, `friendCircleRepository.ts`, `friendCircleService.ts` (`UT-02`), `friendCircleRoutes.ts`, `mountSocialRouters.ts`, `friendCircleRoutes.test.ts` (`IT-02`–`IT-03`). |
| 4.0 Frontend types, API client, i18n, hook & `CircleFriendPicker` | COMPLETE | `friendCircleApi.ts` (`UT-03`), `friendCircleEn.ts`/`friendCirclePtBR.ts`, `useFriendCircles.ts`, `CircleFriendPicker.tsx` (`UT-04`). |
| 5.0 Frontend **Circles** tab, **My Friends** filters & assignment modals | COMPLETE | `CircleFormModal.tsx`, `CircleMembersModal.tsx`, `FriendCirclesAssignModal.tsx`, `CircleFilterBar.tsx`, `CirclesPanel.tsx`, `FriendsTabBar.tsx`, `MyFriendsPanel.tsx`, `FriendsView.tsx` (`UT-05`). |
| 6.0 Playwright E2E tests | COMPLETE | `e2e/user-friend-circles.spec.ts` (`E2E-01`–`E2E-04`). |

## Tests

- Total tests: 74 backend test files + 60 frontend test files + 47 Playwright E2E tests
- Passing: 100% passing (0 failures)
- Failing: 0
- Coverage (target `>= 80%`):
  - **Backend:** 94.39% Statements | 82.91% Branches | 97.50% Functions | 96.98% Lines
  - **Frontend:** 88.32% Statements | 81.35% Branches | 83.91% Functions | 92.44% Lines

## Issues found

| Severity | File | Line | Description | Suggestion |
| -------- | ---- | ---- | ----------- | ---------- |
| Low | `backend/src/data/friendCircleRepository.ts`, `frontend/src/components/friends/CircleFriendPicker.tsx` | — | Two files exceeded the 100-line file limit (`111` and `106` lines) from `.agents/rules/code-standards.md`. | **Fixed during review:** Moved store contract types (`FriendCircleStore`, `CreateStoredCircleInput`, `UpdateStoredCirclePatch`) to `backend/src/types/friendCircle.ts` (`78` lines) and compacted `CircleFriendPicker.tsx` (`90` lines) and `friendCircleRepository.ts` (`98` lines). Re-verified with full backend/frontend tests, lint, typecheck, and builds. |

## Strengths

- Clean decoupling via `RelationshipCleanupHook` keeps `FriendshipService` and `FriendCircleRepository` independent while guaranteeing transactional consistency.
- `CircleFriendPicker` enforces explicit snapshot semantics cleanly, preventing accidental dynamic circle coupling in Deliveries 4 and 5.
- QA bug fixes (`BUG-01`/`BUG-02`) cleanly scoped form error handling inside `CirclesPanel.tsx` with regression coverage.

## Recommendations

- Minor non-blocking polish for a future pass: singular/plural wording for `circlesMemberCount` (`"1 member"` / `"1 membro"`).

## Conclusion

**APPROVED.** Both files slightly exceeding the 100-line rule were refactored and revalidated. All backend, frontend, lint, typecheck, build, and Playwright E2E suites pass above the 80% coverage threshold with full TechSpec and rules alignment.
