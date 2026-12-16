# Code review report - User Profile & Granular Privacy Controls

## Summary

- Date: 2026-12-11
- Branch: `feat/user-profile-and-share`
- Status: **APPROVED**

## Rule compliance

| Rule | Status | Notes |
| ---- | ------ | ----- |
| `.agents/rules/code-standards.md` | OK | Every `.ts`/`.tsx` file in Delivery 1 (`backend/`, `frontend/`, `e2e/`) verified ≤ 100 lines and every function/component/test callback ≤ 30 lines after refactoring oversized frontend components/hooks (`ProfileEditModal`, `ProfileIdentityFields`, `UserProfileView`, `useUserProfile`, `ProfileHeaderCard`, `ProfileSubscriptionsCard`) and splitting oversized test files/callbacks (`UserProfileView.test.tsx`, `userProfileRoutes.test.ts`, `user-profile-privacy.spec.ts`). Zero unnecessary comments, zero blank lines inside functions, ≤ 3 parameters per function, named constants for limits/patterns/statuses, and zero secrets in code. |
| `.agents/rules/javascript-typescript.md` | OK | `const` by default, strict `===`/`!==`, zero `any`, explicit types and `Promise<T>` return types, immutable state/collection updates, simple ternaries only, `unknown` error handling, and clean `eslint` + `tsc -b` + `tsc` runs. |
| `.agents/rules/node.md` | OK | Exclusively non-blocking `async/await` PostgreSQL I/O, centralized JSON `logger` logging only non-PII (`userId`, `updatedFields`), unidirectional imports (`routes → services → data`, shared `types/`), zero circular dependencies, and separate `package-lock.json` files preserved. |
| `.agents/rules/folder-structure.md` | OK | Strict `backend/`, `frontend/`, and `e2e/` separation (no root `package.json`); backend follows `routes → services → data`; frontend follows `views → components/hooks → services`; unit/integration tests co-located in `src/` and Playwright E2E specs under `e2e/`. |
| `.agents/rules/tests.md` | OK | All code covered above the 80% threshold (Backend: 94.99% Stmts / 84.33% Branch / 98.19% Funcs / 97.42% Lines; Frontend: 92.30% Stmts / 85.42% Branch / 90.15% Funcs / 95.21% Lines). Strengthened `IT-04` to explicitly assert inactive subscription exclusion, non-billing projection, and `updatedAt` omission. |
| `.agents/skills/react/SKILL.md` | OK | All React components strictly ≤ 30 lines with single responsibility, explicit props (no prop spreading), API access encapsulated in `services/userProfileApi.ts` and `hooks/useUserProfile.ts` / `hooks/useProfileEditForm.ts`, semantic HTML + WCAG 2.1 Level AA ARIA attributes, and Cyber-Neon Tailwind tokens. |

## TechSpec alignment

| Technical decision | Implemented | Notes |
| ------------------ | ----------- | ----- |
| Reversible `1764900000000_user-profiles.ts` migration with `ON DELETE CASCADE`, `CHECK` constraints, privacy-first defaults, and backfill | YES | Verified via `IT-01` (`up` / `down` / re-`up` and PostgreSQL `23514` constraint assertions). |
| Automatic default profile initialization in `seedInitialAdmin` and `UserRepository.createWithPrimaryLists` + `resetTestDatabase` cleanup | YES | `ensureUserProfileForUser` wired transactionally in both paths and covered by `IT-02`. |
| Dedicated `GET /api/profile`, `PATCH /api/profile`, and `GET /api/profiles/:username` (all `requireAuth`) | YES | Avoids `/api/profiles/me` username collision; `PATCH /api/profile` mutates strictly `req.auth!.user.id`. |
| Injectable `ViewerRelationshipResolver` (`owner` \| `friend` \| `authenticated` \| `blocked`) & server-side `PublicUserProfile` filtering | YES | Forward-compatible for Delivery 2 (`prd-user-friendships`); skips `getWatchingStats` and `listActiveSubscriptions` when hidden (`UT-03`). |
| Minimal non-billing `ProfileSubscriptionItem` projection & zero leakage of `email`, `visibility`, `updatedAt`, or hidden fields | YES | SQL selects only service identity fields for `status = 'active'`; verified in `UT-02`, `IT-04`, and `E2E-02`. |
| Indistinguishable `404 profile.notFound` for missing, inactive (`isActive = false`), and blocked accounts | YES | Verified byte-for-byte identical `404` responses in `UT-03`, `IT-04`, and `E2E-03`. |
| Protected `/u/:username` route (`UserProfileView`), `ProfileEditModal`, `AccountMenu` **My Profile** link, and `en`/`pt-BR` localization | YES | Includes `actionSlot` on `ProfileHeaderCard` for Delivery 2 friendship buttons and full bilingual/responsive coverage. |

