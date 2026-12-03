# QA report - Multi-Person Selection for Collaborations & 8-Person Limit

Browser-tool evidence is saved in `tasks/prd-collaborations-person-selection/evidences/`.

## Summary

- Date: 2026-12-02
- Status: **APPROVED**
- Total acceptance criteria: 10
- Acceptance criteria met: 10
- Bugs found: 1 (Fixed and revalidated)
- Isolated QA environment used (released on completion):
  - Backend: `http://localhost:3055` (`TEST_DATABASE_URL` / `next_binge_watch_test`, PostgreSQL 18.7 on port `5432`)
  - Frontend: `http://localhost:5185` (`VITE_API_URL=http://localhost:3055`)
  - Browser verification: Playwright Chromium (headless) used because `chrome_devtools` MCP was not connected to a local Chrome remote-debugging session; all live UI flows, accessibility checks, and 19 visual screenshots were executed and visually inspected against the live isolated QA servers and live TVmaze catalog API.

## Verified acceptance criteria

| ID    | Acceptance criterion | Test cases | Status | Evidence |
| ----- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Collaborations Explorer enforces 2–8 distinct people (`8 / 8` cap, disabled combobox + localized 8-person warning); backend accepts 2–8 unique IDs (`200`) and rejects `< 2` or `> 8` with localized `en`/`pt-BR` `400` errors | UT-01, UT-02, UT-03, UT-08, IT-01, E2E-03 | PASS | [08-collaborations-8-person-cap.png](evidences/08-collaborations-8-person-cap.png) |
| AC-02 | Unauthenticated visitors viewing any Series Profile see no button or toolbar to start collaboration selection | IT-02, E2E-01 | PASS | [01-visitor-series-profile.png](evidences/01-visitor-series-profile.png) |
| AC-03 | Authenticated users viewing a Series Profile with 0 Cast/Crew people or a Custom People List (`custom_list_people`) with 0 people see a disabled start-selection button with accessible guidance | UT-05, UT-06, UT-07, IT-02, IT-04, E2E-02 | PASS | [09-empty-people-list-disabled.png](evidences/09-empty-people-list-disabled.png) |
| AC-04 | Series Profile selection mode activates with `0 / 8`, Cancel, and disabled Explore; card clicks toggle `aria-pressed` without navigating; 1st selection enables Explore (`1 / 8`); deselecting returns to `0 / 8` and disables Explore; Cancel / `Esc` restores normal `<a href="/people/:id">` links | UT-06, UT-07, IT-03, E2E-01, E2E-04 | PASS | [03-series-selection-mode-empty.png](evidences/03-series-selection-mode-empty.png), [04-series-selection-dedup.png](evidences/04-series-selection-dedup.png) |
| AC-05 | Multi-role people across Cast and Crew (verified live on Breaking Bad with Bryan Cranston in both Cast and Crew) synchronize `aria-pressed` / Selected state across all their cards and count once toward `1..8` | UT-05, IT-03, E2E-01 | PASS | [04-series-selection-dedup.png](evidences/04-series-selection-dedup.png), [16-bug01-after-desktop.png](evidences/16-bug01-after-desktop.png) |
| AC-06 | Selecting 8 distinct people shows `8 / 8`; attempting a 9th is blocked with a localized limit warning; deselecting one drops to `7 / 8` and immediately allows picking another | UT-06, UT-07, IT-03, IT-04, E2E-03 | PASS | [05-series-selection-limit-8.png](evidences/05-series-selection-limit-8.png) |
| AC-07 | Custom People List (`custom_list_people`) exposes identical selection bar, `X / 8` counter, manual toggle, Cancel, and Explore (`>= 1`), hides per-card Remove buttons during selection, restores them on Cancel, and omits the bar on Series lists | IT-04, E2E-02 | PASS | [10-people-list-selection-mode.png](evidences/10-people-list-selection-mode.png) |
| AC-08 | 1-person handoff populates only that person (`1 / 8`), keeps Search Collaborations disabled, and fires zero auto-search requests; 3-person handoff populates only those 3 (`3 / 8`), enables Search Collaborations with zero auto-search, and executes search on explicit click | UT-04, UT-08, IT-03, IT-04, IT-05, E2E-01, E2E-02 | PASS | [06-collaborations-handoff-3-people.png](evidences/06-collaborations-handoff-3-people.png), [07-collaborations-search-results.png](evidences/07-collaborations-search-results.png), [11-collaborations-handoff-1-person.png](evidences/11-collaborations-handoff-1-person.png) |
| AC-09 | Collaborations URL with duplicates or `> 8` IDs deduplicates and caps cleanly at `8 / 8` and survives page reload; unauthenticated visit redirects to `/login` and returns to `/collaborations?personIds=...` with restored deduplicated selection | UT-04, UT-08, IT-05, E2E-03 | PASS | [02-auth-redirect-restored-collaborations.png](evidences/02-auth-redirect-restored-collaborations.png), [08-collaborations-8-person-cap.png](evidences/08-collaborations-8-person-cap.png) |
| AC-10 | Bilingual `en` / `pt-BR` copy, polite `aria-live` updates, keyboard operation (`Tab`, `Enter`, `Space`, `Esc`), visible focus rings, zero sticky-header overlap on scroll, and zero horizontal overflow on desktop (`1280×800`) and mobile (`375×812`) | UT-07, IT-05, E2E-04 | PASS | [12-series-selection-ptbr-desktop.png](evidences/12-series-selection-ptbr-desktop.png), [13-series-selection-ptbr-mobile-375.png](evidences/13-series-selection-ptbr-mobile-375.png), [14-people-list-selection-mobile-375.png](evidences/14-people-list-selection-mobile-375.png), [15-collaborations-mobile-375.png](evidences/15-collaborations-mobile-375.png), [16-bug01-after-desktop.png](evidences/16-bug01-after-desktop.png), [17-bug01-after-mobile.png](evidences/17-bug01-after-mobile.png) |

