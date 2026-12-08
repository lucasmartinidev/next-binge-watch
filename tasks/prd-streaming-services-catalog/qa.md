# QA report - Admin Streaming Services Catalog

Browser-tool evidence saved in `tasks/prd-streaming-services-catalog/evidences/`.

## Summary

- Date: 2026-12-08
- Status: APPROVED
- Total acceptance criteria: 8
- Acceptance criteria met: 8
- Bugs found: 1 (fixed and revalidated)

## Verified acceptance criteria

| ID    | Acceptance criterion                                                                                                            | Test cases                               | Status | Evidence |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------ | -------- |
| AC-01 | Seeded Brazilian services (`Apple TV+`, `Disney+`, `Globoplay`, `Max`, `Netflix`, `Prime Video`) active with UUIDs and `["BR"]` | IT-01, IT-08, E2E-01, Live QA            | PASS   | [streaming-catalog-desktop-populated.png](evidences/streaming-catalog-desktop-populated.png) |
| AC-02 | Admin creates service with default `BR`; duplicate CI name, unsafe/invalid URLs, blank name, and invalid country codes rejected | UT-01–UT-03, UT-05, UT-09, UT-11, IT-02, IT-08, E2E-02 | PASS | [streaming-catalog-modal-validation-error.png](evidences/streaming-catalog-modal-validation-error.png) |
| AC-03 | Admin edits name, website URL, optional `logoUrl` (including clearing), and ISO-2 countries with reload persistence and 409 check | UT-01–UT-03, UT-06, UT-09, UT-11, IT-03, E2E-02 | PASS | Automated suites (`streamingServiceRoutes.test.ts`, `streaming-services-catalog.spec.ts`) & Live QA |
| AC-04 | Admin toggles deactivate/reactivate; inactive rows remain in admin list with status filter and reload on reactivation           | UT-04, UT-06, UT-08, UT-09, UT-11, IT-04, IT-07, E2E-03 | PASS | [streaming-catalog-empty-filter.png](evidences/streaming-catalog-empty-filter.png) |
| AC-05 | Unused services delete after confirmation dialog; FK-referenced services return 409 `streamingServices.inUse` suggesting deactivation | UT-07, UT-09, UT-12, IT-05, E2E-03       | PASS   | `streamingServiceRoutes.test.ts` (`IT-05`) & `AdminStreamingServicesView.test.tsx` (`UT-12`) |
| AC-06 | `GET /api/streaming-services` returns only active services with expected DTO fields and excludes deactivated entries              | UT-08, UT-09, IT-01, IT-04, IT-06, E2E-03 | PASS  | Live `GET http://localhost:3052/api/streaming-services` check & `streamingServiceRoutes.test.ts` |
| AC-07 | Non-`ADMIN` (`USER`) sees no admin link and receives access-denied UI (`401`/`403` at API) and unauthenticated redirects to Login  | UT-11/RBAC, IT-06, E2E-01, Live QA       | PASS   | [streaming-catalog-access-denied.png](evidences/streaming-catalog-access-denied.png) |
| AC-08 | Bilingual `en`/`pt-BR` localization, monogram fallback logos, WCAG 2.1 AA a11y, and zero overflow on `1280px+` and `375px`      | UT-10, UT-11, UT-12, IT-02, E2E-04       | PASS   | [streaming-catalog-ptbr.png](evidences/streaming-catalog-ptbr.png), [streaming-catalog-mobile-375.png](evidences/streaming-catalog-mobile-375.png) |

## Executed E2E tests

| ID      | Flow | Result | Notes |
| ------- | ---- | ------ | ----- |
| E2E-01  | Admin sees 6 seeded Brazilian services; `USER` denied access and nav link hidden | PASS | Executed via Playwright (`e2e/streaming-services-catalog.spec.ts`) and live Chromium QA |
| E2E-02  | Create `Viki Rakuten`, reject `viki rakuten` conflict, edit name, verify reload persistence | PASS | Executed in Playwright and live Chromium UI (with broken `logoUrl` fallback & clear) |
| E2E-03  | Deactivate, filter `Inactive`, confirm public API exclusion, reactivate, delete via ConfirmDialog | PASS | Confirmed `GET /api/streaming-services` omitted deactivated record and included after reactivation |
| E2E-04  | Toggle `pt-BR`/`en`, `Escape` dismisses modals, `1280x720` and `375x812` zero overflow | PASS | `scrollWidth === innerWidth` (`1280 === 1280` desktop, `375 === 375` mobile) |
| E2E-Reg | Full Playwright E2E suite (`cd e2e && npx playwright test`) | PASS | 24/24 Playwright tests passed in 50.4s after final QA fix |

> **Browser tool note:** The `chrome_devtools` MCP browser subagent could not attach because host Google Chrome did not have `DevToolsActivePort` active. Live interactive browser QA, DOM/a11y audits, and visual evidence captures were executed in headless Chromium via the repository's Playwright package against the isolated QA servers (`http://localhost:5182` frontend / `http://localhost:3052` backend / `TEST_DATABASE_URL` PostgreSQL 18.7).

