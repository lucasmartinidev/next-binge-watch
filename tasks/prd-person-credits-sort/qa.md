# QA report - Person Credits Recency Sorting

Browser-tool evidence must be saved in `tasks/prd-person-credits-sort/evidences/`.

## Summary

- Date: 2026-12-03
- Status: APPROVED
- Total acceptance criteria: 7
- Acceptance criteria met: 7
- Bugs found: 0

## Verified acceptance criteria

| ID    | Acceptance criterion                                                                                                                               | Test cases                      | Status | Evidence                                                                        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------ | ------------------------------------------------------------------------------- |
| AC-01 | `castCredits` returned in descending `premieredYear` order (e.g. `2026`, `2026`, `2025`, `2022`, `2018`, `2017`)                                   | UT-01, UT-06, IT-01, Live UI    | PASS   | [person-profile-desktop-cast.png](evidences/person-profile-desktop-cast.png)    |
| AC-02 | `crewCredits` returned in descending `premieredYear` order following the same rules as `castCredits`                                               | UT-01, UT-06, IT-01, Live UI    | PASS   | [person-profile-desktop-crew.png](evidences/person-profile-desktop-crew.png)    |
| AC-03 | Same-year credits break ties by full `premiered` date descending (`2026-09-15` before `2026-02-10`, full date before year-only `2026`)              | UT-02, UT-06, IT-01             | PASS   | Automated test suite (`personCreditSort.test.ts`, `personService.test.ts`, `catalogRoutes.test.ts`) |
| AC-04 | Credits with identical full premiere dates preserve original upstream relative order (stable sort)                                                 | UT-03                           | PASS   | Automated test suite (`personCreditSort.test.ts`)                               |
| AC-05 | Undated/invalid premiere dates (`null`, `""`, `"TBD"`, invalid calendar dates) normalize to `premieredYear: null` and appear last in original order | UT-04, UT-05, UT-06, IT-01      | PASS   | Automated test suite (`personCreditSort.test.ts`, `personService.test.ts`, `catalogRoutes.test.ts`) |
| AC-06 | Upstream failure in one credit list keeps failed list `null`, `partialData: true`, and surviving credit list sorted descending                     | UT-07                           | PASS   | Automated test suite (`personService.test.ts`)                                  |
| AC-07 | Authenticated users retain accurate watchlist `lists` badges on sorted cast and crew credits without schema changes                                | UT-08, IT-01                    | PASS   | Automated test suite (`personService.test.ts`, `catalogRoutes.test.ts`)         |

## Executed E2E tests

| ID     | Flow                                                                                                       | Result | Notes                                                                                                                           |
| ------ | ---------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Live-1 | Live Person Profile (`Bryan Cranston`, ID `14245`) on isolated QA stack (`http://localhost:5182` / `:3052`) | PASS   | `castCredits` (11 items: `2026`→`1985`) and `crewCredits` (9 items: `2026`→`2008`) verified strictly descending in API and UI     |
| Live-2 | Empty credits state (`Donagh Deeney`, ID `14229`) and 404 error state (`/people/999999`)                   | PASS   | Empty state ([person-profile-empty-credits.png](evidences/person-profile-empty-credits.png)) and 404 ([person-profile-error.png](evidences/person-profile-error.png)) render cleanly |
| Live-3 | Mobile responsiveness (`375x812`) on `/people/14245`                                                       | PASS   | Zero horizontal overflow ([person-profile-mobile.png](evidences/person-profile-mobile.png))                                     |
| E2E-Reg | Full Playwright E2E regression suite (`cd e2e && npx playwright test`)                                     | PASS   | 20/20 existing E2E tests passed in 43.6s with zero regressions                                                                  |

## Automated tests and coverage

| Layer            | ID           | Result | Validation/command                             | Notes                                                                                      |
| ---------------- | ------------ | ------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Unit             | UT-01–UT-05  | PASS   | `cd backend && npm test`                       | `personCreditSort.test.ts`: 5/5 passed (`personCreditSort.ts`: 97.61% stmts / 96.96% branch / 100% funcs / 100% lines) |
| Unit             | UT-06–UT-08  | PASS   | `cd backend && npm test`                       | `personService.test.ts`: 6/6 passed (`personService.ts`: 100% stmts / 88.37% branch / 100% funcs / 100% lines) |
| Integration      | IT-01        | PASS   | `cd backend && npm test`                       | `catalogRoutes.test.ts`: passed against PostgreSQL `TEST_DATABASE_URL`                     |
| Backend Build    | Build        | PASS   | `cd backend && npm run build`                  | `tsc` exited with code 0                                                                   |
| E2E Regression   | Existing E2E | PASS   | `cd e2e && npx playwright test`                | 20/20 Playwright tests passed (TechSpec marks new E2E tests as N/A for this backend change) |

- Coverage: **94.25% statements / 81.7% branches / 97.12% functions / 96.97% lines** across `backend/` (target: ≥ 80% per `AGENTS.md` and `.agents/rules/tests.md` — **PASS**).

## Accessibility

Checked on `/people/14245` (populated), `/people/14229` (empty credits), and `/people/999999` (404 error) via headless Chromium at `1280x800` and `375x812`:

- [x] Keyboard navigation (`Tab`, `Enter`, `Esc`) — `Tab` reaches header navigation and interactive controls with visible focus rings; no modals/dialogs introduced.
- [x] Interactive elements have descriptive labels — `0` unlabeled buttons and `0` unlabeled links detected.
- [x] Images have appropriate alternative text (`alt`) — `21/21` images on Bryan Cranston's profile include `alt` attributes (`0` missing).
- [x] Adequate color contrast — Dark theme high-contrast typography and yellow/light-text accents verified visually in desktop and mobile screenshots.
- [x] Forms have labels associated with fields — `0` unlabeled inputs detected on the audited views.
- [x] Error messages are clear and accessible — `/people/999999` renders clear `"Person not found."` message with accessible `"Try again"` button.
- [x] Fonts have an appropriate size — Body font size `16px` verified; headings and card metadata are legible across desktop (`1280x800`) and mobile (`375x812`).

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| -  | No bugs found during QA validation. | - | - | - | - | - |

## Conclusion

QA is **APPROVED**. All 7 acceptance criteria (`AC-01`–`AC-07`) and all TechSpec test cases (`UT-01`–`UT-08`, `IT-01`) passed with backend coverage well above the 80% threshold (`94.25%` stmts / `81.7%` branch / `97.12%` funcs / `96.97%` lines). Live browser verification against TVmaze data confirmed both `castCredits` and `crewCredits` render in strict descending premiere-recency order with clean empty/error/mobile states, accessibility compliance, and 20/20 Playwright E2E regression tests passing. All QA-started processes (`3052` and `5182`) were gracefully terminated and confirmed released.
