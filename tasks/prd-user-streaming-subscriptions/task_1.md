# Task 1.0: Create PostgreSQL migration, `APP_TIMEZONE` configuration, and reusable `calendarDate` helper

## Overview

Create the reversible `node-pg-migrate` migration for `user_streaming_subscriptions` (enforcing status/end-date invariants, date ordering, pricing/currency/notes bounds, cascading user deletion, `ON DELETE RESTRICT` catalog links, and per-service active uniqueness), update `testDatabase.ts`, document optional `APP_TIMEZONE` in `backend/.env.example`, and implement the reusable `calendarDate.ts` helper for timezone-safe `YYYY-MM-DD` validation and "today" evaluation.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend/database-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Manage all PostgreSQL schema changes through reversible `node-pg-migrate` migrations in `backend/migrations/`.
- Document optional environment variables (`APP_TIMEZONE=America/Sao_Paulo`) in `backend/.env.example` without hardcoding secrets.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Follow FIRST testing principles (repeatable with injected timestamps/timezone, isolated `TEST_DATABASE_URL`, `>= 80%` coverage).
- No deviations.
</rules>

<requirements>
- FR1, FR2: Persist `user_streaming_subscriptions` with UUID primary key, `user_id` (`ON DELETE CASCADE`), `streaming_service_id` (`ON DELETE RESTRICT`), derived `status` (`active`/`inactive`), `start_date`, optional `end_date`, `renewal_period`, optional non-negative `price`, `currency` (`BRL` default), optional `notes` (`<= 500` chars), and database check constraints for status/end-date consistency and `end_date >= start_date`.
- FR3, FR4: Enforce at most one active subscription per `(user_id, streaming_service_id)` via partial unique index `WHERE status = 'active'`, while permitting multiple inactive historical rows.
- Timezone-safe calendar dates: Validate exact `YYYY-MM-DD` real calendar dates and compute server "today" in configurable `APP_TIMEZONE` (default `America/Sao_Paulo`).
</requirements>

## Subtasks

- [x] 1.1 Create reversible migration `backend/migrations/1764600000000_user-streaming-subscriptions.ts` defining `user_streaming_subscriptions`, check constraints (`chk_user_subscriptions_status_end_date`, `chk_user_subscriptions_date_order`), partial unique index `idx_user_subscriptions_active_unique`, listing index, and service FK index (dropping cleanly in `down`).
- [x] 1.2 Update `backend/src/data/testDatabase.ts` to include `user_streaming_subscriptions` in `TRUNCATE TABLE ... CASCADE` inside `resetTestDatabase`.
- [x] 1.3 Document `APP_TIMEZONE=America/Sao_Paulo` in `backend/.env.example` and create `backend/src/config/timezoneConfig.ts` returning the configured or default timezone.
- [x] 1.4 Create `backend/src/services/calendarDate.ts` exporting `parseCalendarDate` and `getTodayCalendarDate(now?, timeZone?)` plus unit tests in `backend/src/services/calendarDate.test.ts` covering `UT-01` (invalid calendar dates, timestamps, and 22:30 BRT vs. next-day UTC boundary).
- [x] 1.5 Add migration/constraint integration test (`IT-08`) verifying check constraints, partial active uniqueness, and `up`/`down` reversibility against `TEST_DATABASE_URL`, then run `npm run migrate:test:up`, `npm test` (targeting the new tests), and `npm run build` from `backend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Backend)**, **Implementation design > Data models (Database schema: `user_streaming_subscriptions`)**, **Technical considerations > Key decisions**, and **Development sequencing > Build order (step 1)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04

## Task tests

### Unit tests

- [x] UT-01 - `calendarDate`: validates real `YYYY-MM-DD` dates and computes today in configured `APP_TIMEZONE`

### Integration tests

- [x] IT-08 - Migration `up` / `down` reversibility and PostgreSQL check/unique constraints

### E2E tests

Not applicable to Task 1.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `backend/migrations/1764600000000_user-streaming-subscriptions.ts` (new)
- `backend/src/data/testDatabase.ts` (modified)
- `backend/.env.example` (modified)
- `backend/src/config/timezoneConfig.ts` (new)
- `backend/src/services/calendarDate.ts` (new)
- `backend/src/services/calendarDate.test.ts` (new)
