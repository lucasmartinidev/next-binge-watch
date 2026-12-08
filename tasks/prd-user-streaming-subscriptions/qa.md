# QA report - User Streaming Subscriptions

Browser-tool evidence saved in `tasks/prd-user-streaming-subscriptions/evidences/`.

## Summary

- Date: 2026-12-08
- Status: APPROVED
- Total acceptance criteria: 8
- Acceptance criteria met: 8
- Bugs found: 2 (both fixed and revalidated)

## Verified acceptance criteria

| ID    | Acceptance criterion                                                                                                                               | Test cases                                                 | Status | Evidence |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------ | -------- |
| AC-01 | Authenticated user creates active subscription (`Netflix`, non-future `startDate`, `monthly`, optional `price`/`notes`, `BRL` default); invalid/future/inactive service rejected | UT-01–UT-03, UT-05, UT-10, UT-12, IT-01, IT-08, E2E-01     | PASS   | [subscriptions-desktop-populated-en.png](evidences/subscriptions-desktop-populated-en.png) |
| AC-02 | Providing valid `startDate` and `endDate` (`<= today`, `endDate >= startDate`) creates directly as `inactive` history; inverted/future rejected     | UT-01–UT-03, UT-05, UT-12, IT-01, IT-08, E2E-01            | PASS   | [subscriptions-desktop-populated-en.png](evidences/subscriptions-desktop-populated-en.png) |
| AC-03 | Inactivating active contract requires valid `endDate` (`>= startDate`, `<= today`); rejects missing/invalid/future/earlier dates; persists `inactive` | UT-02, UT-08, UT-10, UT-12, IT-02, E2E-02                  | PASS   | [subscriptions-inactivate-modal.png](evidences/subscriptions-inactivate-modal.png) |
| AC-04 | Duplicate active contract for same service rejected (`409`); clearing `endDate` (reactivation) rejected (`400`); new active contract after inactivation preserves history | UT-06, UT-07, UT-12, IT-03, IT-08, E2E-02                  | PASS   | [subscriptions-modal-validation-error.png](evidences/subscriptions-modal-validation-error.png), [subscriptions-catalog-inactive-ptbr.png](evidences/subscriptions-catalog-inactive-ptbr.png) |
| AC-05 | User edits `startDate`, `renewalPeriod`, `price`, `notes` (and `endDate` when inactive) with reload persistence, and permanently deletes after ConfirmDialog | UT-07, UT-09, UT-10, UT-12, IT-04, E2E-03                  | PASS   | Automated suites (`subscriptionRoutes.test.ts`, `user-streaming-subscriptions.spec.ts`) & Live QA |
| AC-06 | Summary displays `3` active subscriptions and `R$ 75,90` (`R$ 55,90` monthly + `R$ 240,00/12` yearly), excluding inactive (`R$ 39,90`) and noting unpriced plans | UT-04, UT-11, IT-05, E2E-01                                | PASS   | [subscriptions-desktop-populated-en.png](evidences/subscriptions-desktop-populated-en.png), [subscriptions-catalog-inactive-ptbr.png](evidences/subscriptions-catalog-inactive-ptbr.png) |
| AC-07 | Admin-deactivated service (`Disney+`) stays visible with `Catalog inactive` pill, editable/inactivatable/deletable on existing contract, hidden in Add selector, and blocks `DELETE` (`409`) | UT-08, UT-12, IT-06, E2E-03                                | PASS   | [subscriptions-catalog-inactive-ptbr.png](evidences/subscriptions-catalog-inactive-ptbr.png) |
| AC-08 | Unauthenticated `/subscriptions` redirects to `/login` (`401` API); `User B` isolated (`0` records, `404` on `User A` ID); bilingual `en`/`pt-BR` and zero overflow on `1280px+` and `375px` | UT-09, UT-11, IT-07, E2E-04, Live QA                       | PASS   | [subscriptions-empty-state.png](evidences/subscriptions-empty-state.png), [subscriptions-mobile-375.png](evidences/subscriptions-mobile-375.png) |

## Executed E2E tests

