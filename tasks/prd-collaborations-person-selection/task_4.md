# Task 4.0: End-to-End tests and full regression validation

## Overview

Create the Playwright end-to-end test suite verifying all user flows across Series Profile, Custom People Lists (`custom_list_people`), and the Collaborations Explorer (including the 8-person cap, deduplication, 1-person and multi-person handoffs without auto-search, deep-link reload hydration, unauthenticated login redirect preservation, bilingual `en`/`pt-BR` copy, keyboard navigation, and responsive viewports), align any existing E2E assertions referencing the previous 5-person cap, and run full backend, frontend, and Playwright verification.

<skills>
### Skill compliance

No runtime code skill in `.agents/skills/` applies to this E2E verification task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:
- Keep Playwright E2E specs under `e2e/` outside `frontend/` and `backend/`.
- Follow `tests.md`: independent, repeatable, self-validated E2E scenarios testing critical user journeys from the browser perspective without brittle styling assertions.
- Follow `AGENTS.md`: ensure `backend/` is built (`npm run build`) and PostgreSQL 18.7 is running (`npm run db:up`) before running Playwright (`cd e2e && npx playwright test`), and verify `frontend/` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`) and `backend/` (`npm test`, `npm run build`) all pass cleanly.
</rules>

<requirements>
- FR1–FR18: End-to-end verification of the expanded 8-person limit, unified selection mode across Series Profile and Custom People Lists, pre-populated handoff without auto-search, reload/auth redirect resilience, localization, keyboard operability, and responsive layout.
</requirements>

## Subtasks

- [ ] 4.1 Review `e2e/people-collaborations.spec.ts` and update any assertions referencing the previous 5-person maximum (`5`) to `8`.
- [ ] 4.2 Create `e2e/collaborations-person-selection.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04` with deterministic mocked TVmaze/API fixtures where needed and real PostgreSQL-backed auth and custom people lists.
- [ ] 4.3 Run full validation across all applications: `backend/` (`npm run db:up`, `npm test`, `npm run build`), `frontend/` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`), and `e2e/` (`npx playwright test`), confirming 0 failures and `>= 80%` coverage.

## Implementation details

Follow [techspec.md](techspec.md) sections **Testing approach → E2E tests (`E2E-01`–`E2E-04`)** and **Development sequencing → Build order (Step 5)**.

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

## Task tests

### Unit tests (if applicable)

Not applicable (covered in Tasks 1.0 and 2.0).

### Integration tests (if applicable)

Not applicable (covered in Tasks 1.0, 2.0, and 3.0).

### E2E tests (if applicable)

- [ ] E2E-01 - Series Profile Cast & Crew selection (with deduplication) handoff to Collaborations (no auto-search)
- [ ] E2E-02 - Custom People List (`custom_list_people`) selection handoff (1 person & multi-person) and Cancel
- [ ] E2E-03 - 8-person cap enforcement, deep-link reload hydration, and unauthenticated redirect preservation
- [ ] E2E-04 - Bilingual (`en` / `pt-BR`), keyboard navigation, and mobile (`375px`) responsiveness

## Relevant files

- `e2e/collaborations-person-selection.spec.ts`
- `e2e/people-collaborations.spec.ts`
