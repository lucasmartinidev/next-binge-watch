# Task 1.0: Create migration for the 3 user response JSONB tables (with GIN indexes), cache types, `.env` TTL, and test DB reset

## Overview

Provision `user_search_response_cache`, `user_series_profile_cache`, and `user_person_profile_cache` via a reversible `node-pg-migrate` migration with `ON DELETE CASCADE`, GIN indexes on `referenced_series_ids` / `referenced_person_ids`, and B-tree indexes on `series_id` and `expires_at`; define shared cache contracts and configurable 7-day TTL.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. All schema changes must be reversible `node-pg-migrate` TypeScript migrations under `backend/migrations/`; respect `<= 100` lines/file, `<= 30` lines/function, zero comments, and `>= 80%` test coverage.
</rules>

<requirements>
- FR1: Three dedicated PostgreSQL JSONB user response cache tables with composite PKs (`user_id` + domain keys + `locale`), `ON DELETE CASCADE`, GIN indexes, and configurable 7-day TTL.
</requirements>

## Subtasks

- [ ] 1.1 Create reversible migration `backend/migrations/1765500000000_user-response-cache.ts` creating `user_search_response_cache`, `user_series_profile_cache`, and `user_person_profile_cache` with all constraints and GIN/B-tree indexes.
- [ ] 1.2 Create `backend/src/types/cache.ts` defining `CacheHeaderStatus`, `CachedResult<T>`, and `UserCacheInvalidator`.
- [ ] 1.3 Add `userResponseTtlMs` (`USER_RESPONSE_CACHE_TTL_MS`, default 7 days) to `backend/src/config/tvmazeCacheConfig.ts` and `backend/.env.example`.
- [ ] 1.4 Update `backend/src/data/testDatabase.ts` to truncate all 3 user cache tables in `resetTestDatabase`.
- [ ] 1.5 Add migration/schema verification test in `backend/src/data/migrationUserResponseCache.test.ts`.

## Implementation details

Follow "Data models" and "Primary interfaces" in `tasks/prd-user-response-cache-invalidation/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-06

## Task tests

### Unit tests (if applicable)

- N/A (validated via config unit tests and PostgreSQL migration integration test).

### Integration tests (if applicable)

- [ ] IT-01 - Migration `1765500000000_user-response-cache` schema, FK `ON DELETE CASCADE`, and GIN indexes

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/migrations/1765500000000_user-response-cache.ts`
- `backend/src/types/cache.ts`
- `backend/src/config/tvmazeCacheConfig.ts`
- `backend/.env.example`
- `backend/src/data/testDatabase.ts`
- `backend/src/data/migrationUserResponseCache.test.ts`
