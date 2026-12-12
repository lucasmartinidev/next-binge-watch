# Task 1.0: Database migration for private contact circles and memberships

## Overview

Create the reversible PostgreSQL migration for `friend_circles` and `friend_circle_members` with per-owner case-insensitive name uniqueness, palette color and length constraints, and `ON DELETE CASCADE` foreign keys, update test database cleanup, and verify rollback and constraints.

<skills>
### Skill compliance

No project frontend skills apply to this backend database task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: reversible `node-pg-migrate` migrations in `backend/migrations/`, ≤ 100 lines per file, ≤ 30 lines per function, no comments, zero `any`, and ≥ 80% coverage.
</rules>

<requirements>
- FR1, FR3, FR5: Persist owner-scoped circles (trimmed name 1–50 unique case-insensitively per owner, 8-color palette default `'cyan'`, optional description <= 140) and many-to-many `(circle_id, friend_user_id)` memberships cascading cleanly on circle or user deletion.
</requirements>

## Subtasks

- [ ] 1.1 Create `backend/migrations/1765100000000_friend-circles.ts` implementing reversible `up` (`friend_circles`, `friend_circle_members`, `idx_friend_circles_owner_lower_name`, and lookup indexes) and `down`.
- [ ] 1.2 Update `backend/src/data/testDatabase.ts` to include `friend_circle_members` and `friend_circles` in `resetTestDatabase`.
- [ ] 1.3 Add PostgreSQL integration tests in `backend/src/data/migrationFriendCircles.test.ts` validating `up`/`down`/re-`up`, per-owner case-insensitive uniqueness, and `CHECK` constraints (`IT-01`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Data models (`PostgreSQL schema`)**, and **Development sequencing → Build order (step 1)**.

## Related acceptance criteria

- AC-01

## Task tests

### Unit tests (if applicable)

Not applicable (database schema and constraints are verified via integration tests against `TEST_DATABASE_URL`).

### Integration tests (if applicable)

- [ ] IT-01 - Reversible migration `1765100000000_friend-circles` constraints and rollback

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/migrations/1765100000000_friend-circles.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/migrationFriendCircles.test.ts`
