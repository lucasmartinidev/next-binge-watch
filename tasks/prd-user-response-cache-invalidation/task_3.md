# Task 3.0: Integrate Layer 2 read-through/write-through caching, daily rollover, and `partialData` guard into Search, Series, and Person services

## Overview

Update `SearchService`, `SeriesService`, and `PersonService` to check Layer 2 PostgreSQL user cache first for authenticated users, persist complete responses (with `referencedSeriesIds` / `referencedPersonIds` and `calendar_date`) while skipping `partialData: true` responses, preserve anonymous Layer 1 direct flow, and report accurate `CacheHeaderStatus`.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Keep services `<= 100` lines and methods `<= 30` lines (extract small cache helper functions if needed), maintain backwards-compatible method signatures or clean wrappers, and keep zero `any`.
</rules>

<requirements>
- FR2: Two-tier lookup (Layer 2 -> Layer 1 + user relational assembly -> write Layer 2 when `!partialData`), plus `calendar_date === today` check on Series Profile.
- FR3: Anonymous requests bypass Layer 2 read/write completely.
- FR12: Track Layer 1 telemetry (`hit` / `miss` / `stale`) to produce accurate `HIT-USER` / `HIT-CATALOG` / `MISS` / `STALE` status.
</requirements>

## Subtasks

- [x] 3.1 Add lightweight per-request Layer 1 outcome tracking hook on `TvmazeClient` / `TvmazeHttp` (e.g., via `AsyncLocalStorage` or callback tracker) so read services distinguish `HIT-CATALOG`, `MISS`, and `STALE` cleanly without polluting `TvmazeClient` return types.
- [x] 3.2 Update `backend/src/services/searchService.ts` to support Layer 2 read-through/write-through keyed by `(userId, type, queryHash, locale)`, extract `referencedSeriesIds`/`referencedPersonIds`, and echo the caller's trimmed `query` on `HIT-USER`.
- [x] 3.3 Update `backend/src/services/seriesService.ts` to support Layer 2 read-through/write-through keyed by `(userId, seriesId, locale)` with `calendar_date === today` (using `getTodayCalendarDate` + `loadTimezoneConfig`) and skip persistence when `partialData === true`.
- [x] 3.4 Update `backend/src/services/personService.ts` to support Layer 2 read-through/write-through keyed by `(userId, personId, locale)`, extract distinct `referencedSeriesIds` from cast+crew credits, and skip persistence when `partialData === true`.
- [x] 3.5 Add unit tests covering `UT-02`, `UT-03`, and `UT-04`.

## Implementation details

Follow the read-through flow and `CachedResult<T>` contract in `tasks/prd-user-response-cache-invalidation/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-02 - `SearchService` read-through/write-through, query echo preservation, and anonymous bypass
- [x] UT-03 - `SeriesService` daily `calendar_date` rollover and `partialData` skip guard
- [x] UT-04 - `PersonService` Layer 2 caching, `referencedSeriesIds` extraction, and `partialData` guard

### Integration tests (if applicable)

- N/A (route integration tests covered in Task 6.0).

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/data/tvmazeHttp.ts`
- `backend/src/data/tvmazeClient.ts`
- `backend/src/services/searchService.ts`
- `backend/src/services/seriesService.ts`
- `backend/src/services/personService.ts`
- `backend/src/services/searchService.test.ts`
- `backend/src/services/seriesService.test.ts`
- `backend/src/services/personService.test.ts`
