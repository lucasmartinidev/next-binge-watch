# Task 6.0: Playwright E2E tests for private contact circles

## Overview

Implement end-to-end Playwright tests validating private circle CRUD, many-to-many friend assignment, zero-collateral circle deletion, **My Friends** circle + text filtering, strict owner-only privacy isolation (`404` on foreign circle UUID), atomic cleanup on Unfriend/Block, and bilingual responsive layouts.

<skills>
### Skill compliance

No specific frontend implementation skill applies to Playwright E2E specs; prioritize accessible roles and labels consistent with WCAG 2.1 Level AA.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: E2E tests live under `e2e/`, follow FIRST/independent setup against `TEST_DATABASE_URL`, ≤ 100 lines/file and ≤ 30 lines/function.
</rules>

<requirements>
- FR1–FR14: Full-stack verification of circle CRUD, many-to-many assignment, circle filtering, strict privacy isolation, automatic cleanup on Unfriend/Block, and `en`/`pt-BR` responsive rendering.
</requirements>

## Subtasks

- [x] 6.1 Create `e2e/user-friend-circles.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04`.
- [x] 6.2 Build `backend/` (`npm run build`), ensure PostgreSQL 18.7 is running, and run `cd e2e && npx playwright test user-friend-circles.spec.ts` plus full regression suite.

## Implementation details

Follow `techspec.md` sections **Testing approach → E2E tests (`E2E-01`–`E2E-04`)** and **Development sequencing → Build order (step 6)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests (if applicable)

Not applicable (covered in Tasks 2.0–5.0).

### Integration tests (if applicable)

Not applicable (covered in Tasks 1.0 and 3.0).

### E2E tests (if applicable)

- [x] E2E-01 - Circle CRUD, duplicate validation, many-to-many assignment, and zero-collateral delete
- [x] E2E-02 - My Friends circle filtering (`All`, circle chip, `Uncategorized`) combined with text search
- [x] E2E-03 - Strict owner-only privacy isolation and automatic cleanup on Unfriend/Block
- [x] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) Circles tab and modals

## Relevant files

- `e2e/user-friend-circles.spec.ts`
