# QA report - Per-List Visibility Controls and Read-Only List Sharing (`prd-shared-lists`)

Browser-tool evidence is saved in `tasks/prd-shared-lists/evidences/`.

## Summary

- Date: 2026-12-15
- Status: APPROVED
- Total acceptance criteria: 7
- Acceptance criteria met: 7
- Bugs found: 2 (2 fixed with regression tests)

## Verified acceptance criteria

| ID    | Acceptance criterion | Test cases | Status | Evidence |
| ----- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Primary & custom lists default to `Private`; visibility changes persist across reloads and update badges immediately | UT-01, IT-01, IT-02, UT-04, E2E-01 | PASS | `evidences/ac01-share-modal-en.png`, `evidences/ac01-watchlist-badges-en.png` |
| AC-02 | `Selected friends` via circle filter (`Family`) persists individual snapshot recipients, rejects non-friends via API, and clears shares on mode switch | UT-01, UT-02, IT-02, UT-04, E2E-01 | PASS | `evidences/ac02-circle-selected-share.png` |
| AC-03 | Cross-user `/u/:username` profile lists visibility matrix (`Private`, `Selected`, `Friends`, `Public`) with `401`/`404` enforcement | UT-02, IT-03, UT-04, E2E-01 | PASS | `evidences/ac03-profile-lists-friend.png` |
| AC-04 | Read-only `/u/:username/lists/:listId` shows catalog + owner status/progress + quick-add, omits owner `lists`/`watchStreamings`, blocks non-owner mutations | UT-02, IT-03, UT-04, E2E-02 | PASS | `evidences/ac04-shared-list-detail-en.png` |
| AC-05 | `/shared` (**Lists** tab) displays directly shared lists, supports friend/name filters, opens read-only detail, and confirms **Leave share** | IT-04, UT-03, UT-04, E2E-03 | PASS | `evidences/ac05-shared-hub-populated-en.png`, `evidences/ac05-shared-hub-empty-en.png` |
| AC-06 | Unfriend and Block atomically revoke direct `list_shares` in both directions and immediately return `404` on shared/friends lists | UT-02, IT-04, E2E-03 | PASS | Automated `IT-04` + `E2E-03` (`user-shared-lists.spec.ts`) |
| AC-07 | Complete `en` and `pt-BR` localization, zero horizontal overflow at `375px` & `1280px+`, and WCAG 2.1 Level AA compliance | UT-04, E2E-04 | PASS | `evidences/ac07-shared-ptbr-desktop.png`, `evidences/ac07-share-modal-ptbr-desktop.png`, `evidences/ac07-watchlist-ptbr-mobile-375.png`, `evidences/ac07-shared-ptbr-mobile-375.png` |

## Executed E2E tests

| ID     | Flow | Result | Notes |
| ------ | ---- | ------ | ----- |
| E2E-01 | Defaults, circle-selected snapshot sharing, and cross-user `/u/:username` profile visibility | PASS | Verified interactively in Chrome (`http://localhost:5154`, backend `http://localhost:3054`) and via Playwright (`user-shared-lists.spec.ts`). |
| E2E-02 | Read-only `/u/:username/lists/:listId`, owner progress pill, quick-add to watchlist, and zero leakage (`lists`/`watchStreamings` absent) | PASS | Verified raw JSON response (`200 OK`) and UI controls in browser and Playwright. |
| E2E-03 | `/shared` Lists hub search/filter, **Leave share** confirmation, and automatic revocation on Unfriend/Block | PASS | Verified interactive Leave share flow + empty state in Chrome and Unfriend `404` revocation in Playwright. |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`1280x720` & `375x812`) validation across `/shared`, `/watchlist`, and Share modal | PASS | Zero horizontal overflow confirmed in Playwright (`scrollWidth <= innerWidth`) and visual inspection of desktop/mobile captures. |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend Unit & Integration | UT-01, UT-02, IT-01–IT-04 | PASS | `cd backend && npm test && npm run build` | `78/78` test files passed; `tsc` build succeeded with 0 errors. |
| Frontend Unit & Component | UT-03, UT-04 + hooks/regression tests | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | `66/66` test files passed; ESLint, `tsc -b`, and Vite production build succeeded. |
| Playwright E2E | E2E-01–E2E-04 | PASS | `cd e2e && npx playwright test user-shared-lists.spec.ts` | `2/2` spec tests passed (`12.3s`) after QA fixes. |

- Coverage: Backend and Frontend both meet the global `>= 80%` Vitest coverage thresholds (enforced automatically by `vitest run --coverage`).

## Accessibility

- [x] Keyboard navigation (Tab, Enter, Esc closes `ListShareModal` and `ConfirmDialog`)
- [x] Interactive elements have descriptive labels (`role="radiogroup"`, `role="tablist"`, `aria-label`, `aria-checked`, `aria-selected`)
- [x] Images have appropriate alternative text (`alt` on series posters and person portraits)
- [x] Adequate color contrast (Cyber-Neon dark palette with high-contrast badges, buttons, and text)
- [x] Forms have labels associated with fields (`aria-label` on `/shared` searchbox and friend filter, picker checkboxes)
- [x] Error messages and async confirmations are clear and accessible (`role="alert"`, `role="status"`, `aria-live="polite"` with `sr-only` copy confirmation)
- [x] Fonts have an appropriate size across `375px` mobile and `1280px+` desktop viewports

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | `/shared` searchbox reused the generic Home search placeholder (`"Search series title or person name..."`) and rendered no empty-filter status when a search query matched zero shared lists. | Medium | Fixed | Added dedicated `sharedHubSearchPlaceholder` and `sharedHubNoMatches` keys in `sharedListEn.ts` / `sharedListPtBR.ts` and rendered an accessible `role="status"` empty-match message in `SharedListsPanel.tsx`. | `frontend/src/views/SharedWithMeView.test.tsx` (asserts dedicated placeholder and `"No shared lists match your filter."` status). | `evidences/ac05-shared-hub-populated-en.png` |
| BUG-02 | After clicking **Copy link** in `ListShareModal.tsx`, `"Link copied"` rendered visibly twice (both inside the button label and immediately beside it as a visible `aria-live="polite"` span). | Low | Fixed | Applied `sr-only` to the `aria-live="polite"` status span in `ListShareModal.tsx` so screen readers announce the confirmation without duplicating visible text. | `frontend/src/components/lists/ListShareModal.test.tsx` + full `npm test` verification. | `evidences/ac02-circle-selected-share.png` |

## Conclusion

QA for `prd-shared-lists` (Delivery 4) is **APPROVED**. All 7 acceptance criteria (`AC-01` through `AC-07`) passed across interactive browser validation, backend/frontend unit & integration suites (`>= 80%` coverage), and Playwright E2E revalidation. The two UX issues found during interactive browser testing (`BUG-01`, `BUG-02`) were fixed at the root cause with regression tests, and all isolated QA processes (ports `3054` and `5154`) were cleanly terminated.