## Verified tasks

| Task | Status | Notes |
| ---- | ------ | ----- |
| 1.0 Database migration, backfill, and automatic profile initialization | COMPLETE | All subtasks (`1.1`–`1.4`), `AC-02`, and `IT-01`–`IT-02` verified. |
| 2.0 Backend profile types, i18n messages, validation, and visibility filtering | COMPLETE | All subtasks (`2.1`–`2.4`), `AC-03`–`AC-05`, and `UT-01`–`UT-02` verified. |
| 3.0 Backend profile repository, service, and authenticated HTTP routes | COMPLETE | All subtasks (`3.1`–`3.5`), `AC-01`–`AC-06`, `UT-03`, and `IT-03`–`IT-04` verified. |
| 4.0 Frontend profile types, API client, i18n dictionaries, utils, and hook | COMPLETE | All subtasks (`4.1`–`4.5`), `AC-01`/`AC-03`/`AC-05`/`AC-07`, and `UT-04`–`UT-05` verified. |
| 5.0 Frontend profile view, privacy edit modal, and header navigation | COMPLETE | All subtasks (`5.1`–`5.5`), `AC-01`–`AC-07`, and `UT-06`–`UT-07` verified. |
| 6.0 Playwright E2E tests for user profile and granular privacy | COMPLETE | All subtasks (`6.1`–`6.3`), `AC-01`–`AC-07`, and `E2E-01`–`E2E-04` verified. |

## Tests

- Total tests: **331** (`192` backend unit/integration + `135` frontend unit/component + `4` feature Playwright E2E tests)
- Passing: **331**
- Failing: **0**
- Coverage (target ≥ 80%):
  - **Backend (`cd backend && npm test && npm run build`):** **94.99% Statements / 84.33% Branches / 98.19% Functions / 97.42% Lines** (`66/66` files, `192/192` tests, `tsc` clean).
  - **Frontend (`cd frontend && npm test && npm run lint && npm run typecheck && npm run build`):** **92.30% Statements / 85.42% Branches / 90.15% Functions / 95.21% Lines** (`56/56` files, `135/135` tests, ESLint/tsc/Vite build clean).
  - **Playwright E2E (`cd e2e && npx playwright test user-profile-privacy.spec.ts`):** **4/4 passed** (12.3s).

## Issues found

All issues identified during code review were fixed and revalidated before approval:

