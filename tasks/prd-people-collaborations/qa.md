# QA report - People Collaborations Explorer

Browser-tool evidence is saved in `tasks/prd-people-collaborations/evidences/`.

## Summary

- Date: 2026-11-28
- Status: APPROVED
- Total acceptance criteria: 12
- Acceptance criteria met: 12
- Bugs found: 1 (1 fixed, 0 open)

## Verified acceptance criteria

| ID    | Acceptance criterion | Test cases | Status | Evidence |
| ----- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Authenticated launch from Person Profile pre-selects person (`1 / 5`), Search disabled | UT-08, UT-12, E2E-01 | PASS | `evidences/collaborations-person-preselected.png` |
| AC-02 | Authenticated launch from main navigation bar opens empty (`0 / 5`), Search disabled | UT-12, E2E-02 | PASS | `evidences/collaborations-empty-desktop.png` |
| AC-03 | Unauthenticated visitors see no Collaborations nav link; direct URL & Person Profile CTA redirect to `/login` and return after sign-in | UT-12, IT-01, IT-03, E2E-01 | PASS | `evidences/collaborations-person-preselected.png` |
| AC-04 | Autocomplete displays photo/fallback, name, country, and `custom_list_people` tags; prevents duplicate additions | UT-02, UT-06, UT-08, UT-10, IT-01, IT-02, E2E-02 | PASS | `evidences/collaborations-autocomplete-tags.png` |
| AC-05 | Search disabled below 2 people with no backend call; enabled at 2+ people | UT-01, UT-08, UT-10, IT-03, E2E-02 | PASS | `evidences/collaborations-empty-desktop.png` |
| AC-06 | Hard cap at 5 people with localized limit notice; removing a person re-enables selection | UT-01, UT-08, UT-10, IT-03, E2E-02 | PASS | `e2e/people-collaborations.spec.ts` (`E2E-02`) |
| AC-07 | Full and partial cast/crew collaborations returned, ranked by match count desc, displaying contributor roles | UT-03, UT-04, UT-07, UT-11, IT-04, IT-05, E2E-02 | PASS | `evidences/collaborations-results-desktop.png` |
| AC-08 | Empty state rendered cleanly when selected people share no TV series | UT-05, UT-07, UT-11, IT-05 | PASS | `frontend/src/views/CollaborationsView.test.tsx` |
| AC-09 | Collaboration results cross-reference primary and custom Series lists with working `All` / `Not in my lists` / `In my lists` filters | UT-09, UT-11, IT-04, E2E-03 | PASS | `evidences/collaborations-results-desktop.png` |
| AC-10 | Quick list modal persists changes via `PUT /api/series/:id/lists` and updates card badges and filter counts immediately | UT-09, UT-11, E2E-03 | PASS | `e2e/people-collaborations.spec.ts` (`E2E-03`) |
| AC-11 | Strict multi-user isolation on both `custom_list_people` tags and Series list badges (zero cross-user leakage) | UT-06, IT-02, IT-04 | PASS | `backend/src/routes/collaborationRoutes.test.ts` |
| AC-12 | Bilingual (`en` and `pt-BR`), desktop (`1280px+`) and mobile (`375px`), and full keyboard accessibility | UT-10, UT-11, E2E-04 | PASS | `evidences/collaborations-mobile-ptbr.png` |

## Executed E2E tests