## Executed E2E tests

| ID     | Flow | Result | Notes |
| ------ | ---- | ------ | ----- |
| E2E-01 | Series Profile Cast & Crew selection (visitor hiding, multi-role deduplication, no auto-search handoff, manual search) | PASS | Verified via Playwright suite (`e2e/collaborations-person-selection.spec.ts`) and live browser run against `/series/169` (Breaking Bad, 56 cards / 36 unique people; Bryan Cranston deduplicated across Cast + Crew) |
| E2E-02 | Custom People List (`custom_list_people`) empty disabled state, Remove suppression, Cancel restoration, 1-person handoff (`1 / 8`, Search disabled) | PASS | Verified via Playwright suite and live browser run on custom list `QA Cast Picks` + verified Series list (`want_to_watch`) omits selection bar |
| E2E-03 | 8-person cap enforcement, deep-link `> 8` + duplicate normalization, reload hydration, and unauthenticated redirect preservation | PASS | Verified via Playwright suite and live browser run (`9+` IDs + duplicate capped to `8 / 8`, reload restored `8 / 8`, unauthenticated redirect to `/login` restored `2 / 8` with 0 auto-search calls; live API returned `200` for 8 IDs in `5ms` and localized `400` for 9 IDs in `en` and `pt-BR`) |
| E2E-04 | Bilingual `pt-BR` localization, keyboard navigation (`Tab`/`Enter`/`Space`/`Esc`), mobile `375px` responsiveness, and sticky toolbar non-overlap on scroll | PASS | Verified via Playwright suite (expanded with `BUG-01` scroll-overlap & `Escape` regression assertions) and live browser run across `1280×800` and `375×812` |
| Full E2E Regression | All 20 specs under `e2e/` (`npx playwright test`) | PASS | `20 passed (42.1s)` with 0 failures after `BUG-01` fix |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend Unit & Integration | UT-01, UT-02, UT-03, IT-01 | PASS | `cd backend && npm test && npm run build` | 37/37 test files, 96/96 tests passed; `tsc` build succeeded |
| Frontend Unit & Integration | UT-04, UT-05, UT-06, UT-07, UT-08, IT-02, IT-03, IT-04, IT-05 | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | 30/30 test files, 75/75 tests passed (including `BUG-01` unit regression tests); ESLint, `tsc -b`, and Vite build succeeded |
| E2E (Playwright) | E2E-01, E2E-02, E2E-03, E2E-04 + full regression | PASS | `cd e2e && npx playwright test` | 20/20 tests passed (42.1s) after `BUG-01` fix |

