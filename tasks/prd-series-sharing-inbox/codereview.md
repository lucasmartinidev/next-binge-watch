# Code review report - Direct Series Sharing and Recommended Series Inbox (`prd-series-sharing-inbox`)

## Summary

- Date: 2026-12-15
- Branch: `feat/user-profile-and-share`
- Status: APPROVED

## Rule compliance

| Rule | Status | Notes |
| ---- | ------ | ----- |
| `code-standards.md` (<= 100 lines/file, <= 30 lines/function, <= 3 params, no comments, no blank lines inside functions) | OK | Initial audit found `enMessages.ts` at 102 lines, `ShareSeriesModal` component > 30 lines, and `useSeriesShareInbox` > 30 lines with blank lines inside function body. All 3 were refactored (`enMessages.ts` 99 lines, `ShareSeriesModal.tsx` 44 lines + `ShareSeriesModalContent.tsx` 79 lines, `useSeriesShareInbox.ts` 66 lines with `useInboxMutations` helper). |
| `javascript-typescript.md` (`const`, strict equality, zero `any`, ESLint clean) | OK | Zero `any`, zero ESLint errors/warnings, `tsc` and `tsc -b` pass cleanly. |
| `node.md` (async/await, non-PII centralized logger, transactional DB mutations) | OK | Upsert delivery and Unfriend/Block cleanup run transactionally; note text is never logged. |
| `folder-structure.md` (`routes -> services -> data`, `views -> components/hooks -> services`, no root `package.json`) | OK | Strict separation preserved between `backend/` and `frontend/`. |
| `.agents/skills/react/SKILL.md` (small components, explicit props, hooks in `hooks/`, HTTP in `services/`, WCAG 2.1 AA, Tailwind) | OK | Explicit props (no spread), portal-mounted modal (`createPortal`), zero background polling, accessible ARIA roles and labels. |
| `tests.md` (unit, integration, E2E tests, >= 80% coverage) | OK | Backend (`82` files), Frontend (`68` files), and Playwright E2E (`user-series-sharing-inbox.spec.ts`) all pass with >= 80% coverage. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| ------------------ | ----------- | ----- |
| Reversible migration `1765300000000_series-shares.ts` with partial unique index `idx_series_shares_active_unique (WHERE dismissed_at IS NULL)` and inbox index | YES | Verified via `migrationSeriesShares.test.ts` (`IT-01`) and dev/test migration runs. |
| Server-side TVmaze snapshot capture on `POST /api/series-shares` and DB-only inbox read (`0` TVmaze calls) with live recipient `watchlist_items` join | YES | Verified in `seriesShareService.test.ts` (`UT-02`) and `seriesShareRoutes.test.ts` (`IT-02`, `IT-03`). |
| Transactional cleanup hook (`createSeriesShareCleanupHook()`) wired into Delivery 2's `FriendshipService` on Unfriend/Block | YES | Wired in `mountSocialRouters.ts` and verified in `IT-03` and `E2E-03`. |
| Navigation/action-triggered `SeriesShareSummaryContext` (zero background polling) and discreet unread badge on **Shared with Me** in `Header.tsx` | YES | Verified in `layoutAndCommon.test.tsx` (`UT-04`) and `E2E-02`/`E2E-03`, including immediate badge refresh on Unfriend/Block (`ProfileRelationshipActions.tsx`). |
| `ShareSeriesModal` on `/series/:id` (with `CircleFriendPicker`, 0-friends CTA, `0/280` note counter) and **Recommended Series** tab on `/shared` | YES | Verified in `ShareSeriesModal.test.tsx`, `SharedWithMeView.test.tsx` (`UT-05`), and `user-series-sharing-inbox.spec.ts` (`E2E-01`–`E2E-04`). |

## Verified tasks

| Task | Status | Notes |
| ---- | ------ | ----- |
| 1.0 Database migration for series shares with active deduplication index | COMPLETE | Committed (`7ddf9d7`), subtasks & `IT-01` checked. |
| 2.0 Backend series-share types, i18n messages, and validation | COMPLETE | Committed (`6aa6279`), subtasks & `UT-01` checked. |
| 3.0 Backend series-share repository, cleanup hook, service, and HTTP routes | COMPLETE | Committed (`b61b156`), subtasks, `UT-02`, `IT-02`–`IT-03` checked. |
| 4.0 Frontend series-share types, API client, i18n, unread summary context, hooks, and header badge | COMPLETE | Committed (`5a1c3fa`), subtasks, `UT-03` & `UT-04` checked. |
| 5.0 Frontend ShareSeriesModal on /series/:id and Recommended Series tab on /shared | COMPLETE | Committed (`e970173`), subtasks & `UT-05` checked. |
| 6.0 Playwright E2E tests for direct series sharing and recommended series inbox | COMPLETE | Committed (`7cd7bf3`), subtasks & `E2E-01`–`E2E-04` checked. |

## Tests

- Total tests: Backend `82` test files, Frontend `68` test files, Playwright E2E `2` feature tests (`user-series-sharing-inbox.spec.ts`)
- Passing: `82/82` backend files, `68/68` frontend files, `2/2` Playwright E2E tests (`12.4s`)
- Failing: `0`
- Coverage: >= 80% global thresholds met in both `backend/` and `frontend/` (enforced by `vitest run --coverage`)

## Issues found

| Severity | File | Line | Description | Suggestion |
| -------- | ---- | ---- | ----------- | ---------- |
| Low | `backend/src/i18n/enMessages.ts` | 91–102 | Exceeded 100-line file limit (`102` lines). | Fixed: grouped spread imports cleanly (`99` lines). |
| Medium | `frontend/src/components/series/ShareSeriesModal.tsx` | 50–99 | Main component exceeded 30-line limit. | Fixed: extracted `ShareSeriesModalContent.tsx` (`ShareSeriesModal.tsx` now `44` lines, each component <= 30 lines). |
| Medium | `frontend/src/hooks/useSeriesShareInbox.ts` | 12–78 | Hook exceeded 30-line function limit and contained blank lines inside body. | Fixed: extracted `useInboxMutations` helper and removed blank lines inside functions (`66` lines). |

## Strengths

- Zero-fan-out PostgreSQL inbox queries with live `watchlist_items` join keep inbox loads fast and resilient.
- Partial unique index (`WHERE dismissed_at IS NULL`) guarantees anti-spam active deduplication at the database level while allowing re-recommendations after dismissal.
- Seamless integration across all 5 deliveries (Profiles, Friendships, Circles, Shared Lists, and Direct Series Sharing Inbox).

## Recommendations

- All 5 deliveries of the **User Profiles, Friendships & Sharing Roadmap** are complete, QA-approved, and code-review-approved; the branch `feat/user-profile-and-share` is ready for a PR to `main` after committing this code review.

## Conclusion

Code review for `prd-series-sharing-inbox` (Delivery 5) is **APPROVED**. All rule compliance findings were fixed and revalidated across backend, frontend, and Playwright E2E suites with zero failures and >= 80% coverage.
