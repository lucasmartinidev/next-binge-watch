# Task 1.0: Database migration for list visibility and direct list shares

## Overview

Create the reversible PostgreSQL migration adding `visibility` (default `'private'`) to `user_lists` and creating `list_shares`, update `testDatabase.ts` and `userListRepository` / `userListMapper` to surface `visibility` and `sharedWithCount`, and verify rollback and constraints.

<skills>
### Skill compliance

No project frontend skills apply to this backend database task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: reversible `node-pg-migrate` migrations in `backend/migrations/`, ≤ 100 lines/file, ≤ 30 lines/function, no comments, zero `any`, and ≥ 80% coverage.
</rules>

<requirements>
- FR1: Add `visibility` (`'private' | 'selected' | 'friends' | 'public'`, default `'private'`) to `user_lists` preserving all existing primary and custom lists safely, and persist explicit direct shares in `list_shares` cascading on list or user deletion.
</requirements>

## Subtasks

- [x] 1.1 Create `backend/migrations/1765200000000_shared-lists.ts` adding `visibility` with `CHECK` constraint to `user_lists` and creating `list_shares` with PK and recipient index, plus clean reversible `down`.
- [x] 1.2 Update `backend/src/data/testDatabase.ts` (`list_shares` truncate), `backend/src/data/userListMapper.ts`, `backend/src/data/userListRepository.ts`, and `backend/src/services/listResponseMapper.ts` to read `visibility` and `sharedWithCount`.
- [x] 1.3 Add PostgreSQL integration tests in `backend/src/data/migrationSharedLists.test.ts` validating defaults on existing lists, `CHECK` constraints, and rollback (`IT-01`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Data models (`PostgreSQL schema`)**, and **Development sequencing → Build order (step 1)**.

## Related acceptance criteria

- AC-01

## Task tests

### Unit tests (if applicable)

Not applicable (schema migration verified via PostgreSQL integration tests).

### Integration tests (if applicable)

- [x] IT-01 - Reversible migration `1765200000000_shared-lists` defaults, constraints, and rollback

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/migrations/1765200000000_shared-lists.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/userListMapper.ts`
- `backend/src/data/userListRepository.ts`
- `backend/src/services/listResponseMapper.ts`
- `backend/src/data/migrationSharedLists.test.ts`
