# QA report - Personal Series Watch Streamings

Browser-tool evidence saved in `tasks/prd-user-series-watch-streamings/evidences/`.

## Summary

- Date: 2026-12-08
- Status: **APPROVED**
- Total acceptance criteria: 8
- Acceptance criteria met: 8
- Bugs found: 4 (all fixed, covered by regression tests, and visually revalidated)
- Isolated QA environment used (subsequently shut down cleanly):
  - Backend: `http://localhost:3061` (`PORT=3061`, `DATABASE_URL` pointing to isolated `next_binge_watch_test` PostgreSQL 18.7)
  - Frontend: `http://localhost:5191` (`VITE_API_URL=http://localhost:3061`)

## Verified acceptance criteria

| ID    | Acceptance criterion | Test cases | Status | Evidence |
| ----- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Optional streaming on Manage Lists save; atomic `want_to_watch` creation with optional future planned `startedAt` and generated UUID; rejects `finishedAt` on `want_to_watch` | UT-01, UT-04, UT-07, UT-10, IT-01, IT-08, E2E-01 | PASS | [01-series-unauth-prompt.png](evidences/01-series-unauth-prompt.png), [02-series-empty-streamings.png](evidences/02-series-empty-streamings.png), [03-modal-streaming-grouped.png](evidences/03-modal-streaming-grouped.png) |
| AC-02 | `watching` status enforces required non-future `startedAt` and empty `finishedAt` on create/edit with localized errors | UT-02, UT-05, UT-07, UT-10, UT-11, IT-02, IT-08, E2E-02 | PASS | [04-modal-validation-error.png](evidences/04-modal-validation-error.png), [05-series-profile-populated.png](evidences/05-series-profile-populated.png) |
| AC-03 | `watched` status enforces required non-future `startedAt`/`finishedAt` and `finishedAt >= startedAt` on create/edit with localized errors | UT-03, UT-05, UT-07, UT-11, IT-02, IT-08, E2E-02 | PASS | [04-modal-validation-error.png](evidences/04-modal-validation-error.png), [05-series-profile-populated.png](evidences/05-series-profile-populated.png) |
| AC-04 | Multiple personal watch streamings per series on `SeriesProfileView`, distinct UUIDs, `watching -> want_to_watch -> watched` ordering, edit & delete | UT-04, UT-05, UT-06, UT-07, UT-11, IT-03, E2E-02 | PASS | [05-series-profile-populated.png](evidences/05-series-profile-populated.png) |
| AC-05 | Shared streaming badges across Watchlist & custom series lists (`+N` overflow), custom-list removal preserves streamings, full watchlist removal cascades | UT-06, UT-09, UT-12, IT-04, IT-08, E2E-03 | PASS | [06-watchlist-badges-and-filters.png](evidences/06-watchlist-badges-and-filters.png), [08-list-detail-series-filter.png](evidences/08-list-detail-series-filter.png) |
| AC-06 | Active subscriptions from Delivery 2 grouped first under "My Active Subscriptions" ahead of "Other Services", with subscribed badge indicator and full catalog selection | UT-08, UT-09, UT-10, IT-05, E2E-01 | PASS | [03-modal-streaming-grouped.png](evidences/03-modal-streaming-grouped.png), [05-series-profile-populated.png](evidences/05-series-profile-populated.png), [06-watchlist-badges-and-filters.png](evidences/06-watchlist-badges-and-filters.png) |
| AC-07 | Streaming filter on Watchlist & Series List Detail supports `All services`, `My Active Subscriptions`, specific service, and `No Streaming Linked` (hidden on People lists) | UT-08, UT-12, IT-04, E2E-03 | PASS | [06-watchlist-badges-and-filters.png](evidences/06-watchlist-badges-and-filters.png), [07-watchlist-filtered-subscribed.png](evidences/07-watchlist-filtered-subscribed.png), [08-list-detail-series-filter.png](evidences/08-list-detail-series-filter.png), [13-watchlist-filtered-empty.png](evidences/13-watchlist-filtered-empty.png) |
| AC-08 | Resilience after `ADMIN` service deactivation (+ `409 streamingServices.inUse`), multi-user isolation, `en`/`pt-BR` localization, WCAG 2.1 AA, zero overflow on `1280px` & `375px` | UT-05, UT-11, UT-12, IT-06, IT-07, E2E-04 | PASS | [09-deactivated-service-resilience.png](evidences/09-deactivated-service-resilience.png), [10-series-profile-ptbr-desktop.png](evidences/10-series-profile-ptbr-desktop.png), [11-watchlist-ptbr-mobile-375.png](evidences/11-watchlist-ptbr-mobile-375.png), [12-series-profile-ptbr-mobile-375.png](evidences/12-series-profile-ptbr-mobile-375.png) |

