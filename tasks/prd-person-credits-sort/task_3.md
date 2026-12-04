# Task 3.0: Add `GET /api/people/:id` HTTP integration test and validate backend build

## Overview

Extend the backend HTTP integration test suite in `backend/src/routes/catalogRoutes.test.ts` to verify that `GET /api/people/:id` returns recency-sorted `castCredits` and `crewCredits` with intact PostgreSQL watchlist badges over HTTP, then run the full backend test suite (with coverage thresholds) and TypeScript production build.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:

- Run integration tests against PostgreSQL 18.7 (`TEST_DATABASE_URL`) via `openTestDatabase()`, mocking only the external HTTP `fetchFn` boundary for TVmaze.
- Before completing backend changes, run `npm test` (≥ 80% coverage) and `npm run build` from `backend/`.
- No deviations.
</rules>

<requirements>
- FR1: `GET /api/people/:id` returns `castCredits` sorted by descending `premieredYear`.
- FR2: `GET /api/people/:id` returns `crewCredits` sorted by descending `premieredYear`.
- FR3: Same-year credits in the HTTP response break ties by full `premiered` date descending.
- FR5: Undated credits (`premieredYear: null`) appear at the end of their respective lists in the HTTP response.
- FR7: Authenticated watchlist `lists` badges remain accurately attached to each sorted credit in the HTTP response without altering the `PersonProfile` schema.
</requirements>

## Subtasks

- [ ] 3.1 Add integration test `IT-01` in `backend/src/routes/catalogRoutes.test.ts` exercising `GET /api/people/:id` (authenticated with a watchlisted series in PostgreSQL and mocked TVmaze `fetchFn` returning out-of-order cast/crew credits with same-year tie-breaker and `null` premiere date).
- [ ] 3.2 Start PostgreSQL (`npm run db:up` in `backend/`), run `npm test` (confirming all unit/integration tests pass with ≥ 80% coverage) and `npm run build` in `backend/`.
- [ ] 3.3 Stop PostgreSQL (`npm run db:down` in `backend/`) if started only for verification and verify `git status` is clean of temporary artifacts.

## Implementation details

See `techspec.md` sections **Implementation design > API endpoints**, **Testing approach > Integration tests**, and **Development sequencing > Build order**. Depends on Task 2.0.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-05
- AC-07

## Task tests

### Unit tests

Covered in Tasks 1.0 and 2.0.

### Integration tests

- [ ] IT-01 - `GET /api/people/:id` returns recency-sorted `castCredits` and `crewCredits` with badges

### E2E tests

Not applicable per `techspec.md`.

## Relevant files

- `tasks/prd-person-credits-sort/prd.md`
- `tasks/prd-person-credits-sort/techspec.md`
- `backend/src/routes/catalogRoutes.test.ts`
- `backend/src/routes/personRoutes.ts`
- `backend/src/services/personService.ts`
- `backend/src/services/personCreditSort.ts`
