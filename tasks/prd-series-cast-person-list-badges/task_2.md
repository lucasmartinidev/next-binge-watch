# Task 2.0: Hydrate cast and crew people-list memberships in `SeriesService`

## Overview

Extend `CastMember` and `CrewMember` contracts with `lists: ListBadgeSummary[]`, collect distinct person IDs across cast and crew in `SeriesService`, perform a single batched `ListMembershipService.getPersonBadgesMap` lookup for authenticated viewers, and pass `referencedPersonIds` into `upsertSeriesProfile`.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines and every function/method `<= 30` lines (`extract backend/src/services/seriesPersonIds.ts` so `seriesService.ts` stays within limit).
- Never use `any`, comments, or blank lines inside functions; keep parameters `<= 3`.
- Maintain `>= 80%` test coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR1: Authenticated series profile responses include each cast and crew member's custom people lists (`[]` when none).
- FR2: Unauthenticated series profile responses return `lists: []` without querying personal memberships or failing.
- FR3: A person appearing in multiple roles receives consistent `lists` on every credit entry.
- FR4: Returned people lists preserve deterministic alphabetical ordering from `queryPersonMemberships`.
</requirements>

## Subtasks

- [x] 2.1 Add `lists: ListBadgeSummary[]` to `CastMember` and `CrewMember` in `backend/src/types/series.ts`.
- [x] 2.2 Create `backend/src/services/seriesPersonIds.ts` with pure helpers `collectSeriesPersonIds` and `collectProfilePersonIds`.
- [x] 2.3 Update `mapCast` and `mapCrew` in `backend/src/services/seriesMapper.ts` and `buildSeriesProfile` in `backend/src/services/seriesProfileMapper.ts` to populate `lists` from an optional `Map<number, ListBadgeSummary[]>`.
- [x] 2.4 Update `SeriesService` in `backend/src/services/seriesService.ts` to batch-fetch `getPersonBadgesMap` for authenticated viewers and pass `referencedPersonIds` when calling `userCache.upsertSeriesProfile`.
- [x] 2.5 Add unit tests (`UT-04`) and HTTP integration tests (`IT-01`) covering authenticated, unauthenticated, multi-role, and cross-user isolation scenarios.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> Primary interfaces**
- **Implementation design -> Data models -> `CastMember`, `CrewMember`**
- **Implementation design -> API endpoints -> `GET /api/series/:id`**

## Related acceptance criteria

- AC-01
- AC-05
- AC-08

## Task tests

### Unit tests

- [x] UT-04 - `SeriesService` hydrates cast and crew `lists` in a single batched lookup

### Integration tests

- [x] IT-01 - `GET /api/series/:id` returns hydrated `cast[].lists` and `crew[].lists` for user

### E2E tests

Not applicable for this task (covered in Task 4.0).

## Relevant files

- `backend/src/types/series.ts`
- `backend/src/services/seriesPersonIds.ts` (new)
- `backend/src/services/seriesMapper.ts`
- `backend/src/services/seriesProfileMapper.ts`
- `backend/src/services/seriesService.ts`
- `backend/src/services/seriesService.test.ts`
- `backend/src/routes/userResponseCacheRoutes.test.ts`
