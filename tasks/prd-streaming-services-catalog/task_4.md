# Task 4.0: Create frontend types, API client, bilingual dictionaries, and admin hook

## Overview

Create the frontend data layer and localization foundation for the Admin Streaming Services Catalog: TypeScript DTOs, HTTP service module (`streamingServiceApi.ts`) with unit tests, `en`/`pt-BR` dictionary modules merged into the global i18n catalog, and the `useAdminStreamingServices` custom hook encapsulating fetch, filtering, loading/error/busy state, and CRUD mutations.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Encapsulate all HTTP communication inside `frontend/src/services/streamingServiceApi.ts`; encapsulate loading, error, filter, and mutation state inside `useAdminStreamingServices`; use `useEffect` strictly to synchronize external backend fetches; keep hook functions concise, pure, and immutable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep frontend API calls directed exclusively through `apiRequest` in `frontend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Localize 100% of new UI copy in both `en` and `pt-BR`.
- Write FIRST-compliant Vitest unit tests (`UT-09`) and verify `npm run lint` and `npm run typecheck` from `frontend/`.
- No deviations.
</rules>

<requirements>
- FR3, FR4, FR5, FR6, FR8, FR11: Provide typed frontend service methods for active catalog reads and admin listing (with `status` and `q` filters), creation, partial updates/status toggles, and deletion.
- FR13: Add complete `en` and `pt-BR` translation keys for navigation, filters, table/card columns, status badges, create/edit modal fields/hints, validation errors, empty states, and delete confirmation prompts.
</requirements>

## Subtasks

- [ ] 4.1 Create `frontend/src/types/streamingService.ts` defining `StreamingService`, `StreamingServiceStatusFilter`, `AdminListStreamingServicesFilter`, `CreateStreamingServiceInput`, and `UpdateStreamingServiceInput`.
- [ ] 4.2 Create `frontend/src/services/streamingServiceApi.ts` exporting `listActiveStreamingServices`, `listAdminStreamingServices`, `createStreamingService`, `updateStreamingService`, and `deleteStreamingService` via `apiRequest`.
- [ ] 4.3 Create `frontend/src/services/streamingServiceApi.test.ts` covering `UT-09` (endpoint paths, HTTP methods, query string serialization for `status`/`q`, and locale headers).
- [ ] 4.4 Create `frontend/src/i18n/streamingServicesEn.ts` and `frontend/src/i18n/streamingServicesPtBR.ts` and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [ ] 4.5 Create `frontend/src/hooks/useAdminStreamingServices.ts` managing catalog list, search query, status filter, loading/error/busy state, and `load`, `createService`, `updateService`, `toggleActive`, and `deleteService` actions.
- [ ] 4.6 Run `npm test` (targeting `streamingServiceApi.test.ts`), `npm run lint`, and `npm run typecheck` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Implementation design > Primary interfaces**, **Implementation design > Data models**, and **Development sequencing > Build order (step 4)**.

## Related acceptance criteria

- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests

- [ ] UT-09 - `streamingServiceApi`: builds expected URLs, HTTP methods, query params, and locale headers

### Integration tests

Not applicable to Task 4.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 4.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-streaming-services-catalog/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `frontend/src/types/streamingService.ts` (new)
- `frontend/src/services/streamingServiceApi.ts` (new)
- `frontend/src/services/streamingServiceApi.test.ts` (new)
- `frontend/src/i18n/streamingServicesEn.ts` (new)
- `frontend/src/i18n/streamingServicesPtBR.ts` (new)
- `frontend/src/i18n/en.ts` (modified)
- `frontend/src/i18n/ptBR.ts` (modified)
- `frontend/src/hooks/useAdminStreamingServices.ts` (new)
- `frontend/src/services/apiClient.ts`
- `frontend/src/hooks/useAdminUsers.ts` (reference pattern)