## Automated tests and coverage

| Layer            | ID           | Result | Validation/command | Notes |
| ---------------- | ------------ | ------ | ------------------ | ----- |
| Backend Unit     | UT-01–UT-08  | PASS   | `cd backend && npm test` | `streamingServiceValidation.test.ts` (7 tests) & `streamingServiceService.test.ts` (4 tests) |
| Backend Int      | IT-01–IT-08  | PASS   | `cd backend && npm test` | `migrationStreamingServices.test.ts` (3 tests) & `streamingServiceRoutes.test.ts` (3 tests) against `TEST_DATABASE_URL` |
| Backend Build    | Build        | PASS   | `cd backend && npm run build` | `tsc` exited with code 0; full backend suite: 42 files / 122 tests passed |
| Frontend Unit    | UT-09–UT-12  | PASS   | `cd frontend && npm test` | `streamingServiceApi.test.ts` (3 tests), `StreamingServiceLogo.test.tsx` (2 tests), `AdminStreamingServicesView.test.tsx` (3 tests) |
| Frontend Checks  | Lint/Types/Build | PASS | `cd frontend && npm run lint && npm run typecheck && npm run build` | ESLint 0 warnings/errors, `tsc -b` 0 errors, Vite production bundle built |
| E2E Suite        | E2E-01–E2E-04 + Reg | PASS | `cd e2e && npx playwright test` | 24/24 specs passed in 50.4s |

- Backend Coverage: **94.18% statements / 82.49% branches / 96.79% functions / 96.76% lines** (target ≥ 80% — **PASS**).
- Frontend Coverage: **91.47% statements / 83.22% branches / 89.29% functions / 94.52% lines** across 33 files / 84 tests (target ≥ 80% — **PASS**).

## Accessibility

Checked across populated desktop (`1280x720`, `en` & `pt-BR`), modal validation/error state, empty filter state, access-denied view, and mobile (`375x812`) in headless Chromium:

- [x] Keyboard navigation (`Tab`, `Enter`, `Esc`) — `Escape` cleanly closed both Create/Edit modal and `ConfirmDialog`; `Tab` moves focus cleanly across interactive controls.
- [x] Interactive elements have descriptive labels — `0/25` unlabeled buttons and `0/14` unlabeled links across populated views; external links include `target="_blank" rel="noopener noreferrer"`.
- [x] Images have appropriate alternative text (`alt`) — `6/6` logo thumbnails/monogram badges expose accessible labels (`0` unlabeled, `0` broken image frames on fallback).
- [x] Adequate color contrast — Cyber-Neon surface, status pills (`Active`/`Inactive`), `BR` badges, and `role="alert"` banners verified visually in screenshots.
- [x] Forms have labels associated with fields — `0` unlabeled form inputs on both filter bar and create/edit modal.
- [x] Error messages are clear and accessible — Inline validation and API errors (`409` duplicate name / `409` in-use conflict) announce via `role="alert"` and `aria-describedby`.
- [x] Fonts have an appropriate size — `body` computed font size `16px` and `h1` `24px` (`20px` on access-denied panel) verified across desktop and mobile.

## Bugs found and fixed

| ID     | Description | Severity | Status | Fix | Regression test | Evidence |
| ------ | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | Desktop table column headers (`COUNTRIES`, `STATUS`, `ACTIONS`) misaligned from rows due to independent `auto` CSS grid tracks, and narrow `264px` actions track wrapped the `Excluir` button onto a second line in `pt-BR`; header nav switcher also wrapped onto an orphan second line in `en`. | Medium | Fixed | Shared `STREAMING_TABLE_COLUMNS` CSS grid tracks (`md:grid-cols-[44px_minmax(0,1fr)_minmax(0,1.25fr)_84px_76px_280px]`) cleanly between `StreamingServiceTable` and `StreamingServiceRow` without `hidden`+`grid` conflict, and tightened `AccountMenu` spacing. | Added shared `GRID_TRACKS` & `hidden md:grid` assertions in `frontend/src/views/AdminStreamingServicesView.test.tsx`. | [streaming-catalog-desktop-populated.png](evidences/streaming-catalog-desktop-populated.png), [streaming-catalog-ptbr.png](evidences/streaming-catalog-ptbr.png) |

## Conclusion

QA is **APPROVED**. All 8 acceptance criteria (`AC-01`–`AC-08`) and all TechSpec test cases (`UT-01`–`UT-12`, `IT-01`–`IT-08`, `E2E-01`–`E2E-04`) passed after fixing BUG-01, with coverage exceeding the 80% minimum across both backend (`94.18%` stmts) and frontend (`91.47%` stmts) and all 24 Playwright E2E specs green. All QA daemons (`3052` and `5182`) were terminated and ports verified released.
