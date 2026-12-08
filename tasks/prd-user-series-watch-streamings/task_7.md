# Task 7.0: Add Playwright E2E suite and run full-stack verification

## Overview

Create the Playwright end-to-end test suite `e2e/user-series-watch-streamings.spec.ts` validating personal watch streamings across `ListMembershipModal`, `SeriesProfileView`, `WatchlistView`, and `ListDetailView` against the real compiled backend, Vite frontend, and isolated PostgreSQL test database, then run full regression suites across `backend/`, `frontend/`, and `e2e/`.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to Playwright E2E specs (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Place E2E tests in root `e2e/` outside `frontend/` and `backend/`.
- Keep `e2e/user-series-watch-streamings.spec.ts` deterministic, readable, and compliant with JS/TS rules (strict `===`, no `any`, no comments).
- Ensure `backend/` is built (`npm run build`) and PostgreSQL 18.7 is running (`npm run db:up`) before running `npx playwright test` from `e2e/`.
- Verify `backend/` (`npm test`, `npm run build`), `frontend/` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`), and `e2e/` (`npx playwright test`) all pass cleanly.
- No deviations.
</rules>

<requirements>
- FR1–FR15: Validate atomic modal list + optional planned future streaming creation, `"My Active Subscriptions"` selector grouping, `watching`/`watched` date rules, multi-entry Series Profile history (add/edit/delete), shared badges across primary and custom lists, Watchlist/ListDetail streaming filters, custom-list removal preservation vs. untrack cascade deletion, multi-user isolation, bilingual `en`/`pt-BR` rendering, and desktop/mobile responsiveness.
</requirements>

## Subtasks

- [ ] 7.1 Create `e2e/user-series-watch-streamings.spec.ts` implementing `E2E-01` (subscribe to `Netflix` in `/subscriptions`, verify `"My Active Subscriptions"` grouping in `ListMembershipModal`, add series without streaming and with optional planned future `want_to_watch` date), `E2E-02` (add `watched` `Viki Rakuten` + `watching` `Netflix` on `SeriesProfileView`, verify ordering, date errors, edit, and delete), `E2E-03` (shared badges across Watchlist & custom list, all streaming filter modes, custom-list removal preservation vs. untrack cascade), and `E2E-04` (multi-user isolation, `en`/`pt-BR` checks, and `1280x720` / `375x812` zero horizontal overflow).
- [ ] 7.2 Run full backend validation (`cd backend && npm test && npm run build`) and frontend validation (`cd frontend && npm test && npm run lint && npm run typecheck && npm run build`).
- [ ] 7.3 Run the complete Playwright E2E suite (`cd e2e && npx playwright test`) against the isolated test database and verify every spec passes cleanly.

## Implementation details

See `techspec.md` sections **Testing approach > E2E tests**, **Development sequencing > Build order (step 6)**, and **Development sequencing > Technical dependencies**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

Not applicable to Task 7.0 (covered in Tasks 2.0, 3.0, 4.0, 5.0, and 6.0).

### Integration tests

Not applicable to Task 7.0 (covered in Tasks 1.0 and 3.0).

### E2E tests

- [ ] E2E-01 - Modal atomic flow: subscribed service highlighted first, add series without streaming and with planned `want_to_watch` date
- [ ] E2E-02 - Series Profile multi-entry flow: add `watched` (`Viki Rakuten`) + `watching` (`Netflix`), validate dates, edit & delete
- [ ] E2E-03 - Shared badges across primary & custom list, Watchlist/List streaming filters, custom-list removal vs. untrack cascade
- [ ] E2E-04 - Multi-user isolation, bilingual `en`/`pt-BR` rendering, and responsive `1280×720` / `375×812` layout

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `e2e/user-series-watch-streamings.spec.ts` (new)
- `e2e/playwright.config.ts`
- `e2e/user-authentication.spec.ts` (reference pattern)
