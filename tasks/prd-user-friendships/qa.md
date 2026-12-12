# QA report - User Friendships, Exact-Username Invites, and User Blocking (`prd-user-friendships`)

Browser-tool evidence is saved in `tasks/prd-user-friendships/evidences/`.

## Summary

- Date: 2026-12-12
- Status: **APPROVED**
- Total acceptance criteria: 7
- Acceptance criteria met: 7
- Bugs found: 0

## Verified acceptance criteria

| ID | Acceptance criterion | Test cases | Status | Evidence |
| -- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Exact case-insensitive username lookup (with/without `@`) returns privacy-filtered preview; partial, nonexistent, or inactive usernames return generic `404` "User not found" | UT-01, UT-02, IT-02, E2E-01 | PASS | [ac01-exact-lookup.png](evidences/ac01-exact-lookup.png) |
| AC-02 | Sending friend invite with optional `<= 200`-char message updates Sent/Incoming lists and recipient badge; duplicates, self-invites, and >200-char notes rejected; cancel/decline deletes pending request and decrements badge | UT-01, UT-02, UT-06, IT-01, IT-03, E2E-01 | PASS | [ac06-incoming-request-badge.png](evidences/ac06-incoming-request-badge.png) |
| AC-03 | Accepting a friend request creates mutual friendship atomically and immediately unlocks `friends`-only profile sections on `/u/:username` while keeping `private` fields and `email` hidden | UT-03, IT-03, E2E-02 | PASS | [ac03-friend-profile-visibility.png](evidences/ac03-friend-profile-visibility.png) |
| AC-04 | Confirming **Unfriend** removes mutual friendship from both users and immediately revokes `friends`-only profile visibility | UT-02, UT-06, IT-04, E2E-02 | PASS | [ac03-friend-profile-visibility.png](evidences/ac03-friend-profile-visibility.png) |
| AC-05 | Confirming **Block** removes friendship/pending requests atomically, invokes cleanup hooks, hides blocker with `404` on lookup/profile/invite, shows minimal `blocked_by_me` notice + **Unblock** to blocker, and **Unblock** restores `none` | UT-02, UT-03, IT-01, IT-04, E2E-03 | PASS | [ac05-blocked-profile-notice.png](evidences/ac05-blocked-profile-notice.png) |
| AC-06 | Header **Friends** link displays discreet pending-request badge with accessible label and updates promptly on accept/decline without full page reload or background polling | UT-04, UT-05, IT-03, E2E-01, E2E-02 | PASS | [ac06-incoming-request-badge.png](evidences/ac06-incoming-request-badge.png) |
| AC-07 | Full bilingual (`en` & `pt-BR`) localization and responsive (`1280px` desktop & `375px` mobile) rendering across `/friends` and `/u/:username` with zero horizontal overflow and WCAG 2.1 AA compliance | UT-05, UT-06, E2E-04 | PASS | [ac07-friends-ptbr-desktop.png](evidences/ac07-friends-ptbr-desktop.png), [ac07-friends-ptbr-mobile.png](evidences/ac07-friends-ptbr-mobile.png) |

## Executed E2E tests

| ID | Flow | Result | Notes |
| -- | ---- | ------ | ----- |
| E2E-01 | Exact username lookup (vs partial/inactive), invite note, header badge, decline, and cancel | PASS | Passed in Playwright (`user-friendships.spec.ts`) and live browser QA |
| E2E-02 | Accept friend request activates live `friends`-only profile sections; unfriend revokes access | PASS | Passed in Playwright and live browser QA (`qa-alice` <-> `qa-bob`) |
| E2E-03 | Block removes friendship/requests, enforces `404` isolation on blocked user, and unblock restores `none` | PASS | Passed in Playwright and live browser QA |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375px` mobile & `1280px` desktop) `/friends` hub and `/u/:username` | PASS | Passed in Playwright and live browser QA (zero horizontal overflow) |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend Unit & Integration | UT-01, UT-02, UT-03, IT-01, IT-02, IT-03, IT-04 | PASS | `cd backend && npm test && npm run build` | 70 test files passed (including `migrationFriendships.test.ts`, `friendshipValidation.test.ts`, `friendshipService.test.ts`, `friendshipRoutes.test.ts`, `userProfileVisibility.test.ts`, `userProfileService.test.ts`) |
| Frontend Unit & Component | UT-04, UT-05, UT-06 | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | 58 test files passed (including `friendshipApi.test.ts`, `layoutAndCommon.test.tsx`, `FriendsView.test.tsx`, `UserProfileView.test.tsx`); zero ESLint/TS errors |
| End-to-End Regression | E2E-01..E2E-04 + full suite | PASS | `cd e2e && npx playwright test` | 44/44 Playwright tests passed (zero regressions across all features) |

- Coverage (target `>= 80%`):
  - **Backend:** 94.24% Statements | 82.36% Branches | 96.96% Functions | 96.70% Lines
  - **Frontend:** 90.05% Statements | 83.13% Branches | 86.47% Functions | 93.37% Lines

## Accessibility

- [x] Keyboard navigation (`Tab`, `Enter`, `Esc`): Verified `Escape` closes `FriendInviteModal` and restores focus to the trigger button; `Enter` reopens modal; `ConfirmDialog` uses `role="alertdialog"` with `aria-modal="true"` and focus management.
- [x] Interactive elements have descriptive labels: Header **Friends** link exposes descriptive `aria-label` with pending count; tabs use `role="tablist"`, `role="tab"`, `aria-selected`, and `role="tabpanel"`.
- [x] Images have appropriate alternative text (`alt`): Profile avatars are decorative (`aria-hidden="true"`) paired with visible username/display name text.
- [x] Adequate color contrast: Cyber-Neon tokens maintained across badges, pills, buttons, and alerts.
- [x] Forms have labels associated with fields: `Exact Username`, `Optional note`, `Short Bio`, and visibility selects all have explicit `<label>`/`aria-label` associations.
- [x] Error messages are clear and accessible: Validation and not-found feedback rendered with `role="alert"` / `role="status"` and `aria-invalid`/`aria-describedby`.
- [x] Fonts have an appropriate size: Readable typography and `>= 40px` interactive touch targets across desktop (`1280x720`) and mobile (`375x812`).

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| — | No blocking or functional defects found during QA validation. | — | — | — | — | — |

*Non-blocking polish note:* When `pendingIncomingCount === 1`, the header link `aria-label` uses plural wording (`"Friends (1 pending requests)"`).

## Conclusion

**APPROVED.** All 7 acceptance criteria (`AC-01`–`AC-07`) for `prd-user-friendships` were verified end-to-end across automated unit, integration, and Playwright suites as well as live interactive browser testing against an isolated environment (`http://localhost:3012` / `http://localhost:5182`, shut down cleanly after validation). Coverage exceeds the 80% target on both backend and frontend, with zero regressions and zero unresolved defects.
