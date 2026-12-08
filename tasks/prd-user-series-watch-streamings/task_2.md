# Task 2.0: Define backend types, bilingual i18n error messages, and status-dependent date validation

## Overview

Define the backend DTO contracts for personal series watch streamings, extend `WatchlistItem`, `SeriesProfile`, and `UpdateSeriesListsInput`, add localized `watchStreamings.*` error keys in `en` and `pt-BR`, and implement the pure status-dependent date validation module (`watchStreamingValidation.ts`) with isolated unit tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Place DTO contracts in `backend/src/types/` and pure domain validators in `backend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, guard clauses, named constants, strict `===`/`!==`, and zero `any`.
- Reuse `calendarDate.ts` (`parseCalendarDate`, `getTodayCalendarDate`) from Delivery 2 for timezone-safe date validation.
- Write fast, repeatable FIRST unit tests (`UT-01`–`UT-03`) with `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1, FR2: Validate `watchStatus` (`want_to_watch` | `watching` | `watched`) and status-dependent calendar date rules (`want_to_watch`: optional `startedAt` including future dates, `finishedAt` must be `null`; `watching`: required `startedAt <= today`, `finishedAt` must be `null`; `watched`: required `startedAt <= today` and `finishedAt <= today` with `finishedAt >= startedAt`).
- FR15: Provide complete `en` and `pt-BR` localization for all backend `watchStreamings.*` errors.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/types/watchStreaming.ts` and extend `backend/src/types/watchlist.ts` (`WatchlistItem.watchStreamings`), `backend/src/types/series.ts` (`SeriesProfile.watchStreamings`), and `backend/src/types/list.ts` (`UpdateSeriesListsInput.watchStreaming`).
- [x] 2.2 Update `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts` with all `watchStreamings.*` message keys (`notFound`, `serviceInactive`, `invalidStatus`, `invalidStartedAt`, `startedAtRequired`, `futureStartedAt`, `invalidFinishedAt`, `finishedAtRequired`, `finishedAtNotAllowed`, `futureFinishedAt`, `finishedBeforeStarted`, `invalidUpdate`, `seriesNotTracked`).
- [x] 2.3 Create `backend/src/services/watchStreamingValidation.ts` reusing `calendarDate.ts` and `validateUuid`.
- [x] 2.4 Create `backend/src/services/watchStreamingValidation.test.ts` covering `UT-01`, `UT-02`, and `UT-03` across all `want_to_watch`, `watching`, and `watched` boundaries.
- [x] 2.5 Run `npm test` (targeting `watchStreamingValidation.test.ts` and `messages.test.ts`) from `backend/`.

## Implementation details

See `techspec.md` sections **Implementation design > Data models (`SeriesWatchStreaming`, `CreateWatchStreamingInput`, `UpdateWatchStreamingInput`, `ApiErrorResponse`)** and **Development sequencing > Build order (step 2)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-08

## Task tests

### Unit tests

- [x] UT-01 - `watchStreamingValidation`: validates `want_to_watch` (optional future/past `startedAt`, null `finishedAt`)
- [x] UT-02 - `watchStreamingValidation`: validates `watching` (required non-future `startedAt`, null `finishedAt`)
- [x] UT-03 - `watchStreamingValidation`: validates `watched` (required non-future `startedAt`/`finishedAt`, `finishedAt >= startedAt`)

### Integration tests

Not applicable to Task 2.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 2.0 (covered in Task 7.0).

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `backend/src/types/watchStreaming.ts` (new)
- `backend/src/types/watchlist.ts` (modified)
- `backend/src/types/series.ts` (modified)
- `backend/src/types/list.ts` (modified)
- `backend/src/types/messageKey.ts` (modified)
- `backend/src/i18n/enMessages.ts` (modified)
- `backend/src/i18n/ptBrMessages.ts` (modified)
- `backend/src/i18n/messages.test.ts`
- `backend/src/services/calendarDate.ts` (from Delivery 2)
- `backend/src/services/watchStreamingValidation.ts` (new)
- `backend/src/services/watchStreamingValidation.test.ts` (new)
