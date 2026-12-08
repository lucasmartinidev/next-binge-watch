# Task 1.0: Create PostgreSQL migration (`series_streaming_availability`) and update test-DB reset

## Overview

Create the reversible `node-pg-migrate` migration for `series_streaming_availability` (with `ON DELETE RESTRICT` catalog links, `ON DELETE SET NULL` contributor audit foreign keys, ISO-2 `country_code` check defaulting to `'BR'`, date-order check constraint, and partial unique index preventing duplicate open-ended availability listings), and update `testDatabase.ts`.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend/database-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Manage all PostgreSQL schema changes through reversible `node-pg-migrate` migrations in `backend/migrations/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Test against isolated `TEST_DATABASE_URL` following FIRST principles with `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1, FR3: Persist `series_streaming_availability` with UUID primary key, positive `series_id`, `streaming_service_id` (`ON DELETE RESTRICT`), ISO-2 `country_code` (default `'BR'`), optional `available_from`/`available_to` (`available_to >= available_from` when both present), and `created_by_user_id`/`updated_by_user_id` (`ON DELETE SET NULL`).
- FR4, FR5: Support multiple historical periods for the same `(series_id, streaming_service_id, country_code)` while enforcing at most one open-ended row (`WHERE available_to IS NULL`) via partial unique index.
</requirements>

## Subtasks

- [ ] 1.1 Create reversible migration `backend/migrations/1764800000000_series-streaming-availability.ts` defining `series_streaming_availability`, `ON DELETE RESTRICT` service FK, `ON DELETE SET NULL` creator/updater FKs, `chk_series_availability_date_order`, `idx_series_availability_open_unique`, `idx_series_availability_series_country`, and `idx_series_availability_service_id` (dropping cleanly in `down`).
- [ ] 1.2 Update `backend/src/data/testDatabase.ts` to include `series_streaming_availability` in `TRUNCATE TABLE ... CASCADE` inside `resetTestDatabase`.
- [ ] 1.3 Add migration/constraint integration test (`IT-07`) verifying date-order check, open-ended partial unique index, `ON DELETE SET NULL` contributor preservation, and clean `up`/`down` reversibility against `TEST_DATABASE_URL`.
- [ ] 1.4 Run `npm run migrate:test:up`, `npm test` (targeting the new test), and `npm run build` from `backend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Backend)**, **Implementation design > Data models (Database schema: `series_streaming_availability`)**, and **Development sequencing > Build order (step 1)**.

## Related acceptance criteria

- AC-02
- AC-03
- AC-06

## Task tests

### Unit tests

Not applicable to Task 1.0 (covered in Tasks 2.0 and 3.0).

### Integration tests

- [ ] IT-07 - Migration `up` / `down` reversibility and PostgreSQL check/unique/FK constraints

### E2E tests

Not applicable to Task 1.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-series-streaming-availability/techspec.md`
- `backend/migrations/1764800000000_series-streaming-availability.ts` (new)
- `backend/src/data/testDatabase.ts` (modified)
