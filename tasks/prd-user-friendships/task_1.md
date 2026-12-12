# Task 1.0: Database migration for friendships, pending requests, and user blocks

## Overview

Create the reversible PostgreSQL migration defining `friend_requests`, `user_friendships`, and `user_blocks` with strict uniqueness, canonical pair ordering, self-reference prevention, and `ON DELETE CASCADE` foreign keys, update test database cleanup, and verify migration rollback and constraints.

<skills>
### Skill compliance

No project frontend skills apply to this backend database task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: reversible `node-pg-migrate` migrations in `backend/migrations/`, ≤ 100 lines per file, ≤ 30 lines per function, no comments, zero `any`, strict `===`/`!==`, `async/await` non-blocking I/O, and ≥ 80% test coverage.
</rules>

<requirements>
- FR5, FR8, FR9, FR11, FR12: Persist active pending friend requests (max 200-char optional message, single pending request per user pair in either direction), canonical symmetric mutual friendships (`user_low_id < user_high_id`), and directional user blocks (`blocker_id <> blocked_id`), all cascading on user deletion.
</requirements>

## Subtasks

- [ ] 1.1 Create `backend/migrations/1765000000000_user-friendships.ts` implementing reversible `up` (tables `friend_requests`, `user_friendships`, `user_blocks`, `CHECK` constraints, `idx_friend_requests_pair`, and lookup indexes) and `down` (dropping all three tables cleanly).
- [ ] 1.2 Update `backend/src/data/testDatabase.ts` to include `friend_requests`, `user_friendships`, and `user_blocks` in `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- [ ] 1.3 Add PostgreSQL integration tests in `backend/src/data/migrationFriendships.test.ts` validating migration `up`/`down`/re-`up`, self-reference `CHECK` constraints, canonical ordering (`user_low_id < user_high_id`), opposite-direction request uniqueness (`idx_friend_requests_pair`), and >200-char message rejection (`IT-01`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Data models (`PostgreSQL schema`)**, and **Development sequencing → Build order (step 1)**.

## Related acceptance criteria

- AC-02
- AC-05

## Task tests

### Unit tests (if applicable)

Not applicable (schema migration and PostgreSQL constraint behavior are validated via integration tests against `TEST_DATABASE_URL`).

### Integration tests (if applicable)

- [ ] IT-01 - Reversible migration `1765000000000_user-friendships` schema, constraints, and rollback

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/migrations/1765000000000_user-friendships.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/migrationFriendships.test.ts`
