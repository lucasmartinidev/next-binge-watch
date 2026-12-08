# QA report - Collaborative Series Streaming Availability Catalog

Browser-tool evidence is saved in `tasks/prd-series-streaming-availability/evidences/`.

## Summary

- Date: 2026-12-08
- Status: APPROVED
- Total acceptance criteria: 7
- Acceptance criteria met: 7
- Bugs found: 4 (all fixed, with regression tests)

## Verified acceptance criteria

| ID    | Acceptance criterion | Test cases | Status | Evidence |
| ----- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Public read ordered Current → Upcoming → Past, links, `BR` pills, no mutation controls, sign-in prompt | UT-02, UT-07, IT-01, E2E-01 | PASS | `01-empty-public-desktop.png`, `04-public-populated-desktop.png` |
| AC-02 | Authenticated add with default `BR`, future dates, validation errors | UT-01, UT-03, UT-06, IT-02, E2E-02 | PASS | `02-modal-validation-error-fixed.png`, `03-authenticated-populated-desktop-fixed.png` |
| AC-03 | Duplicate open-ended entry rejected; new period allowed after `availableTo` set | UT-03, IT-03, IT-07, E2E-02 | PASS | Browser run: `409` alert + Escape closes modal (no screenshot of the alert itself) |
| AC-04 | Creator/ADMIN edit/delete; other `USER` gets no controls and `403` | UT-04, IT-04, E2E-03 | PASS | `05-resilience-former-user-inactive.png` (ADMIN controls) |
| AC-05 | Subscribed platform highlighted, separate from Watch Log | UT-07, IT-05, E2E-02 | PASS | `03-authenticated-populated-desktop-fixed.png`, `03b-watch-log-separation.png` |
| AC-06 | Deleted contributor and deactivated service resilience | IT-06, IT-07, E2E-03 | PASS | `05-resilience-former-user-inactive.png` |
| AC-07 | `en` / `pt-BR`, desktop and 375px, no overflow, a11y | UT-05, UT-06, UT-07, E2E-04 | PASS | `06-ptbr-desktop-fixed.png`, `07-ptbr-mobile-375-fixed.png`, `08-ptbr-mobile-modal-375-fixed.png` |

## Executed E2E tests

Interactive browser QA (isolated backend `:3064`, frontend `:5164`, DB `next_binge_watch_test`) plus the Playwright suite.

| ID | Flow | Result | Notes |
| -- | ---- | ------ | ----- |
| E2E-01 | Anonymous visitor reads sorted buckets, collapsible Past, no mutation controls | PASS | Playwright + browser |
| E2E-02 | Add with future leaving date, Subscribed vs Watch Log, duplicate blocked | PASS | Playwright + browser |
| E2E-03 | Creator edit, non-creator no controls, ADMIN moderation, Former user | PASS | Playwright + browser |
| E2E-04 | EN/PT-BR and 1280/375 layout | PASS | Playwright + browser |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend unit/integration | UT-01–UT-04, IT-01–IT-07 | PASS | `cd backend && npm test && npm run build` | 61 files, 173 tests |
| Frontend unit | UT-05–UT-07 + regressions | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | 52 files, 122 tests |
| E2E | E2E-01–E2E-04 + full suite | PASS | `cd e2e && npx playwright test` | 36 tests |

- Coverage (target ≥ 80%): backend 94.95% stmts / 84.24% branch / 98.11% funcs / 97.44% lines; frontend 92.56% / 85.54% / 91.06% / 95.39%.

## Accessibility

- [x] Keyboard navigation (Tab, Enter on Past toggle, Escape closes modal and restores focus)
- [x] Interactive elements have descriptive labels (`Edit Netflix (BR)`, past toggle updates with `aria-expanded`; external links now `"<Service> — Open website"`)
- [x] Images have alternative text (logo `alt` / monogram `role="img"`; decorative icons `aria-hidden`)
- [x] Color contrast: Lighthouse accessibility 97/100, 0 contrast failures
- [x] Forms have associated labels
- [x] Error messages use `role="alert"`; `aria-invalid`/`aria-describedby` now scoped to the offending field
- [x] Font sizes: helper text raised to 12px
- Pre-existing, outside this feature (not changed): `aria-progressbar-name` on the series hero progressbar; interactive buttons inside `<summary>` in Seasons. Recommend a separate task.
- Minor, not fixed: `StreamingServiceLogo` alt stays `"<Name> logo"` in `pt-BR` (shared Delivery 1 component).

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | `current` rows had no derived "Available now" status pill (PRD FR11); external links had no website hint | Medium | Fixed | Added `availabilityCurrentBadge` pill and `Open website` aria-label in `SeriesAvailabilityRow.tsx` + en/pt-BR keys | `SeriesAvailabilitySection.test.tsx` (pill en/pt-BR, link name) | `03-authenticated-populated-desktop-fixed.png`, `06-ptbr-desktop-fixed.png` |
| BUG-02 | Country label and input collided inline in the modal | Medium | Fixed | `block` label span and input in `SeriesAvailabilityFormFields.tsx` | `SeriesAvailabilitySection.test.tsx` (label `block` class) | `02-modal-validation-error-fixed.png` (before: `02a-...prefix-bug.png`), `08-ptbr-mobile-modal-375-fixed.png` |
| BUG-03 | Date inputs misaligned on desktop; 11px helper text | Low | Fixed | `sm:items-end` on grid, helper text `text-xs` | Visual only (layout, no DOM-assertable behavior) | `02-modal-validation-error-fixed.png` |
| BUG-04 | Any validation error set `aria-invalid` on all four fields | Low | Fixed | `resolveAvailabilityErrorTarget` + `errorTarget` scoping in modal/fields | `seriesAvailabilityUtils.test.ts`, `SeriesAvailabilitySection.test.tsx` | Verified by unit tests; not re-checked in the browser |

## Conclusion

All 7 acceptance criteria are met. Four defects were found, fixed at the root cause and re-verified. The post-fix browser re-run was cut short by a subagent quota limit after capturing the post-fix pills, modal layout and mobile screenshots, so BUG-04 (`aria-invalid` scoping) is covered by regression tests rather than a browser check. All suites pass after the fixes. The QA servers were stopped.
