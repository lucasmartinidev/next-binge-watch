# Task 3.0: Frontend collaboration contracts, API service, bilingual i18n & state hooks

## Overview

Create the frontend TypeScript contracts, HTTP API service (`collaborationService.ts`), bilingual i18n dictionaries (`en` and `pt-BR`), debounced abort-safe person suggestions hook (`usePersonSuggestions.ts`), and collaboration state/filtering/pre-selection hook (`useCollaborations.ts`) with full unit test coverage.

<skills>
### Skill compliance

- **`react` (`.agents/skills/react/SKILL.md`):** Load and follow all React 19 + TypeScript standards—custom hooks prefixed with `use`, HTTP access isolated in `frontend/src/services/`, `useEffect` restricted strictly to external synchronization (debounce timer, `AbortController`, and `?personId=` hydration), derived filter state/counts computed synchronously without `useEffect`, immutable state updates, and proper effect cleanup.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read. Relevant constraints:
- Non-test `.ts`/`.tsx` files `<= 100` lines; functions/hooks `<= 30` lines; `<= 3` parameters; zero blank lines inside functions; zero unnecessary comments; zero `any`.
- Keep all user-facing copy localized cleanly in `en` and `pt-BR`.
- Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` with `>= 80%` Vitest coverage.
</rules>

<requirements>
- FR4, FR5: Hydrate an optional pre-selected person from `?personId=<id>` (falling back to `getPersonProfile` when route state is absent) or start with an empty selection list.
- FR6: Debounce autocomplete queries (`300 ms`), cancel stale requests via `AbortController`, and avoid backend requests for blank queries.
- FR8, FR10, FR11, FR12, FR13, FR14: Prevent duplicate selections, cap selection at 5 people, support removing individual people or clearing all, and guard `runSearch()` so the backend is never called with `< 2` or `> 5` people.
- FR20, FR21, FR22: Derive filtered results and counts (`all`, `not_in_lists`, `in_lists`) synchronously and support in-place badge updates (`updateSeriesBadges`) after `PUT /api/series/:seriesId/lists` succeeds.
</requirements>

## Subtasks

- [x] 3.1 Create `frontend/src/types/collaboration.ts` mirroring the backend collaboration JSON contracts and defining `CollaborationListFilter`.
- [x] 3.2 Create `frontend/src/services/collaborationService.ts` (`suggestCollaborationPeople` and `searchCollaborations`) using `apiRequest`.
- [x] 3.3 Create `frontend/src/i18n/collaborationsEn.ts` and `frontend/src/i18n/collaborationsPtBR.ts` and merge them (plus `navCollaborations`) into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [x] 3.4 Implement `frontend/src/hooks/usePersonSuggestions.ts` with `300 ms` debounce, `AbortController` cleanup, and empty-query suppression.
- [x] 3.5 Implement `frontend/src/hooks/useCollaborations.ts` managing selected people (`2–5` bounds, deduplication, `?personId=` hydration), search execution guard, derived list filtering/counts, and in-place badge updates.
- [x] 3.6 Add unit tests in `frontend/src/services/collaborationService.test.ts` and `frontend/src/hooks/useCollaborations.test.tsx` covering `UT-08` and `UT-09` (plus debounce/abort behavior in `usePersonSuggestions`), and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.

## Implementation details

Follow the frontend data models, client interface, debounce/abort rules, URL hydration flow, and derived-filtering rules defined in `tasks/prd-people-collaborations/techspec.md` under **System architecture → Component overview**, **Implementation design → Primary interfaces**, and **Data models**.

## Related acceptance criteria

- AC-01
- AC-04
- AC-05
- AC-06
- AC-09
- AC-10
- AC-12

## Task tests

### Unit tests (if applicable)

- [x] UT-08 - `useCollaborations` enforces 2–5 bounds, duplicate prevention, and `?personId=` hydration
- [x] UT-09 - `useCollaborations` filters results (`all` / `not_in_lists` / `in_lists`) and updates badges in place

### Integration tests (if applicable)

Not applicable for this task (backend integration covered in Task 2.0).

### E2E tests (if applicable)

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/types/collaboration.ts` (new)
- `frontend/src/services/collaborationService.ts` (new)
- `frontend/src/services/collaborationService.test.ts` (new)
- `frontend/src/i18n/collaborationsEn.ts` (new)
- `frontend/src/i18n/collaborationsPtBR.ts` (new)
- `frontend/src/i18n/en.ts` (modified)
- `frontend/src/i18n/ptBR.ts` (modified)
- `frontend/src/hooks/usePersonSuggestions.ts` (new)
- `frontend/src/hooks/useCollaborations.ts` (new)
- `frontend/src/hooks/useCollaborations.test.tsx` (new)
- `frontend/src/services/apiClient.ts` (reused)
- `frontend/src/services/personService.ts` (reused)
