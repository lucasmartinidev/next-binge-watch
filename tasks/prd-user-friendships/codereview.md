# Code review report - User Friendships, Exact-Username Invites, and User Blocking (`prd-user-friendships`)

## Summary

- Date: 2026-12-12
- Branch: `feat/user-profile-and-share`
- Status: **APPROVED**

## Rule compliance

| Rule | Status | Notes |
| ---- | ------ | ----- |
| `code-standards.md` | OK | Every feature file refactored to `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, named constants for limits/regexes. |
| `javascript-typescript.md` | OK | `const` by default, strict `===`/`!==`, zero `any`, explicit types and `Promise<T>`, `unknown` error handling, ESLint + `tsc -b` + `tsc` pass cleanly. |
| `node.md` | OK | Non-blocking `async/await` I/O, atomic PostgreSQL transactions (`BEGIN`/`COMMIT`/`ROLLBACK`), unidirectional layering (`routes -> services -> data -> types`), structured non-PII `logger` audit events (no invite `message` or `email` logged). |
| `folder-structure.md` | OK | Strict `backend/`, `frontend/`, and `e2e/` separation preserved; no root `package.json`; co-located unit/integration tests and Playwright specs under `e2e/`. |
| `tests.md` | OK | Coverage exceeds `>= 80%` threshold across both backend and frontend; FIRST/AAA principles followed; full E2E regression suite green. |
| `react` skill | OK | Components `<= 30` lines, explicit props, zero `setInterval` polling (`FriendshipSummaryContext` syncs on auth/route/mutation), WCAG 2.1 AA semantics (`role="tablist"`, `role="dialog"`, `role="alertdialog"`, `aria-label`, focus management), Tailwind Cyber-Neon styling. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| ------------------ | ----------- | ----- |
| Reversible migration `1765000000000_user-friendships.ts` (`friend_requests`, `user_friendships`, `user_blocks`) | YES | Enforces `CHECK (sender_id <> recipient_id)`, `idx_friend_requests_pair`, `CHECK (user_low_id < user_high_id)`, `CHECK (blocker_id <> blocked_id)`, `<= 200`-char message check, and `ON DELETE CASCADE`. |
| Embedded `relationship: ProfileRelationshipSummary` on `PublicUserProfile` with `blocked_by_me` minimal null-fields & `blocked_by_target` indistinguishable `404` | YES | `UserProfileService` skips `stats`/`subscriptions` queries on `blocked_by_me` and returns identical `profile.notFound` on `blocked_by_target`. |
| Active-only `friend_requests` rows deleted atomically on accept/decline/cancel/block | YES | Implemented via `friendshipMutations.ts` transactions and `DELETE ... RETURNING`. |
| Transactional `RelationshipCleanupHook[]` on `unfriend` and `blockUser` | YES | Hooks execute inside the same PostgreSQL transaction for Delivery 3/4 extensibility. |
| All 12 `requireAuth` HTTP endpoints & `friendships.*` `en`/`pt-BR` error catalog | YES | Exact paths, HTTP codes (`200`, `201`, `204`, `400`, `401`, `404`, `409`), and response envelopes match TechSpec. |
| Event/navigation-driven `FriendshipSummaryContext` (zero `setInterval` polling) + `/friends` hub + `/u/:username` `actionSlot` | YES | Verified via unit tests (`UT-05`, `UT-06`) and live QA. |

## Verified tasks

| Task | Status | Notes |
| ---- | ------ | ----- |
| 1.0 Database migration & test DB reset | COMPLETE | `1765000000000_user-friendships.ts`, `testDatabase.ts`, `migrationFriendships.test.ts` (`IT-01`). |
| 2.0 Backend types, i18n, validation & profile visibility evolution | COMPLETE | `types/friendship.ts`, `types/userProfile.ts`, `friendshipMessages.ts`, `friendshipValidation.ts` (`UT-01`), `userProfileVisibility.ts` + `userProfileService.ts` (`UT-03`). |
| 3.0 Backend repository, resolver, service & HTTP routes | COMPLETE | `friendshipQueries.ts`, `friendshipRowMapper.ts`, `friendshipMutations.ts`, `friendshipRepository.ts`, `friendshipRelationshipResolver.ts`, `friendshipService.ts` (`UT-02`), `friendshipRoutes.ts`, `mountSocialRouters.ts`, `friendshipRoutes.test.ts` (`IT-02`–`IT-04`). |
| 4.0 Frontend types, API client, i18n, summary context, hooks & header badge | COMPLETE | `types/friendship.ts`, `friendshipApi.ts` (`UT-04`), `friendshipEn.ts`/`friendshipPtBR.ts`, `FriendshipSummaryContext.tsx`, `useFriendsHub.ts`, `useUsernameLookup.ts`, `Header.tsx` (`UT-05`). |
| 5.0 Frontend `/friends` hub & `/u/:username` contextual actions | COMPLETE | `FriendInviteModal.tsx`, `ProfileRelationshipActions.tsx`, `FriendsTabBar.tsx`, 4 tab panels, `FriendsView.tsx` (`UT-06`), `UserProfileView.tsx`, `App.tsx`. |
| 6.0 Playwright E2E tests | COMPLETE | `e2e/helpers/friendshipHelper.ts` and `e2e/user-friendships.spec.ts` (`E2E-01`–`E2E-04`). |

## Tests

- Total tests: 70 backend test files + 58 frontend test files + 44 Playwright E2E tests
- Passing: 100% passing (0 failures)
- Failing: 0
- Coverage (target `>= 80%`):
  - **Backend:** 94.26% Statements | 82.99% Branches | 96.97% Functions | 96.76% Lines
  - **Frontend:** 90.05% Statements | 83.13% Branches | 86.47% Functions | 93.37% Lines

## Issues found

| Severity | File | Line | Description | Suggestion |
| -------- | ---- | ---- | ----------- | ---------- |
| Low | `backend/src/services/userProfileService.ts`, `friendshipRowMapper.ts`, `friendshipRepository.ts`, `friendshipService.ts`, `registerApiRouters.ts`, `e2e/user-friendships.spec.ts` | — | Six files exceeded the 100-line file limit (`104`–`117` lines) from `.agents/rules/code-standards.md`. | **Fixed during review:** Extracted `extractPreviewBase` in `friendshipRowMapper.ts`, `mountSocialRouters.ts` from `registerApiRouters.ts`, moved `buildLookupPreview`/`FRIENDSHIP_CONFLICT_BY_STATUS` to `friendshipValidation.ts`, and compacted delegation methods. All files are now `<= 94` lines and re-verified with full tests and builds. |

## Strengths

- Clean anti-enumeration design: nonexistent, inactive, partial-match, and `blocked_by_target` lookups/profiles return identical `404` envelopes.
- Atomic PostgreSQL transactions with `RelationshipCleanupHook[]` prepare the codebase cleanly for Deliveries 3–5 (`prd-friend-circles`, `prd-shared-lists`, `prd-series-sharing-inbox`).
- Zero background polling (`setInterval`) in `FriendshipSummaryContext`, keeping network usage lightweight and predictable.

## Recommendations

- Minor non-blocking polish for a future pass: add singular/plural interpolation for `navFriendsPendingBadge` when `count === 1` (`"Friends (1 pending request)"` / `"Amigos (1 solicitação pendente)"`).

## Conclusion

**APPROVED.** All code review findings (the 6 files slightly exceeding the 100-line limit) were refactored and re-verified. The implementation is fully aligned with `techspec.md`, `tasks.md`, and project coding/testing rules, with all backend, frontend, lint, typecheck, build, and Playwright E2E suites passing above the 80% coverage threshold.
