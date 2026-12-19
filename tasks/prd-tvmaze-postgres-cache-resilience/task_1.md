# Task 1.0: Create PostgreSQL JSONB migration for all 9 TVmaze cache tables and update test database reset

## Overview

Provision the 9 dedicated PostgreSQL JSONB tables (with primary keys and `expires_at` indexes) for every TVmaze endpoint via a reversible `node-pg-migrate` migration and ensure `resetTestDatabase` truncates them cleanly between tests.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. All PostgreSQL schema changes must live in reversible TypeScript migrations under `backend/migrations/`, respecting `<= 100` lines/file, `<= 30` lines/function, zero comments, and `>= 80%` test coverage.
</rules>

<requirements>
- FR3: Dedicated PostgreSQL JSONB tables for all 9 TVmaze endpoints with `fetched_at` and `expires_at` timestamps and indexes.
</requirements>

## Subtasks

- [x] 1.1 Create reversible migration `backend/migrations/1765400000000_tvmaze-postgres-cache.ts` (and helper SQL builder if needed to keep files `<= 100` lines) creating `tvmaze_search_shows_cache`, `tvmaze_search_people_cache`, `tvmaze_shows_cache`, `tvmaze_show_crew_cache`, `tvmaze_show_akas_cache`, `tvmaze_people_cache`, `tvmaze_person_cast_credits_cache`, `tvmaze_person_crew_credits_cache`, and `tvmaze_shows_page_cache` with `expires_at` indexes.
- [x] 1.2 Update `backend/src/data/testDatabase.ts` to include all 9 TVmaze cache tables in `resetTestDatabase`.
- [x] 1.3 Add integration test `backend/src/data/migrationTvmazeCache.test.ts` validating schema columns, primary keys, and indexes on `TEST_DATABASE_URL`.

## Implementation details

Follow the PostgreSQL schema definitions and table list in `tasks/prd-tvmaze-postgres-cache-resilience/techspec.md` under "Data models".

## Related acceptance criteria

- AC-01
- AC-02
- AC-06

## Task tests

### Unit tests (if applicable)

- N/A (schema migration verified via integration test against real PostgreSQL).

### Integration tests (if applicable)

- [x] IT-01 - Migration `1765400000000_tvmaze-postgres-cache` up/down and schema verification

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/migrations/1765400000000_tvmaze-postgres-cache.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/migrationTvmazeCache.test.ts`
