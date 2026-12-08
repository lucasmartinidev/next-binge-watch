# Task 4.0: Create frontend types, API client, bilingual dictionaries, utils, and `useSeriesWatchStreamings` hook

## Overview

Create the frontend data, localization, filtering, and hook foundation for Personal Series Watch Streamings: TypeScript DTOs (extending `WatchlistItem`, `SeriesProfile`, and `UpdateSeriesListsInput`), `watchStreamingApi.ts` + updated `listService.ts`, `en`/`pt-BR` dictionary modules, pure subscription-grouping & watchlist-filtering helpers (`watchStreamingUtils.ts`), and `useSeriesWatchStreamings` hook with unit tests.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Encapsulate all HTTP calls in `frontend/src/services/`; isolate async fetching and mutation state inside `useSeriesWatchStreamings`; keep grouping, validation, and watchlist filtering in pure TypeScript helpers (`watchStreamingUtils.ts`) rather than `useEffect`.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Direct all API traffic through `apiRequest` in `frontend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, immutable array operations, and zero `any`.
- Localize 100% of new UI strings in both `en` and `pt-BR`.
- Write FIRST-compliant Vitest unit tests (`UT-07`, `UT-08`) and verify `npm run lint` and `npm run typecheck` from `frontend/`.
- No deviations.
</rules>

<requirements>
- FR8, FR9, FR13: Group active catalog platforms into `"My Active Subscriptions"` first (using Delivery 2 `activeServiceIds`) vs. `"Other Services"`, and provide pure filtering of `WatchlistItem[]` by `All`, `My Active Subscriptions`, specific `streamingServiceId`, or `No Streaming Linked`.
- FR10, FR11, FR15: Provide typed client calls for `watchStreamingApi` and extended `updateSeriesLists`, plus complete `en` and `pt-BR` copy.
</requirements>

## Subtasks

- [ ] 4.1 Create `frontend/src/types/watchStreaming.ts` and extend `frontend/src/types/watchlist.ts`, `frontend/src/types/series.ts`, and `frontend/src/types/list.ts`.
- [ ] 4.2 Create `frontend/src/services/watchStreamingApi.ts`, update `frontend/src/services/listService.ts` (`updateSeriesLists` forwarding optional `watchStreaming`), and add `frontend/src/services/watchStreamingApi.test.ts` covering `UT-07`.
- [ ] 4.3 Create `frontend/src/i18n/watchStreamingsEn.ts` and `frontend/src/i18n/watchStreamingsPtBR.ts` and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [ ] 4.4 Create `frontend/src/components/streaming/watchStreamingUtils.ts` (subscription grouping, client-side status-date validation, pure `filterWatchlistByStreaming`) and `watchStreamingUtils.test.ts` covering `UT-08`.
- [ ] 4.5 Create `frontend/src/hooks/useSeriesWatchStreamings.ts` loading active catalog services (`listActiveStreamingServices`), active subscription IDs (`listSubscriptions('active')`), and series watch streaming entries, exposing `createEntry`, `updateEntry`, and `deleteEntry`.
- [ ] 4.6 Run `npm test` (targeting `watchStreamingApi.test.ts` and `watchStreamingUtils.test.ts`), `npm run lint`, and `npm run typecheck` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Implementation design > Primary interfaces**, **Implementation design > Data models**, and **Development sequencing > Build order (step 4)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

- [ ] UT-07 - `watchStreamingApi` & `listService.updateSeriesLists`: sends expected payloads, URLs, and locale
- [ ] UT-08 - `watchStreamingUtils`: groups active subscriptions first and filters `WatchlistItem[]` cleanly

### Integration tests

Not applicable to Task 4.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 4.0 (covered in Task 7.0).

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `frontend/src/types/watchStreaming.ts` (new)
- `frontend/src/types/watchlist.ts` (modified)
- `frontend/src/types/series.ts` (modified)
- `frontend/src/types/list.ts` (modified)
- `frontend/src/services/watchStreamingApi.ts` (new)
- `frontend/src/services/watchStreamingApi.test.ts` (new)
- `frontend/src/services/listService.ts` (modified)
- `frontend/src/i18n/watchStreamingsEn.ts` (new)
- `frontend/src/i18n/watchStreamingsPtBR.ts` (new)
- `frontend/src/i18n/en.ts` (modified)
- `frontend/src/i18n/ptBR.ts` (modified)
- `frontend/src/components/streaming/watchStreamingUtils.ts` (new)
- `frontend/src/components/streaming/watchStreamingUtils.test.ts` (new)
- `frontend/src/hooks/useSeriesWatchStreamings.ts` (new)
- `frontend/src/services/streamingServiceApi.ts` (from Delivery 1)
- `frontend/src/services/subscriptionApi.ts` (from Delivery 2)
