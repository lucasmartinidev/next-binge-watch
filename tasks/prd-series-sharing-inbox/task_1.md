# Task 1.0: Database migration for series shares with active deduplication index

## Overview

Create the reversible PostgreSQL migration defining `series_shares` with cached series snapshot columns, optional `<= 280` note constraint, partial unique index for active anti-spam deduplication (`WHERE dismissed_at IS NULL`), and inbox lookup index, update `testDatabase.ts`, and verify rollback and constraints.

<skills>
### Skill compliance

No project frontend skills apply to this backend database task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: reversible `node-pg-migrate` migrations in `backend/migrations/`, ≤ 100 lines/file, ≤ 30 lines/function, no comments, zero `any`, and ≥ 80% coverage.
</rules>

<requirements>
- FR2, FR4: Persist one-way friend series recommendations with cached catalog snapshot columns, `note <= 280`, non-self check, partial unique index preventing duplicate active recommendations while allowing re-share after dismissal, and `ON DELETE CASCADE` on user deletion.
</requirements>

## Subtasks

- [x] 1.1 Create `backend/migrations/1765300000000_series-shares.ts` implementing reversible `up` (`series_shares`, `idx_series_shares_active_unique`, `idx_series_shares_inbox`) and `down`.
- [x] 1.2 Update `backend/src/data/testDatabase.ts` to include `series_shares` in `resetTestDatabase`.
- [x] 1.3 Add PostgreSQL integration tests in `backend/src/data/migrationSeriesShares.test.ts` verifying constraints, active partial unique index vs post-dismiss re-insert, and rollback (`IT-01`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Data models (`PostgreSQL schema`)**, and **Development sequencing → Build order (step 1)**.

## Related acceptance criteria

- AC-01
- AC-02

## Task tests

### Unit tests (if applicable)

Not applicable (schema migration verified via PostgreSQL integration tests).

### Integration tests (if applicable)

- [x] IT-01 - Reversible migration `1765300000000_series-shares` constraints, partial unique index, and rollback

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/migrations/1765300000000_series-shares.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/migrationSeriesShares.test.ts`
