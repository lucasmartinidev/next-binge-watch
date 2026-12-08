# Task 4.0: Create frontend types, `seriesAvailabilityApi` client, bilingual dictionaries, utils, and `useSeriesAvailability` hook

## Overview

Create the frontend data, localization, partitioning/validation, and hook layer for the Collaborative Series Streaming Availability Catalog: TypeScript DTOs (extending `SeriesProfile`), `seriesAvailabilityApi.ts`, `en`/`pt-BR` dictionary modules, pure `seriesAvailabilityUtils.ts`, and `useSeriesAvailability` hook with unit tests.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Encapsulate all HTTP calls in `frontend/src/services/seriesAvailabilityApi.ts`; manage optimistic/refreshed state and lazy-loaded active catalog options inside `useSeriesAvailability`; keep partitioning (`current`/`upcoming`/`past`), `"Leaving on"` detection, and date validation in pure TypeScript helpers (`seriesAvailabilityUtils.ts`) rather than `useEffect`.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Direct all API calls exclusively through `apiRequest` in `frontend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, immutable updates, and zero `any`.
- Localize 100% of new UI strings in both `en` and `pt-BR`.
- Write FIRST-compliant Vitest unit tests (`UT-05`, `UT-06`) and verify `npm run lint` and `npm run typecheck` from `frontend/`.
- No deviations.
</rules>

<requirements>
- FR6–FR13: Provide typed frontend client functions for public read and authenticated create/update/delete, pure partitioning of `current`/`upcoming`/`past` entries + `"Leaving on"` future date check + `availableTo >= availableFrom` client validation, and complete `en` and `pt-BR` copy (including `"Former user"` fallback and unauthenticated sign-in prompt).
</requirements>

## Subtasks

- [ ] 4.1 Create `frontend/src/types/seriesAvailability.ts` and extend `frontend/src/types/series.ts` adding `streamingAvailability: SeriesStreamingAvailability[]` to `SeriesProfile`.
- [ ] 4.2 Create `frontend/src/services/seriesAvailabilityApi.ts` and `seriesAvailabilityApi.test.ts` covering `UT-05`.
- [ ] 4.3 Create `frontend/src/i18n/seriesAvailabilityEn.ts` and `frontend/src/i18n/seriesAvailabilityPtBR.ts` and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [ ] 4.4 Create `frontend/src/components/series/seriesAvailabilityUtils.ts` and `seriesAvailabilityUtils.test.ts` covering `UT-06` (`current`/`upcoming`/`past` partitioning, future `"Leaving on"` highlight check, `availableTo >= availableFrom` validation allowing future dates).
- [ ] 4.5 Create `frontend/src/hooks/useSeriesAvailability.ts` initializing from `SeriesProfile.streamingAvailability`, lazy-loading active catalog options (`listActiveStreamingServices`) for the Add/Edit modal, and exposing `createEntry`, `updateEntry`, and `deleteEntry`.
- [ ] 4.6 Run `npm test` (targeting `seriesAvailabilityApi.test.ts` and `seriesAvailabilityUtils.test.ts`), `npm run lint`, and `npm run typecheck` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Implementation design > Primary interfaces**, **Implementation design > Data models**, and **Development sequencing > Build order (step 4)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-07

## Task tests

### Unit tests

- [ ] UT-05 - `seriesAvailabilityApi`: sends expected endpoints, HTTP methods, query params, and locale headers
- [ ] UT-06 - `seriesAvailabilityUtils`: partitions `current`/`upcoming`/`past`, flags future `"Leaving on"`, validates dates

### Integration tests

Not applicable to Task 4.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 4.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-series-streaming-availability/techspec.md`
- `frontend/src/types/seriesAvailability.ts` (new)
- `frontend/src/types/series.ts` (modified)
- `frontend/src/services/seriesAvailabilityApi.ts` (new)
- `frontend/src/services/seriesAvailabilityApi.test.ts` (new)
- `frontend/src/i18n/seriesAvailabilityEn.ts` (new)
- `frontend/src/i18n/seriesAvailabilityPtBR.ts` (new)
- `frontend/src/i18n/en.ts` (modified)
- `frontend/src/i18n/ptBR.ts` (modified)
- `frontend/src/components/series/seriesAvailabilityUtils.ts` (new)
- `frontend/src/components/series/seriesAvailabilityUtils.test.ts` (new)
- `frontend/src/hooks/useSeriesAvailability.ts` (new)
- `frontend/src/services/streamingServiceApi.ts` (from Delivery 1)