## Executed E2E tests

| ID | Flow | Result | Notes |
| -- | ---- | ------ | ----- |
| E2E-01 | Subscribe to `Netflix`, verify `"My Active Subscriptions"` `<optgroup>` first in `ListMembershipModal`, save without streaming and atomically with planned future `want_to_watch` date (`2027-06-15`) | PASS | Verified both live in Chrome and in Playwright (`user-series-watch-streamings.spec.ts`) |
| E2E-02 | Add `watched` (`Prime Video`) + `watching` (`Netflix`) on `SeriesProfileView`, verify date validation errors, deterministic ordering, edit persistence across reload, and delete with confirmation | PASS | Verified both live in Chrome and in Playwright (`user-series-watch-streamings.spec.ts`) |
| E2E-03 | Verify shared card badges (`+1` overflow) across Watchlist & custom Series list, all 4 filter modes, filtered empty state, custom-list removal preservation, untrack cascade delete, and People-list exclusion | PASS | Verified both live in Chrome and in Playwright (`user-series-watch-streamings.spec.ts`) |
| E2E-04 | Verify `ADMIN` catalog soft-deactivation resilience, multi-user isolation (`qa-viewer` / `watch-e2e-viewer`), `en`/`pt-BR` copy, and zero horizontal overflow on `1280×720` and `375×812` | PASS | Verified both live in Chrome and in Playwright (`user-series-watch-streamings.spec.ts`); full 32-test Playwright suite green (`32 passed`) |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend Unit & Integration | UT-01..UT-06, IT-01..IT-08 | PASS | `cd backend && npm test && npm run build` | `55/55` files, `156/156` tests passing, `tsc` 0 errors |
| Frontend Unit & Component | UT-07..UT-12 + BUG-01..BUG-04 regressions | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | `48/48` files, `113/113` tests passing, ESLint 0 errors, `tsc -b` & Vite build 0 errors |
| Full E2E Regression | E2E-01..E2E-04 + full app regression | PASS | `cd e2e && npx playwright test` | `32/32` specs passing on isolated `next_binge_watch_test` DB |

- Coverage (target `>= 80%`):
  - **Backend:** `95.14%` Statements | `84.18%` Branches | `97.99%` Functions | `97.48%` Lines
  - **Frontend:** `92.34%` Statements | `85.02%` Branches | `90.55%` Functions | `95.35%` Lines

## Accessibility