- Coverage:
  - Backend: **94.06%** statements, **81.26%** branches, **97.08%** functions, **96.78%** lines (target `>= 80%` across all metrics — PASS)
  - Frontend: **90.82%** statements, **82.81%** branches, **88.34%** functions, **94.03%** lines (target `>= 80%` across all metrics — PASS)

## Accessibility

- [x] Keyboard navigation (`Tab`, `Enter`, `Space`, `Esc`) — verified entering selection mode via `Enter`, toggling person cards via `Space`, tabbing toolbar actions, and exiting selection mode via `Esc`
- [x] Interactive elements have descriptive labels — `0` unnamed buttons across Series Profile (`67` buttons), Custom People List (`9` buttons), and Collaborations (`6` buttons); selectable cards expose `aria-pressed` and localized descriptive `aria-label`
- [x] Images have appropriate alternative text (`alt`) — `0` non-decorative images missing `alt` across all audited screens (`34` on Series Profile, `2` on Custom People List, `1` on Collaborations)
- [x] Adequate color contrast — Cyber-Neon dark surfaces (`slate-950` / `ds-void`) paired with high-contrast white text, bright neon accent badges/CTA ink, and `amber-300` limit alerts meet WCAG AA contrast
- [x] Forms have labels associated with fields — `0` unlabeled form controls (`Add a person` combobox, login form fields, list controls)
- [x] Error messages are clear and accessible — limit-reached alert uses `role="alert"` and polite `aria-live="polite"` status announcements (`X / 8 selected` / `X / 8 selecionadas`); disabled empty-state start button is linked via `aria-describedby`
- [x] Fonts have an appropriate size — body base font size `16px`, helper/badge copy `12px–14px`, clear heading hierarchy without clipping on `375px` or `1280px`

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | Sticky `CollaborationSelectionBar` used hardcoded `sticky top-16 z-20`, causing it to overlap the variable-height sticky `<Header>` (`115px` tall on desktop `1280px` for ADMIN; `259px` tall on mobile `375px`) when scrolling down long Cast/Crew lists; additionally, pressing `Escape` did not exit selection mode | Medium | Fixed | Synced live rendered header height into `--app-header-height` via `ResizeObserver` + resize listener in `frontend/src/components/layout/Header.tsx`; updated `frontend/src/components/collaborations/CollaborationSelectionBar.tsx` to `sticky top-[calc(var(--app-header-height,4.5rem)+0.5rem)] z-10` with compact mobile padding (`p-2.5 sm:p-3.5`) and added `Escape` cancellation (`useEscapeCancel`) | Unit tests in `frontend/src/components/collaborations/CollaborationSelectionBar.test.tsx` & `frontend/src/components/layout/layoutAndCommon.test.tsx`; E2E scroll-overlap + `Escape` assertions in `e2e/collaborations-person-selection.spec.ts` (`E2E-04`) | Before: [bug01-before-desktop.png](evidences/bug01-before-desktop.png), [bug01-before-mobile.png](evidences/bug01-before-mobile.png); After: [16-bug01-after-desktop.png](evidences/16-bug01-after-desktop.png), [17-bug01-after-mobile.png](evidences/17-bug01-after-mobile.png) |

## Conclusion

All 10 acceptance criteria (`AC-01` through `AC-10`), all unit/integration/E2E test cases (`UT-01`–`UT-08`, `IT-01`–`IT-05`, `E2E-01`–`E2E-04`), accessibility requirements, bilingual (`en`/`pt-BR`) localization, and desktop/mobile responsiveness checks have been verified and passed. The single defect discovered during visual scroll testing (`BUG-01`) was fixed at its root cause, covered with unit and E2E regression tests, and revalidated with before/after visual evidence. QA status is **APPROVED**.
