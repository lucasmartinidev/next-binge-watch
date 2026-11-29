# Task 1.0: Backend collaboration contracts, localized errors, validation & aggregation engine

## Overview

Define the backend TypeScript contracts, bilingual validation error keys (`en` and `pt-BR`), pure input validation helpers for person suggestions and collaboration searches (2–5 distinct people), and the pure cast/crew collaboration aggregation and ranking engine with comprehensive unit tests.

<skills>
### Skill compliance

No `.agents/skills/` implementation skills apply to this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read. Relevant constraints:
- Non-test `.ts` files `<= 100` lines; functions `<= 30` lines; `<= 3` parameters; zero blank lines inside functions; zero unnecessary comments; extracted named constants (`MIN_COLLABORATION_PEOPLE`, `MAX_COLLABORATION_PEOPLE`, `DEFAULT_SUGGEST_LIMIT`, `MAX_SUGGEST_LIMIT`).
- Strict TypeScript (`const`, `===`/`!==`, zero `any`, immutable array sorting via `[...items].sort(...)`).
- Pure domain logic placed under `backend/src/services/` and contracts under `backend/src/types/`.
- Vitest unit tests under `backend/src/services/*.test.ts` following FIRST and AAA/Given-When-Then with `>= 80%` coverage.
</rules>

<requirements>
- FR6: Validate non-empty person suggestion queries (`1–100` chars) and suggestion limits (`1–10`, default `10`).
- FR10, FR12: Strictly validate collaboration search inputs to allow only `2–5` distinct positive integer person IDs.
- FR15, FR16: Aggregate both cast and crew credits across selected people and retain only TV series with `>= 2` participating selected people.
- FR17: Rank/group results by `matchCount` descending (full matches first, then partial matches), breaking ties by `rating` descending (`null` last), `seriesName` ascending, and `seriesId` ascending.
- FR18, FR19: Deduplicate per-person credits per series while preserving distinct cast/crew roles, order contributors by the input `personIds` order, and return an empty array when no shared series exist.
</requirements>

## Subtasks

- [x] 1.1 Create `backend/src/types/collaboration.ts` with all collaboration domain and HTTP payload types.
- [x] 1.2 Add `collaborations.*` message keys to `backend/src/types/error.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts` and verify existing i18n message tests pass.
- [x] 1.3 Implement `backend/src/services/collaborationValidation.ts` (`parseSuggestQuery`, `parseSuggestLimit`, `validateCollaborationPersonIds`).
- [x] 1.4 Implement `backend/src/services/collaborationAggregator.ts` (`aggregateCollaborations`) handling cast/crew normalization, per-person credit deduplication, `>= 2` match filtering, contributor ordering, and deterministic sorting.
- [x] 1.5 Add unit tests in `backend/src/services/collaborationValidation.test.ts` and `backend/src/services/collaborationAggregator.test.ts` covering `UT-01` through `UT-05`, and run `cd backend && npm test && npm run build`.

## Implementation details

Follow the contracts, validation rules, error keys, TVmaze-to-contract field mappings, and aggregation/sorting rules defined in `tasks/prd-people-collaborations/techspec.md` under **Implementation design → Primary interfaces**, **Data models**, and **API endpoints**.

## Related acceptance criteria

- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-11

## Task tests

### Unit tests (if applicable)

- [x] UT-01 - `collaborationValidation` rejects non-array, `< 2`, `> 5`, non-integer, and duplicate `personIds`
- [x] UT-02 - `collaborationValidation` parses `q` and `limit` (default 10, bounds 1–10)
- [x] UT-03 - `collaborationAggregator` computes full and partial matches across cast and crew
- [x] UT-04 - `collaborationAggregator` sorts by `matchCount` desc, `rating` desc, `seriesName` asc
- [x] UT-05 - `collaborationAggregator` returns empty list when selected people share no series

### Integration tests (if applicable)

Not applicable for this task (covered in Task 2.0).

### E2E tests (if applicable)

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/src/types/collaboration.ts` (new)
- `backend/src/types/error.ts` (modified)
- `backend/src/i18n/enMessages.ts` (modified)
- `backend/src/i18n/ptBrMessages.ts` (modified)
- `backend/src/i18n/messages.test.ts` (verified)
- `backend/src/services/collaborationValidation.ts` (new)
- `backend/src/services/collaborationValidation.test.ts` (new)
- `backend/src/services/collaborationAggregator.ts` (new)
- `backend/src/services/collaborationAggregator.test.ts` (new)