- [x] Keyboard navigation (`Tab`, `Enter`, `Escape`) — verified across `ListMembershipModal`, `SeriesWatchStreamingModal`, and `ConfirmDialog`, including initial dialog focus and focus restoration to trigger buttons after BUG-03 fix.
- [x] Interactive elements have descriptive labels — all buttons (`Add Streaming`, `Edit <Service>`, `Delete <Service>`, `Add streaming platform (optional)` with `aria-expanded`), selects (`Streaming platform`, `Watch status`, `Streaming`), and `<optgroup>` headings carry accessible names.
- [x] Images have appropriate alternative text (`alt`) — all `<img>` tags on Series Profile / Watchlist have non-empty `alt` (`missingAltCount: 0`); `StreamingServiceLogo` monograms expose `role="img"` and `aria-label`.
- [x] Adequate color contrast — Cyber-Neon palette verified across light text on dark slate surfaces, emerald subscribed pills, amber inactive pills, and rose error alerts.
- [x] Forms have labels associated with fields — `htmlFor`/`id` bindings verified across all streaming selectors, status inputs, and dynamic start/finish date fields.
- [x] Error messages are clear and accessible — validation and API errors render in `role="alert"` containers referenced by `aria-describedby` / `aria-invalid`.
- [x] Fonts have an appropriate size — body `16px`, section heading `18px`, metadata/controls `12px–14px` legible across `1280×720` and `375×812` with zero horizontal overflow (`scrollWidth === innerWidth`).

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | `SeriesWatchStreamingModal` and `ConfirmDialog` rendered inline inside `SeriesWatchStreamingsSection` (`backdrop-blur-md`), trapping `position: fixed` overlays inside the section box and clipping the modal header under the sticky `<header>` when scrolled | High | Fixed | Portaled `SeriesWatchStreamingModal` and `ConfirmDialog` to `document.body` via `createPortal` (and extracted `SeriesWatchStreamingForm.tsx` to preserve line/function limits) | `frontend/src/components/streaming/watchStreamingQaRegressions.test.tsx` (`BUG-01 & BUG-03`) | [04-modal-validation-error.png](evidences/04-modal-validation-error.png), [09-deactivated-service-resilience.png](evidences/09-deactivated-service-resilience.png) |
| BUG-02 | `ListMembershipModal` backdrop was shifted down 32px by ancestor `space-y-8`, and expanding `"Add streaming platform (optional)"` pushed `Undo changes / Cancel / Save` below the viewport fold at `1280×720` | Medium | Fixed | Portaled `ListMembershipModal` to `document.body` via `createPortal` and converted dialog layout to `flex flex-col` with scrollable inner body and pinned `<ModalFooter />` | `frontend/src/components/streaming/watchStreamingQaRegressions.test.tsx` (`BUG-02 & BUG-03`) | [03-modal-streaming-grouped.png](evidences/03-modal-streaming-grouped.png) |
| BUG-03 | Opening `ListMembershipModal`, `SeriesWatchStreamingModal`, and `ConfirmDialog` did not move initial keyboard focus into the dialog or restore focus to the trigger button upon closing | Medium | Fixed | Added reusable `frontend/src/hooks/useDialogFocus.ts` and wired `ref` + `tabIndex={-1}` into all three modals | `frontend/src/components/streaming/watchStreamingQaRegressions.test.tsx` (`BUG-01 & BUG-03`, `BUG-02 & BUG-03`) | Revalidated live in Chrome across all 3 modals |
| BUG-04 | Applying a streaming filter with 0 matching shows on populated `WatchlistView` or `ListDetailView` displayed generic `"Your watchlist is empty"` / `"This list is empty"` instead of a filter-specific empty state | Low | Fixed | Added localized `watchStreamingsFilterEmptyTitle` / `watchStreamingsFilterEmptyBody` (`en` and `pt-BR`) and rendered them in `WatchlistView.tsx` and `ListDetailView.tsx` when filtered empty | `frontend/src/components/streaming/watchStreamingQaRegressions.test.tsx` (`BUG-04`) | [13-watchlist-filtered-empty.png](evidences/13-watchlist-filtered-empty.png) |

*(Note: During full-suite regression runs, pre-existing test `frontend/src/components/lists/ListFormModal.test.tsx` also exceeded Vitest's 5s default timeout when typing 461 individual characters via `user.type`; updated it to `user.paste` for the 241/220-char strings while preserving exact behavioral assertions.)*

## Conclusion

QA for **Personal Series Watch Streamings** (`prd-user-series-watch-streamings`) is **APPROVED**. All 8 acceptance criteria (`AC-01`–`AC-08`), all automated unit/integration/E2E tests (`156` backend, `113` frontend, `32` Playwright E2E), coverage thresholds (`> 80%`), bilingual `en`/`pt-BR` checks, WCAG 2.1 Level AA keyboard/ARIA checks, and desktop (`1280×720`) / mobile (`375×812`) visual checks pass with zero open defects. All isolated QA processes (`3061`, `5191`) have been stopped cleanly and ports verified released.
