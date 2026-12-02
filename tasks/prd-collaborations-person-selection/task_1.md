# Task 1.0: Backend: Expand collaboration limit to 8 people and add bounded upstream concurrency

## Overview

Raise `MAX_COLLABORATION_PEOPLE` from `5` to `8` across backend validation and localized error messages (`en` and `pt-BR`), and introduce a lightweight bounded-concurrency worker pool (`COLLABORATION_UPSTREAM_CONCURRENCY = 4`) inside `CollaborationService` so searching up to 8 uncached people stays resilient against TVmaze rate limits while preserving TTL caching and `partialData` degradation.

<skills>
### Skill compliance

No runtime code skill in `.agents/skills/` applies to this backend task (the `react` skill is frontend-only).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:
- Keep every non-test `.ts` file `<= 100` lines, every function/method `<= 30` lines, `<= 3` parameters, zero blank lines inside functions, zero unnecessary comments, zero `any`, and use named constants (`MAX_COLLABORATION_PEOPLE = 8`, `COLLABORATION_UPSTREAM_CONCURRENCY = 4`).
- Follow `node.md`: `async/await` only, non-blocking bounded concurrency, centralized `logger`, and strict one-way dependency flow (`routes → services → data`).
- Follow `tests.md` and `AGENTS.md`: run `npm test` (with `>= 80%` coverage across statements, branches, functions, and lines) and `npm run build` from `backend/`.
</rules>

<requirements>
- FR1: Update `MAX_COLLABORATION_PEOPLE` from `5` to `8` in the backend.
- FR2: Accept `2` to `8` unique valid person IDs on `POST /api/collaborations/search` and reject `< 2`, `> 8`, or duplicate IDs with updated localized validation messages in `en` and `pt-BR`.
</requirements>

## Subtasks

- [x] 1.1 Update `MAX_COLLABORATION_PEOPLE` from `5` to `8` in `backend/src/services/collaborationValidation.ts` and update `collaborations.maxPeopleExceeded` in `backend/src/i18n/enMessages.ts` and `backend/src/i18n/ptBrMessages.ts`.
- [x] 1.2 Create `backend/src/services/collaborationConcurrency.ts` exporting `COLLABORATION_UPSTREAM_CONCURRENCY = 4` and `mapWithConcurrency<T, R>`.
- [x] 1.3 Update `backend/src/services/collaborationService.ts` to execute `loadSelectedPeople` and flattened `(personId, creditType)` tasks in `loadAllCredits` through `mapWithConcurrency`, preserving `partialData`, `failedPersonIds`, and all-fail error propagation.
- [x] 1.4 Add `backend/src/services/collaborationConcurrency.test.ts` and update `collaborationValidation.test.ts`, `collaborationService.test.ts`, and `collaborationRoutes.test.ts` to cover `UT-01`–`UT-03` and `IT-01`; run `cd backend && npm test && npm run build`.

## Implementation details

Follow [techspec.md](techspec.md) sections **System architecture → Backend**, **Implementation design → Primary interfaces (`collaborationConcurrency.ts`)**, **Data models (`CollaborationSearchRequest`, `CollaborationSearchResponse`, `AppErrorEnvelope`)**, **API endpoints (`POST /api/collaborations/search`)**, and **Integration points (TVmaze Catalog API)**.

## Related acceptance criteria

- AC-01

## Task tests

### Unit tests (if applicable)

- [x] UT-01 - `collaborationValidation` accepts 2 through 8 unique IDs and rejects 1, 9, and duplicate IDs
- [x] UT-02 - `mapWithConcurrency` bounds active workers to limit and preserves result order
- [x] UT-03 - `CollaborationService` supports 8 people with bounded concurrency and `partialData` degradation

### Integration tests (if applicable)

- [x] IT-01 - `POST /api/collaborations/search` accepts 8 people and returns localized 400 error for 9 people

### E2E tests (if applicable)

Not applicable for this task (covered in Task 4.0).

## Relevant files

- `backend/src/services/collaborationValidation.ts`
- `backend/src/services/collaborationValidation.test.ts`
- `backend/src/services/collaborationConcurrency.ts`
- `backend/src/services/collaborationConcurrency.test.ts`
- `backend/src/services/collaborationService.ts`
- `backend/src/services/collaborationService.test.ts`
- `backend/src/routes/collaborationRoutes.test.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