| Severity | File | Line | Description | Suggestion / Resolution |
| -------- | ---- | ---- | ----------- | ----------------------- |
| Medium | `frontend/src/components/profile/ProfileEditModal.tsx` | 20–88 | `ProfileEditModal` component was 69 lines (exceeded the 30-line component/function limit). | **Fixed:** Extracted form state, validation, scroll-to-alert, and submit handling into `frontend/src/hooks/useProfileEditForm.ts` and header/footer subcomponents (`ProfileEditModal` now 22 lines). |
| Medium | `frontend/src/components/profile/ProfileIdentityFields.tsx` | 41–88 | `ProfileIdentityFields` component was 48 lines (exceeded 30-line limit). | **Fixed:** Extracted `ProfileAvatarColorPicker.tsx` and `IdentityFieldHeader` (`ProfileIdentityFields` now 28 lines). |
| Medium | `frontend/src/views/UserProfileView.tsx` | 13–66 | `UserProfileView` was 54 lines and contained blank lines inside the function body. | **Fixed:** Extracted `ProfileNotFoundState`, `ProfileErrorState`, and `ProfilePrivateNotice` into `ProfileStatusStates.tsx` and removed internal blank lines (`UserProfileView` now 23 lines). |
| Medium | `frontend/src/hooks/useUserProfile.ts` | 19–65 | `useUserProfile` was 47 lines with 4 internal blank lines and a hardcoded English error fallback (`'Failed to load profile.'`). | **Fixed:** Extracted `fetchUserProfileIntoState` helper, removed internal blank lines (`useUserProfile` now 26 lines), and delegated empty error fallback to localized `t('genericError')`. |
| Medium | `frontend/src/components/profile/ProfileHeaderCard.tsx` | 65–100 | `ProfileHeaderCard` was 36 lines (exceeded 30-line limit). | **Fixed:** Extracted `ProfileBioSection` subcomponent (`ProfileHeaderCard` now 28 lines, file 100 lines). |
| Medium | `frontend/src/components/profile/ProfileSubscriptionsCard.tsx` | 12–48 | `ProfileSubscriptionsCard` was 37 lines (exceeded 30-line limit). | **Fixed:** Extracted `ProfileSubscriptionRow` subcomponent (`ProfileSubscriptionsCard` now 21 lines). |
| Medium | `backend/src/routes/userProfileRoutes.test.ts` | 59–98 | `IT-04` callback was 40 lines (> 30 lines) and did not explicitly test inactive subscription exclusion or billing-field / `updatedAt` omission. | **Fixed:** Extracted `seedAliceActivity` helper, split `IT-04` into two focused tests (≤ 25 lines each, file 94 lines), and asserted inactive subscription exclusion, strict non-billing object equality, and `updatedAt === undefined`. |
| Low | `frontend/src/views/UserProfileView.test.tsx` | 1–106 | File exceeded the 100-line limit (106 lines). | **Fixed:** Hoisted `PRIVATE_PUBLIC_PROFILE` fixture and compacted setup to 94 lines while preserving all assertions and QA regression checks. |
| Low | `e2e/user-profile-privacy.spec.ts` | 26–56 | `E2E-02` callback was 31 lines (1 line over 30). | **Fixed:** Extracted `assertFilteredProfileApiPayload` into `e2e/helpers/userProfileHelper.ts` (including `updatedAt === undefined` check; `E2E-02` now 24 lines). |

## Strengths

- Clean security and anti-leakage architecture: strict `requireAuth` boundary, server-side `PublicUserProfile` construction that omits `email`, `visibility`, and `updatedAt`, conditional SQL querying for `stats` and `subscriptions`, and indistinguishable `404` responses across nonexistent, inactive, and blocked accounts.
- Thoughtful forward-compatibility hooks (`ViewerRelationshipResolver` on the backend and `actionSlot` on `ProfileHeaderCard`) that allow Delivery 2 (`prd-user-friendships`) to plug in with minimal churn.
- Strong bilingual (`en`/`pt-BR`) parity, WCAG 2.1 Level AA modal/form accessibility, and comprehensive multi-layer test coverage well above the 80% requirement.

## Recommendations

- When Delivery 2 (`prd-user-friendships`) introduces the database-backed `ViewerRelationshipResolver`, add an integration test in `userProfileRoutes.test.ts` verifying live `friends` visibility and `blocked` `404` resolution end-to-end.
- Consider adding a dedicated `useProfileEditForm.test.tsx` unit test if Delivery 2+ adds extra interactive fields to the profile editor (currently covered end-to-end through `UserProfileView.test.tsx`).

## Conclusion

**Code Review Verdict: APPROVED.** All 9 compliance and test-granularity issues found during review were resolved and revalidated across backend (`192/192` tests, `94.99%` statements, `tsc` build), frontend (`135/135` tests, `92.30%` statements, ESLint, `tsc -b`, Vite build), and Playwright E2E (`4/4` tests). No background processes or isolated servers remain running. Delivery 1 (`prd-user-profile-privacy`) is ready for commit.
