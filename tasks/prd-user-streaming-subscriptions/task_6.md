# Task 6.0: Add Playwright E2E suite and run full-stack verification

## Overview

Create the Playwright end-to-end test suite `e2e/user-streaming-subscriptions.spec.ts` validating personal streaming subscriptions end-to-end against the real compiled backend, Vite frontend, and isolated PostgreSQL test database, then run full backend, frontend, and E2E test suites and builds to confirm zero regressions.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to Playwright E2E specs (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Place E2E tests in root `e2e/` outside `frontend/` and `backend/`, following `e2e/user-authentication.spec.ts` and `e2e/streaming-services-catalog.spec.ts` patterns.
- Keep `e2e/user-streaming-subscriptions.spec.ts` deterministic, readable, and compliant with JS/TS rules (strict `===`, no `any`, no comments).
- Ensure `backend/` is built (`npm run build`) and PostgreSQL 18.7 is running (`npm run db:up`) before running `npx playwright test` from `e2e/`.
- Verify `backend/` (`npm test`, `npm run build`), `frontend/` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`), and `e2e/` (`npx playwright test`) all pass cleanly.
- No deviations.
</rules>

<requirements>
- FR1–FR15: Validate active & historical subscription creation, estimated monthly spend summary (`monthly` + `yearly / 12` + unpriced note), duplicate active conflict rejection, inactivation with mandatory `endDate`, re-subscription preserving history, editing and deletion, admin-deactivated service resilience, strict multi-user isolation, unauthenticated redirect, bilingual `en`/`pt-BR` rendering, and desktop/mobile responsiveness.
</requirements>

## Subtasks

- [x] 6.1 Create `e2e/user-streaming-subscriptions.spec.ts` implementing `E2E-01` (active monthly + yearly + unpriced + historical inactive contracts and exact `R$ 75,90` monthly spend summary), `E2E-02` (duplicate active conflict rejection, inactivation with mandatory `endDate`, and re-subscription preserving history), `E2E-03` (edit persistence, delete confirmation, and resilience after `ADMIN` deactivates a subscribed service), and `E2E-04` (multi-user isolation between `User A` and `User B`, unauthenticated redirect to `/login`, bilingual `en`/`pt-BR` checks, and `1280x720` / `375x812` zero horizontal overflow).
- [x] 6.2 Run full backend validation (`cd backend && npm test && npm run build`) and frontend validation (`cd frontend && npm test && npm run lint && npm run typecheck && npm run build`).
- [x] 6.3 Run the complete Playwright E2E suite (`cd e2e && npx playwright test`) against the isolated test database and verify every spec passes cleanly.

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

Not applicable to Task 6.0 (covered in Tasks 1.0, 2.0, 3.0, 4.0, and 5.0).

### Integration tests

Not applicable to Task 6.0 (covered in Tasks 1.0 and 3.0).

### E2E tests

- [x] E2E-01 - User creates active monthly & yearly subscriptions + historical inactive contract and verifies monthly spend summary
- [x] E2E-02 - User tries duplicate active subscription (blocked), inactivates active with `endDate`, and re-subscribes preserving history
- [x] E2E-03 - User edits & deletes a subscription; admin-deactivated service stays manageable on existing contract
- [x] E2E-04 - Multi-user isolation (`User A` vs `User B`), bilingual `en`/`pt-BR`, and responsive `1280×720` / `375×812` layout

## Relevant files

- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `e2e/user-streaming-subscriptions.spec.ts` (new)
- `e2e/playwright.config.ts`
- `e2e/user-authentication.spec.ts` (reference pattern)
