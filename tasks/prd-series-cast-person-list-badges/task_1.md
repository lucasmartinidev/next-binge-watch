# Task 1.0: Add `referenced_person_ids` migration and surgical Layer 2 series cache invalidation

## Overview

Extend `user_series_profile_cache` with a GIN-indexed `referenced_person_ids` column via a reversible migration, store cast and crew person IDs on series cache upserts, and update `UserResponseCacheRepository.deletePersonBadgesForUser` so personal people-list mutations surgically invalidate affected cached series profiles for that user.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep all backend files `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, and zero `any`.
- Manage PostgreSQL schema changes exclusively through a reversible `node-pg-migrate` migration in `backend/migrations/`.
- Do not statically import `backend/migrations/*.ts` from `backend/src/` tests (use runtime `path.resolve` + dynamic `import()`).
- Maintain `>= 80%` test coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR10: Updating a person's custom list memberships or removing a person from a custom list invalidates cached series profiles for that user containing that person.
- FR11: Renaming, recoloring, or deleting a custom people list invalidates affected cached series profiles for that user.
- FR12: Cache invalidation remains strictly scoped to the mutating user and never clears other users' cached series profiles or L1 catalog cache.
</requirements>

## Subtasks

- [ ] 1.1 Create reversible migration `backend/migrations/1765600000000_series-cache-person-ids.ts` adding `referenced_person_ids integer[] NOT NULL DEFAULT '{}'::integer[]`, GIN index `idx_user_series_cache_person_ids`, and truncating pre-existing cached series rows on `up()`.
- [ ] 1.2 Update `UpsertSeriesCacheInput`, `UPSERT_USER_SERIES_CACHE`, and add `DELETE_SERIES_BY_PERSON_FOR_USER` in `backend/src/data/userResponseCacheQueries.ts`.
- [ ] 1.3 Update `UserResponseCacheRepository.upsertSeriesProfile` and `deletePersonBadgesForUser` in `backend/src/data/userResponseCacheRepository.ts` to persist and surgically delete `user_series_profile_cache` rows by `referenced_person_ids`.
- [ ] 1.4 Add migration unit test (`UT-06`) and integration tests (`IT-02`, `IT-03`) verifying surgical user-scoped invalidation on person membership and people-list metadata changes.

## Implementation details

See `techspec.md` sections:
- **System architecture -> Component overview**
- **Implementation design -> Data models -> Database schema delta - `user_series_profile_cache`**
- **Integration points**
- **Technical considerations -> Known risks** (truncating stale pre-migration `user_series_profile_cache` rows).

## Related acceptance criteria

- AC-07

## Task tests

### Unit tests

- [ ] UT-06 - Migration `1765600000000_series-cache-person-ids` `up` and `down`

### Integration tests

- [ ] IT-02 - Person list membership mutation surgically invalidates `user_series_profile_cache`
- [ ] IT-03 - Renaming, recoloring, or deleting a custom people list refreshes cached series profile

### E2E tests

Not applicable for this task (covered in Task 4.0).

## Relevant files

- `backend/migrations/1765600000000_series-cache-person-ids.ts` (new)
- `backend/src/data/migrationSeriesCachePersonIds.test.ts` (new)
- `backend/src/data/userResponseCacheQueries.ts`
- `backend/src/data/userResponseCacheRepository.ts`
- `backend/src/data/userResponseCacheRepository.test.ts`
- `backend/src/routes/userResponseCacheInvalidation.test.ts`
