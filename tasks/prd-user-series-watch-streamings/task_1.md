# Task 1.0: Create PostgreSQL migration (`user_series_watch_streamings`) and update test-DB reset

## Overview

Create the reversible `node-pg-migrate` migration for `user_series_watch_streamings` with composite cascading deletion from `watchlist_items(user_id, series_id)`, protected `ON DELETE RESTRICT` catalog links to `streaming_services(id)`, and database check constraints mirroring all status-dependent date rules, and register the table in `testDatabase.ts`.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend/database-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Manage all PostgreSQL schema changes via reversible `node-pg-migrate` migrations in `backend/migrations/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Test against isolated `TEST_DATABASE_URL` following FIRST principles with `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1, FR2: Persist `user_series_watch_streamings` with UUID primary key, composite FK `(user_id, series_id) REFERENCES watchlist_items(user_id, series_id) ON DELETE CASCADE`, FK `streaming_service_id REFERENCES streaming_services(id) ON DELETE RESTRICT`, `watch_status` (`want_to_watch` | `watching` | `watched`), `started_at`, `finished_at`, and check constraint `chk_watch_streamings_status_dates`.
- FR4, FR7: Support multiple watch streaming rows per `(user_id, series_id)` and automatic cascade deletion when a series is removed from `watchlist_items`.
</requirements>

## Subtasks

- [x] 1.1 Create reversible migration `backend/migrations/1764700000000_user-series-watch-streamings.ts` defining `user_series_watch_streamings`, composite cascade FK, `ON DELETE RESTRICT` service FK, check constraint `chk_watch_streamings_status_dates`, and indexes `idx_watch_streamings_user_series` and `idx_watch_streamings_service_id` (dropping cleanly in `down`).
- [x] 1.2 Update `backend/src/data/testDatabase.ts` to include `user_series_watch_streamings` in `TRUNCATE TABLE ... CASCADE` inside `resetTestDatabase`.
- [x] 1.3 Add migration/constraint integration test (`IT-08`) verifying DB check constraints (invalid status/date tuples rejected directly), composite `ON DELETE CASCADE` from `watchlist_items`, and clean `up`/`down` reversibility against `TEST_DATABASE_URL`.
- [x] 1.4 Run `npm run migrate:test:up`, `npm test` (targeting the new test), and `npm run build` from `backend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Backend)**, **Implementation design > Data models (Database schema: `user_series_watch_streamings`)**, and **Development sequencing > Build order (step 1)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05

## Task tests

### Unit tests

Not applicable to Task 1.0 (covered in Tasks 2.0 and 3.0).

### Integration tests

- [x] IT-08 - Migration `up` / `down` reversibility and PostgreSQL check/FK constraints

### E2E tests

Not applicable to Task 1.0 (covered in Task 7.0).

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `backend/migrations/1764700000000_user-series-watch-streamings.ts` (new)
- `backend/src/data/testDatabase.ts` (modified)
