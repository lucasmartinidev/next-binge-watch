# Task 6.0: End-to-end Playwright test suite for People Collaborations Explorer

## Overview

Create the Playwright end-to-end test suite in `e2e/people-collaborations.spec.ts` validating authentication redirects, both entry points (empty navigation and Person Profile pre-selection), autocomplete suggestions with `custom_list_people` tags, 2-to-5 selection bounds, full and partial cast/crew collaboration ranking, primary/custom Series list cross-referencing, filtering, quick-add persistence, bilingual switching (`en` ↔ `pt-BR`), keyboard navigation, and mobile (`375px`) responsiveness.

<skills>
### Skill compliance

No `.agents/skills/` implementation skills apply directly to Playwright E2E test specs.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read. Relevant constraints:
- Playwright E2E specs must live in `e2e/` outside `frontend/` and `backend/`.
- E2E tests run against the built backend (`cd backend && npm run build`) and isolated PostgreSQL `TEST_DATABASE_URL` (`next_binge_watch_test`) via `cd e2e && npx playwright test`.
- Keep tests independent, repeatable, self-validated, and focused on critical user journeys without duplicating unit-test permutations.
</rules>

<requirements>
- FR1–FR5: Verify authenticated access, hidden guest navigation link, direct URL and Person Profile redirect-to-login preserving `?personId=`, and pre-selected vs. empty launch flows.
- FR6–FR14: Verify person autocomplete with photo, name, country, and `custom_list_people` tags, keyboard navigation, duplicate prevention, Search disabled below 2 people, enabled at 2, and hard cap at 5.
- FR15–FR23: Verify full and partial cast/crew collaboration ranking, contributor roles, empty state, primary/custom Series list badges, list-status filtering (`All` / `Not in my lists` / `In my lists`), quick list persistence across reload, bilingual (`en` ↔ `pt-BR`) rendering, and mobile (`375px`) layout without horizontal overflow.
</requirements>

## Subtasks

- [x] 6.1 Inspect existing E2E specs (`e2e/helpers/authHelper.ts`, `e2e/custom-watchlists.spec.ts`, `e2e/user-authentication.spec.ts`) to align auth setup, API mocking/fixtures, and test conventions.
- [x] 6.2 Create `e2e/people-collaborations.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04`.
- [x] 6.3 Ensure PostgreSQL is running (`cd backend && npm run db:up`), build backend (`npm run build`), and execute `cd e2e && npx playwright test people-collaborations.spec.ts` followed by the full E2E suite `npx playwright test`.

## Implementation details

Follow the E2E scenarios and test setup rules defined in `tasks/prd-people-collaborations/techspec.md` under **Testing approach → E2E tests**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-09
- AC-10
- AC-11
- AC-12

## Task tests

### Unit tests (if applicable)

Not applicable for this task (covered in Tasks 1.0–5.0).

### Integration tests (if applicable)

Not applicable for this task (covered in Task 2.0).

### E2E tests (if applicable)

- [x] E2E-01 - Unauthenticated visitor redirect from `/collaborations` and Person Profile CTA
- [x] E2E-02 - Full collaboration flow from empty nav entry: search with `custom_list_people` tags, 2–5 bounds, and full/partial cast+crew results
- [x] E2E-03 - Cross-referenced list badges, list-status filtering (`Not in my lists` / `In my lists`), and quick-adding a series to a list
- [x] E2E-04 - Bilingual (`en` ↔ `pt-BR`), mobile (`375px`), and keyboard accessibility check

## Relevant files

- `e2e/people-collaborations.spec.ts` (new)
- `e2e/helpers/authHelper.ts` (reused)
- `e2e/playwright.config.ts` (reused)
