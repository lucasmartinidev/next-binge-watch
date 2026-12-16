# Task 4.0: Frontend shared-list types, API client, i18n, and hooks

## Overview

Implement frontend TypeScript DTOs for list visibility and shared lists, the `sharedListApi` HTTP client, complete `en` and `pt-BR` dictionaries, and custom hooks (`useListSharing`, `useProfileLists`, `useSharedListDetail`, `useSharedWithMeLists`).

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for clean custom hook encapsulation, keeping HTTP calls in `services/`, avoiding unnecessary `useEffect`/memoization, and strict TypeScript typing.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `hooks → services → backend`, ≤ 100 lines/file, ≤ 30 lines/function, zero blank lines inside functions, zero `any`, bilingual parity, and ≥ 80% coverage.
</rules>

<requirements>
- FR1–FR5, FR11, FR13–FR17: Mirror backend shared-list DTOs, API client methods, hooks for sharing config, profile visible lists, read-only detail + quick-add, and `/shared` Lists tab, plus complete `en`/`pt-BR` dictionaries.
</requirements>

## Subtasks

- [x] 4.1 Update `frontend/src/types/list.ts` and create `frontend/src/types/sharedList.ts`.
- [x] 4.2 Create `frontend/src/services/sharedListApi.ts` with unit tests in `frontend/src/services/sharedListApi.test.ts` (`UT-03`).
- [x] 4.3 Create `frontend/src/i18n/sharedListEn.ts` and `frontend/src/i18n/sharedListPtBR.ts`, and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [x] 4.4 Create `useListSharing.ts`, `useProfileLists.ts`, `useSharedListDetail.ts`, and `useSharedWithMeLists.ts` under `frontend/src/hooks/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)** and **Development sequencing → Build order (step 4)**.

## Related acceptance criteria

- AC-01
- AC-03
- AC-05
- AC-07

## Task tests

### Unit tests (if applicable)

- [x] UT-03 - `sharedListApi` sends authenticated requests with locale and normalizes error envelopes

### Integration tests (if applicable)

Not applicable (unit/hook tests mock API responses).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/types/list.ts`
- `frontend/src/types/sharedList.ts`
- `frontend/src/services/sharedListApi.ts`
- `frontend/src/services/sharedListApi.test.ts`
- `frontend/src/i18n/sharedListEn.ts`
- `frontend/src/i18n/sharedListPtBR.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/hooks/useListSharing.ts`
- `frontend/src/hooks/useProfileLists.ts`
- `frontend/src/hooks/useSharedListDetail.ts`
- `frontend/src/hooks/useSharedWithMeLists.ts`
