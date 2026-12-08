# Task 6.0: Add Playwright E2E suite and run full-stack verification

## Overview

Create the Playwright end-to-end test suite `e2e/series-streaming-availability.spec.ts` validating public reading, collaborative contributions, open-ended duplicate protection, creator/`ADMIN` moderation vs. non-creator denial, subscribed platform highlighting alongside Delivery 3 private watch logs, deleted-contributor resilience, and bilingual responsive layout, then run full regression suites across `backend/`, `frontend/`, and `e2e/`.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to Playwright E2E specs (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Place E2E tests in root `e2e/` outside `frontend/` and `backend/`.
- Keep `e2e/series-streaming-availability.spec.ts` deterministic, readable, and compliant with JS/TS rules (strict `===`, no `any`, no comments).
- Ensure `backend/` is built (`npm run build`) and PostgreSQL 18.7 is running (`npm run db:up`) before running `npx playwright test` from `e2e/`.
- Verify `backend/` (`npm test`, `npm run build`), `frontend/` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`), and `e2e/` (`npx playwright test`) all pass cleanly.
- No deviations.
</rules>

<requirements>
- FR1–FR13: Validate public `SeriesProfileView` availability display (`current`/`upcoming`/collapsible `past`), authenticated creation with default `BR` and future dates, duplicate open-ended conflict alert, creator & `ADMIN` edit/delete vs. non-creator `USER` restrictions, subscribed platform badge distinct from Delivery 3 personal watch log, deleted contributor `"Former user"` fallback, bilingual `en`/`pt-BR` rendering, and desktop/mobile responsiveness.
</requirements>

## Subtasks

- [ ] 6.1 Create `e2e/series-streaming-availability.spec.ts` implementing `E2E-01` (public visitor reads sorted `Current`, `Upcoming`, and collapsible `Past` availability with sign-in prompt and zero mutation controls), `E2E-02` (authenticated user adds Netflix with future removal date + KOCOWA, duplicate open-ended entry blocked, `"Subscribed"` badge clearly distinct from Delivery 3 `"My Streaming Watch Log"`), `E2E-03` (creator edits/deletes own entry, another `USER` sees no Edit/Delete and cannot mutate, `ADMIN` moderates any entry, `"Former user"` renders after contributor deletion), and `E2E-04` (`en`/`pt-BR` toggle, collapsible `aria-expanded` & Escape modal close, `1280x720` / `375x812` zero horizontal overflow).
- [ ] 6.2 Run full backend validation (`cd backend && npm test && npm run build`) and frontend validation (`cd frontend && npm test && npm run lint && npm run typecheck && npm run build`).
- [ ] 6.3 Run the complete Playwright E2E suite (`cd e2e && npx playwright test`) against the isolated test database and verify every spec passes cleanly.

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

## Task tests

### Unit tests

Not applicable to Task 6.0 (covered in Tasks 2.0, 3.0, 4.0, and 5.0).

### Integration tests

Not applicable to Task 6.0 (covered in Tasks 1.0 and 3.0).

### E2E tests

- [ ] E2E-01 - Public visitor sees sorted `"Where to Watch / Availability"` on `SeriesProfileView` with sign-in prompt
- [ ] E2E-02 - Authenticated user adds Netflix (future removal date) + KOCOWA, duplicate open entry blocked, subscribed badge distinct from private Watch Log
- [ ] E2E-03 - Creator edits/deletes own entry; another `USER` sees no Edit/Delete; `ADMIN` moderates any entry; deleted contributor falls back cleanly
- [ ] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`1280×720` & `375×812`) layout and keyboard accessibility

## Relevant files

- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-series-streaming-availability/techspec.md`
- `e2e/series-streaming-availability.spec.ts` (new)
- `e2e/playwright.config.ts`
- `e2e/user-authentication.spec.ts` (reference pattern)
