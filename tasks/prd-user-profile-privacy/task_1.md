# Task 1.0: Database migration, backfill, and automatic profile initialization

## Overview

Create the reversible PostgreSQL migration for `user_profiles` with privacy-first defaults and backfill for existing accounts, wire automatic default profile initialization into initial admin seeding and new user creation, and update test database cleanup.

<skills>
### Skill compliance

No project frontend skills apply to this backend database task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: reversible `node-pg-migrate` migrations in `backend/migrations/`, ≤ 100 lines per file, ≤ 30 lines per function, no comments, no `any`, strict `===`/`!==`, `async/await` non-blocking I/O, and ≥ 80% test coverage.
</rules>

<requirements>
- FR1: Store `user_id`, `display_name` (max 60), `bio` (max 280), `avatar_color` (8-color palette, default `'cyan'`), `country` (ISO-2 uppercase), and the 7 granular visibility columns with privacy-first defaults (`display_name` and `avatar` default `'public'`; `bio`, `country`, `member_since`, `stats`, and `subscriptions` default `'private'`).
- FR3: Backfill existing users during migration and automatically initialize a default profile record for every newly created user and seeded initial admin.
</requirements>

## Subtasks

- [x] 1.1 Create `backend/migrations/1764900000000_user-profiles.ts` implementing reversible `up` (table, `ON DELETE CASCADE` FK, `CHECK` constraints, defaults, and `INSERT ... SELECT ... ON CONFLICT DO NOTHING` backfill) and `down` (`dropTable('user_profiles')`).
- [x] 1.2 Create `backend/src/data/userProfileSeed.ts` exporting `ensureUserProfileForUser(runner, userId)` and invoke it inside `seedInitialAdmin` (`backend/src/data/initialAdminSeed.ts`) and `UserRepository.createWithPrimaryLists` (`backend/src/data/userRepository.ts`).
- [x] 1.3 Update `backend/src/data/testDatabase.ts` to include `user_profiles` in `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- [x] 1.4 Add PostgreSQL integration tests in `backend/src/data/migrationUserProfiles.test.ts` covering migration `up`/`down`/re-`up`, backfill defaults, and automatic creation on user creation and initial admin seeding (`IT-01`, `IT-02`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Data models (`user_profiles`)**, and **Development sequencing → Build order (step 1)**.

## Related acceptance criteria

- AC-02

## Task tests

### Unit tests (if applicable)

Not applicable (schema migration and PostgreSQL seeding behavior are validated via integration tests against `TEST_DATABASE_URL`).

### Integration tests (if applicable)

- [x] IT-01 - Reversible migration `1764900000000_user-profiles` backfill and rollback
- [x] IT-02 - Automatic profile creation on `UserManagementService.createUser` and `seedInitialAdmin`

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/migrations/1764900000000_user-profiles.ts`
- `backend/src/data/userProfileSeed.ts`
- `backend/src/data/initialAdminSeed.ts`
- `backend/src/data/userRepository.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/migrationUserProfiles.test.ts`
