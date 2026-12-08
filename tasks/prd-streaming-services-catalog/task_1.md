# Task 1.0: Create PostgreSQL migration, Brazilian catalog seed, and test-DB reset

## Overview

Create the reversible `node-pg-migrate` migration for the `streaming_services` table, extract an idempotent Brazilian streaming services seed helper, and integrate `streaming_services` truncation and re-seeding into `testDatabase.ts` so local development, PostgreSQL integration tests, and Playwright E2E suites start with a deterministic seeded catalog.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend/database-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Manage all PostgreSQL schema changes through reversible `node-pg-migrate` migrations in `backend/migrations/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Use `async/await` for database operations and keep `backend/` independent from `frontend/`.
- Follow FIRST testing principles against isolated `TEST_DATABASE_URL` with `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1: Persist `streaming_services` with UUID primary key, trimmed non-empty case-insensitive unique `name` (1–120 chars), `website_url`, optional `logo_url`, non-empty ISO-2 `countries` defaulting to `['BR']`, `is_active` defaulting to `TRUE`, and timestamps.
- FR9: Seed the 6 initial major Brazilian streaming services (`Apple TV+`, `Disney+`, `Globoplay`, `Max`, `Netflix`, `Prime Video`) with official website URLs, `logo_url = NULL`, `countries = ['BR']`, and `is_active = TRUE`.
- FR10: Ensure seeded rows behave identically to administrator-created rows and reset cleanly across test runs.
</requirements>

## Subtasks

- [x] 1.1 Create `backend/src/data/streamingServiceSeed.ts` defining the 6 seeded Brazilian streaming services and an idempotent `seedStreamingServices(db)` helper (`INSERT ... ON CONFLICT DO NOTHING`).
- [x] 1.2 Create reversible migration `backend/migrations/1764500000000_streaming-services-catalog.ts` defining `streaming_services`, check constraints, `idx_streaming_services_name_lower`, `idx_streaming_services_active_name`, and running the initial seed in `up` (dropping the table cleanly in `down`).
- [x] 1.3 Update `backend/src/data/testDatabase.ts` to include `streaming_services` in `TRUNCATE TABLE ... CASCADE` and invoke `seedStreamingServices(db)` inside `resetTestDatabase`.
- [x] 1.4 Add migration/schema constraint integration test (`IT-08`) verifying table constraints (case-insensitive unique name, non-empty `countries`), initial 6-row seed, and clean migration `up`/`down` reversibility against `TEST_DATABASE_URL`.
- [x] 1.5 Run `npm run migrate:test:up`, `npm test` (targeting the new test), and `npm run build` from `backend/` to verify schema and compilation.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Backend)**, **Implementation design > Data models (Database schema: `streaming_services` & Initial seed rows)**, and **Development sequencing > Build order (step 1)**.

## Related acceptance criteria

- AC-01
- AC-02

## Task tests

### Unit tests

Not applicable to Task 1.0 (covered in Tasks 2.0 and 3.0).

### Integration tests

- [x] IT-08 - Migration `up` / `down` reversibility and PostgreSQL schema constraints

### E2E tests

Not applicable to Task 1.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-streaming-services-catalog/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `backend/migrations/1764500000000_streaming-services-catalog.ts` (new)
- `backend/src/data/streamingServiceSeed.ts` (new)
- `backend/src/data/testDatabase.ts` (modified)
- `backend/src/data/migrationAuth.test.ts` (reference pattern)