| ID      | Flow | Result | Notes |
| ------- | ---- | ------ | ----- |
| E2E-01  | Create active monthly (`R$ 55,90`), active yearly (`R$ 240,00`), unpriced active, and historical inactive (`R$ 39,90`); verify `R$ 75,90`, unpriced count, and `Active`/`Inactive`/`All` tabs | PASS | Executed via Playwright (`e2e/user-streaming-subscriptions.spec.ts`) and live Chromium QA (`:5182`/`:3052`) |
| E2E-02  | Attempt duplicate active `Netflix` (rejected with `409` alert), inactivate with `endDate`, re-subscribe preserving both historical and active contracts | PASS | Verified `409` inline alert, `27 / 500` notes counter, `Escape` dismissal, and `Edit Netflix` count `= 2` |
| E2E-03  | Edit `notes`/`price` with reload persistence; deactivate `Disney+` in Admin catalog; verify `Catalog inactive` badge, omission from Add dropdown, and permanent deletion via `ConfirmDialog` | PASS | Restored `Disney+` active flag after verification |
| E2E-04  | Unauthenticated redirect to `/login` (`401` API), multi-user isolation (`User A` vs `sub-e2e-viewer`), `pt-BR`/`en` switch, and `1280×720` / `375×812` zero overflow | PASS | `scrollWidth === innerWidth` (`1280 === 1280` desktop, `375 === 375` mobile) |
| E2E-Reg | Full Playwright E2E regression suite (`cd e2e && npx playwright test`) | PASS | 28/28 Playwright tests passed in 56.2s after fixing BUG-01 and BUG-02 |

> **Browser tool note:** Live interactive Chromium QA, DOM/accessibility audits, and full-page/modal screenshots were executed via headless Chromium (`e2e/node_modules/playwright/index.mjs`) against isolated QA servers (`http://localhost:5182` frontend / `http://localhost:3052` backend / `TEST_DATABASE_URL` PostgreSQL 18.7), with zero uncaught page errors and zero HTTP `5xx` responses.

## Automated tests and coverage

| Layer            | ID                   | Result | Validation/command                                                                 | Notes |
| ---------------- | -------------------- | ------ | ---------------------------------------------------------------------------------- | ----- |
| Backend Unit     | UT-01–UT-09          | PASS   | `cd backend && npm test`                                                           | `calendarDate.test.ts` (3), `subscriptionValidation.test.ts` (4), `subscriptionSummary.test.ts` (3), `subscriptionService.test.ts` (2) |
| Backend Int      | IT-01–IT-08          | PASS   | `cd backend && npm test`                                                           | `migrationSubscriptions.test.ts` (3), `subscriptionRoutes.test.ts` (2), `subscriptionAccessRoutes.test.ts` (2) against `TEST_DATABASE_URL` |
| Backend Build    | Build                | PASS   | `cd backend && npm run build`                                                      | `tsc` exit 0; full backend suite: 49 files / 141 tests passed |
| Frontend Unit    | UT-10–UT-12          | PASS   | `cd frontend && npm test`                                                          | `subscriptionApi.test.ts` (2), `SubscriptionSummaryCard.test.tsx` (2), `SubscriptionModal.test.tsx` (2), `SubscriptionsView.test.tsx` (2) |
| Frontend Checks  | Lint/Types/Build     | PASS   | `cd frontend && npm run lint && npm run typecheck && npm run build`                | ESLint 0 errors, `tsc -b` 0 errors, Vite production bundle built; full frontend suite: 38 files / 92 tests passed |
| E2E Suite        | E2E-01–E2E-04 + Reg  | PASS   | `cd e2e && npx playwright test`                                                    | 28/28 Playwright tests passed in 56.2s |

- Backend Coverage: **94.69% statements / 83.08% branches / 97.38% functions / 97.13% lines** (target ≥ 80% — **PASS**).
- Frontend Coverage: **91.36% statements / 83.05% branches / 89.76% functions / 94.80% lines** (`components/subscriptions/`: **90.80% stmts / 97.94% lines**; target ≥ 80% — **PASS**).

## Accessibility

Checked across empty state, populated desktop (`1280×720`, `en` & `pt-BR`), Add/Edit modal with error alert, Inactivate modal with date-range error, Delete confirmation dialog, and mobile (`375×812`) in headless Chromium:

