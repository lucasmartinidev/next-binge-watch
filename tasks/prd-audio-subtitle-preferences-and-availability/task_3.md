# Task 3.0: Extend backend Series Streaming Availability domain with dubbed/subtitle language metadata

## Overview

Extend Series Streaming Availability types, SQL persistence, validation, partial-PATCH update helper, and presenter with `dubbedLanguages`, `subtitleLanguages`, and `subtitledOnly`, verifying consistency checks and Layer 2 series profile cache invalidation.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines and every function `<= 30` lines.
- Enforce `subtitledOnly` vs `dubbedLanguages` consistency on both `POST` and partial `PATCH` updates.
- Maintain `>= 80%` coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR8: Support optional `dubbedLanguages`, `subtitleLanguages`, and `subtitledOnly` on availability records.
- FR9: Validate language codes against the curated catalog, deduplicate arrays, and reject `subtitledOnly: true` with non-empty `dubbedLanguages`.
- FR11: Ensure creating/updating language metadata invalidates cached Layer 2 series profiles immediately.
</requirements>

## Subtasks

- [x] 3.1 Update `backend/src/types/seriesAvailability.ts` adding `dubbedLanguages`, `subtitleLanguages`, and `subtitledOnly` to stored, response, create, and update types.
- [x] 3.2 Update `backend/src/data/seriesAvailabilityQueries.ts`, `seriesAvailabilityRowMapper.ts`, and `seriesAvailabilityRepository.ts` to select, insert, update, and map the 3 language columns.
- [x] 3.3 Update `backend/src/services/seriesAvailabilityValidation.ts`, `seriesAvailabilityUpdateHelper.ts`, and `seriesAvailabilityOrdering.ts` to validate create and partial-update payloads (including merged `subtitledOnly` conflict checks) and present the 3 fields.
- [x] 3.4 Add unit tests (`UT-03`) and HTTP integration tests (`IT-02`, `IT-03`) verifying persistence, conflict rejection, legacy row defaults, and Layer 2 series cache invalidation.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> Data models -> `SeriesStreamingAvailability`**
- **Implementation design -> API endpoints -> `POST /api/series/:seriesId/availability` and `PATCH /api/series/:seriesId/availability/:entryId`**
- **Technical considerations -> Known risks** (partial PATCH contradiction).

## Related acceptance criteria

- AC-05
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

- [x] UT-03 - `seriesAvailabilityUpdateHelper` validates partial PATCH consistency

### Integration tests

- [x] IT-02 - `POST/PATCH /api/series/:id/availability` with language metadata & conflict check
- [x] IT-03 - Updating availability language metadata invalidates Layer 2 `user_series_profile_cache`

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/src/types/seriesAvailability.ts`
- `backend/src/data/seriesAvailabilityQueries.ts`
- `backend/src/data/seriesAvailabilityRowMapper.ts`
- `backend/src/data/seriesAvailabilityRepository.ts`
- `backend/src/services/seriesAvailabilityValidation.ts`
- `backend/src/services/seriesAvailabilityValidation.test.ts`
- `backend/src/services/seriesAvailabilityUpdateHelper.ts`
- `backend/src/services/seriesAvailabilityOrdering.ts`
- `backend/src/services/seriesAvailabilityService.test.ts`
- `backend/src/routes/seriesAvailabilityRoutes.test.ts`
- `backend/src/routes/userResponseCacheInvalidation.test.ts`
