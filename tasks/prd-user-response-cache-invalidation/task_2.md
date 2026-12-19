# Task 2.0: Implement `UserResponseCacheRepository` and `UserCacheInvalidator` with surgical GIN invalidation and purging

## Overview

Implement parameterized PostgreSQL CRUD, GIN `@>` surgical deletion queries, expired-row purging, and the centralized `UserCacheInvalidator` facade mapping all 8 mutation domains.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Keep every file `<= 100` lines and every function `<= 30` lines (split query constants into `userResponseCacheQueries.ts`), use strictly parameterized SQL, named parameter objects (`<= 3` params), centralized `logger`, and zero circular dependencies.
</rules>

<requirements>
- FR1, FR2: Read/upsert operations supporting `expires_at > NOW()` and `calendar_date = $today` filtering.
- FR4–FR11: Surgical delete methods for single series/person, GIN array containment (`@>`), per-user scope, per-series global scope, and global catalog scope.
- FR13: `purgeExpired()` deleting rows where `expires_at <= NOW()`.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/data/userResponseCacheQueries.ts` containing parameterized SQL statements for read, atomic upsert, surgical GIN deletion, global deletion, and expiration purge.
- [x] 2.2 Create `backend/src/data/userResponseCacheRepository.ts` implementing `UserResponseCacheRepository`.
- [x] 2.3 Create `backend/src/data/userCacheInvalidator.ts` implementing `UserCacheInvalidator` with structured logging for every invalidation event.
- [x] 2.4 Write unit tests (`backend/src/data/userCacheInvalidator.test.ts`) and PostgreSQL integration tests (`backend/src/data/userResponseCacheRepository.test.ts`).

## Implementation details

Follow `UserResponseCacheRepository`, `UserCacheInvalidator`, and the "Complete Mutation-to-Invalidation Mapping" table in `tasks/prd-user-response-cache-invalidation/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-01 - `UserCacheInvalidator` dispatches exact surgical repository calls for all 8 domains

### Integration tests (if applicable)

- [x] IT-01 - `UserResponseCacheRepository` read/upsert, `calendar_date` filter, GIN `@>` surgical delete, and `purgeExpired`

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/data/userResponseCacheQueries.ts`
- `backend/src/data/userResponseCacheRepository.ts`
- `backend/src/data/userResponseCacheRepository.test.ts`
- `backend/src/data/userCacheInvalidator.ts`
- `backend/src/data/userCacheInvalidator.test.ts`