- [x] Keyboard navigation (`Tab`, `Enter`, `Esc`) — `Escape` cleanly dismissed Add/Edit modal, Inactivate modal, and `ConfirmDialog`; `role="tablist"` / `role="tab"` (`aria-selected`) and buttons retain visible focus rings.
- [x] Interactive elements have descriptive labels — `0` unlabeled buttons (`0/20`) and `0` unlabeled links (`0/14`) across all audited states; card action buttons expose service-specific accessible labels (`Edit Netflix`, `Inactivate Netflix`, `Delete Netflix`); external links use `target="_blank" rel="noopener noreferrer"`.
- [x] Images have appropriate alternative text (`alt`) — `StreamingServiceLogo` renders accessible monogram fallbacks / alt labels with `0` missing alt or broken image frames.
- [x] Adequate color contrast — Cyber-Neon surfaces, status pills (`Active`/`Ativa`, `Inactive`/`Inativa`, `Catalog inactive`/`Inativo no catálogo`), primary cyan CTA, amber Inactivate button, and rose `role="alert"` banners verified visually in screenshots.
- [x] Forms have labels associated with fields — `0` unlabeled inputs (`0/6` in Add/Edit modal, `0/1` in Inactivate modal).
- [x] Error messages are clear and accessible — Client-side date/service validation and server `409` conflict alerts announce via `role="alert"` and `aria-describedby` + `aria-invalid="true"`.
- [x] Fonts have an appropriate size — `body` computed font size `16px` and `h1` `24px` verified across desktop and mobile.

## Bugs found and fixed

| ID     | Description | Severity | Status | Fix | Regression test | Evidence |
| ------ | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | At `1280×720`, displaying the `role="alert"` error banner inside `SubscriptionModal` pushed the `Cancel` / `Create Subscription` action buttons past the `max-h-[90vh]` container bottom, clipping the submit buttons. | Medium | Fixed | Placed `End date` and `Price (BRL, optional)` side-by-side in a responsive `sm:grid-cols-2` row inside `SubscriptionFormFields.tsx`, reduced `Notes` textarea to `rows={2}`, and tightened modal padding/spacing (`p-5 space-y-3`) so the entire form plus error banner fits comfortably inside `1280×720`. | Added `subscription-end-price-row` (`sm:grid-cols-2`) and `rows="2"` assertions in `frontend/src/components/subscriptions/SubscriptionModal.test.tsx`. | [subscriptions-modal-validation-error.png](evidences/subscriptions-modal-validation-error.png) |
| BUG-02 | Adding the `Subscriptions` / `Assinaturas` link to `Header.tsx` caused the `EN \| PT-BR` language switcher to wrap onto a lonely 3rd orphan row on `1280×720` in `pt-BR` (expanding sticky header height to `163px` on desktop and `351px` on `375px` mobile). | Medium | Fixed | Structured `Header.tsx` into a clean primary row (`Brand + PrimaryLinks + LanguageSwitcher`) and a dedicated right-aligned authenticated utility bar (`AccountMenu`) separated by a subtle hairline border, and scoped `sticky` to `md:sticky md:top-0` (reducing desktop header height from `163px` to `124px` with zero orphan wrapping). | Added `header-primary-row` and `header-account-row` layout assertions for authenticated and unauthenticated states in `frontend/src/components/subscriptions/SubscriptionSummaryCard.test.tsx`. | [subscriptions-desktop-populated-en.png](evidences/subscriptions-desktop-populated-en.png), [subscriptions-catalog-inactive-ptbr.png](evidences/subscriptions-catalog-inactive-ptbr.png), [subscriptions-mobile-375.png](evidences/subscriptions-mobile-375.png) |

## Conclusion

QA is **APPROVED**. All 8 acceptance criteria (`AC-01`–`AC-08`) and all TechSpec test cases (`UT-01`–`UT-12`, `IT-01`–`IT-08`, `E2E-01`–`E2E-04`) passed after fixing and revalidating `BUG-01` and `BUG-02`, with coverage above 80% across backend (`94.69%` stmts) and frontend (`91.36%` stmts) and all 28 Playwright E2E tests green. Both isolated QA servers (`3052` and `5182`) were terminated cleanly and ports confirmed released.
