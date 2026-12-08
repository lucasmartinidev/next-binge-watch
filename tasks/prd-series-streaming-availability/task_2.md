# Task 2.0: Define backend types, bilingual i18n error messages, validation, and availability ordering

## Overview

Define the backend TypeScript contracts for collaborative series streaming availability, extend `SeriesProfile`, add localized `seriesAvailability.*` error keys in `en` and `pt-BR`, and implement the pure input validation (`seriesAvailabilityValidation.ts`) and derived status/ordering (`seriesAvailabilityOrdering.ts`) modules with isolated unit tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Place DTO contracts in `backend/src/types/` and pure validation/ordering helpers in `backend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, guard clauses, named constants, strict `===`/`!==`, immutable array sorting, and zero `any`.
- Reuse `calendarDate.ts` (`parseCalendarDate`, `getTodayCalendarDate`) from Delivery 2 for timezone-safe `current`/`upcoming`/`past` classification.
- Write fast, repeatable FIRST unit tests (`UT-01`, `UT-02`) with `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1, FR2, FR3: Validate optional past/present/future `availableFrom`/`availableTo`, `availableTo >= availableFrom`, and ISO 3166-1 alpha-2 `countryCode` (default `"BR"`); derive `availabilityStatus` (`current` | `upcoming` | `past`) against today in `APP_TIMEZONE`.
- FR8, FR9: Compute `canManage` (`ADMIN` or matching `createdByUserId`) and sort entries deterministically (`current` with subscribed first → `upcoming` by soonest `availableFrom` → `past` by latest `availableTo`).
- FR13: Provide complete `en` and `pt-BR` localization for all backend `seriesAvailability.*` error keys.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/types/seriesAvailability.ts` and extend `backend/src/types/series.ts` adding `streamingAvailability: SeriesStreamingAvailability[]` to `SeriesProfile`.
- [x] 2.2 Update `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts` with all `seriesAvailability.*` keys (`notFound`, `forbidden`, `serviceInactive`, `invalidCountryCode`, `invalidAvailableFrom`, `invalidAvailableTo`, `availableToBeforeFrom`, `invalidUpdate`, `duplicateOpenEntry`).
- [x] 2.3 Create `backend/src/services/seriesAvailabilityValidation.ts` and `seriesAvailabilityValidation.test.ts` covering `UT-01` (future/past dates, `availableTo >= availableFrom`, default `"BR"` and ISO-2 validation).
- [x] 2.4 Create `backend/src/services/seriesAvailabilityOrdering.ts` and `seriesAvailabilityOrdering.test.ts` covering `UT-02` (`current`/`upcoming`/`past` derivation, `canManage` computation for anonymous/`USER`/creator/`ADMIN`, and subscribed-first deterministic sorting).
- [x] 2.5 Run `npm test` (targeting `seriesAvailabilityValidation.test.ts`, `seriesAvailabilityOrdering.test.ts`, and `messages.test.ts`) from `backend/`.

## Implementation details

See `techspec.md` sections **Implementation design > Data models (`SeriesStreamingAvailability`, `CreateSeriesAvailabilityInput`, `UpdateSeriesAvailabilityInput`, `ApiErrorResponse`)** and **Development sequencing > Build order (step 2)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-04
- AC-05
- AC-07

## Task tests

### Unit tests

- [x] UT-01 - `seriesAvailabilityValidation`: validates optional past/present/future dates, `availableTo >= availableFrom`, and ISO-2 `countryCode`
- [x] UT-02 - `seriesAvailabilityOrdering`: derives `current`/`upcoming`/`past`, computes `canManage`, and sorts subscribed-first

### Integration tests

Not applicable to Task 2.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 2.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-series-streaming-availability/techspec.md`
- `backend/src/types/seriesAvailability.ts` (new)
- `backend/src/types/series.ts` (modified)
- `backend/src/types/messageKey.ts` (modified)
- `backend/src/i18n/enMessages.ts` (modified)
- `backend/src/i18n/ptBrMessages.ts` (modified)
- `backend/src/i18n/messages.test.ts`
- `backend/src/services/calendarDate.ts` (from Delivery 2)
- `backend/src/services/seriesAvailabilityValidation.ts` (new)
- `backend/src/services/seriesAvailabilityValidation.test.ts` (new)
- `backend/src/services/seriesAvailabilityOrdering.ts` (new)
- `backend/src/services/seriesAvailabilityOrdering.test.ts` (new)