| ID     | Flow | Result | Notes |
| ------ | ---- | ------ | ----- |
| E2E-01 | Unauthenticated visitor redirect from `/collaborations` and Person Profile CTA | PASS | Verified hidden nav link, `/login` redirect, and post-login return to `/collaborations?personId=...` with person pre-selected. |
| E2E-02 | Nav empty launch, `custom_list_people` tags in suggestions, 2–5 bounds, and full/partial cast+crew results | PASS | Verified `Legends` tag, 5-person cap notice, removal, and `Breaking Bad` (`3 of 3`) ranked above `Breaking Bad: Original Minisodes` (`2 of 3`). |
| E2E-03 | Cross-referenced Series list badges, list-status filtering (`Not in my lists` / `In my lists`), and quick-add persistence | PASS | Verified `Watching` + `Peak TV` badges, filter switching, `Want to Watch` modal save, and persistence on `/watchlist`. |
| E2E-04 | Bilingual (`en` ↔ `pt-BR`), mobile (`375px`), and keyboard combobox accessibility | PASS | Verified `pt-BR` copy, `ArrowDown` + `Enter` selection, and zero horizontal overflow (`scrollWidth <= innerWidth`). |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend Unit | UT-01 to UT-07 | PASS | `cd backend && npm test && npm run build` | 36/36 test files (93/93 tests) passed; `tsc` build succeeded. |
| Backend Integration | IT-01 to IT-05 | PASS | `cd backend && npm test` | Real PostgreSQL `TEST_DATABASE_URL` (`next_binge_watch_test`) with multi-user isolation & partial upstream failure tests. |
| Frontend Unit/Component | UT-08 to UT-12 | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | 27/27 test files (61/61 tests) passed; 0 ESLint/tsc errors; Vite build succeeded. |
| End-to-End | E2E-01 to E2E-04 | PASS | `cd e2e && npx playwright test people-collaborations.spec.ts` | 4/4 passed after `BUG-01` fix; full E2E suite previously verified 16/16 passed. |

- Coverage:
  - **Backend:** `93.99%` statements, `81.21%` branches, `97.04%` functions, `96.76%` lines (target `>= 80%`).
  - **Frontend:** `89.41%` statements, `81.04%` branches, `87.05%` functions, `92.26%` lines (target `>= 80%`).

## Accessibility

- [x] Keyboard navigation (`Tab`, `ArrowDown`, `ArrowUp`, `Enter`, `Escape`) verified on combobox, filter bar, removable chips, and list modal.
- [x] Interactive elements have descriptive accessible names (`Remove <Name>`, `Add a person`, `Search Collaborations`, `Manage lists`, `Explore Collaborations`).
- [x] Images and fallback avatars have appropriate `alt` / `aria-label` attributes (`MediaImage`).
- [x] Adequate color contrast verified across desktop and mobile after fixing `BUG-01` (`bg-slate-950` opaque dropdown surface).
- [x] Forms and combobox inputs have explicit associated `<label htmlFor>` elements and ARIA combobox/listbox attributes.
- [x] Error, loading, limit, and partial-data messages use `role="alert"`, `role="status"`, and `aria-live="polite"`.
- [x] Fonts and touch targets (`min-h-[38px]`–`min-h-[44px]`) render legibly on desktop (`1280×800`) and mobile (`375×812`) with zero horizontal overflow.

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | Autocomplete suggestion dropdown used undefined/semi-transparent `bg-ds-surface/95`, allowing underlying tray text (`0 / 5 selected`) and the Search button to bleed through and degrade readability/contrast. | Medium | Fixed | Replaced dropdown container surface in `frontend/src/components/collaborations/PersonSearchCombobox.tsx` with opaque `bg-slate-950` and crisp `border-ds-accent/45`. | Added opaque surface class assertion in `frontend/src/components/collaborations/PersonSearchCombobox.test.tsx` (`UT-10`). | `evidences/collaborations-autocomplete-tags.png` |

## Conclusion

All 12 PRD acceptance criteria (`AC-01`–`AC-12`), all 12 unit tests (`UT-01`–`UT-12`), all 5 PostgreSQL integration tests (`IT-01`–`IT-05`), and all 4 Playwright E2E scenarios (`E2E-01`–`E2E-04`) passed with zero console errors, zero unexpected network errors, > 80% coverage across both backend and frontend, and clean visual/responsive verification after fixing `BUG-01`. All QA processes (`backend` on `:3000`, `frontend` on `:5173`, and Docker PostgreSQL) were shut down cleanly and ports confirmed released. **QA Verdict: APPROVED.**
