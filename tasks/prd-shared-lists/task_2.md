# Task 2.0: Backend shared-list types, i18n messages, and validation

## Overview

Define backend TypeScript DTOs for list visibility, sharing configs, profile visible lists, `/shared` lists, and minimized read-only series/person items; add localized `sharedLists.*` error messages (`en` and `pt-BR`); and implement pure input validators.

<skills>
### Skill compliance

No project frontend skills apply to this backend domain task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines/file, ≤ 30 lines/function, ≤ 3 parameters, zero blank lines inside functions, no comments, zero `any`, and ≥ 80% unit coverage.
</rules>

<requirements>
- FR1, FR2, FR8, FR9: Validate list visibility enum and deduplicated recipient UUID arrays, and define dedicated non-owner `SharedSeriesListItem` / `SharedPersonListItem` DTOs strictly excluding owner `lists` and `watchStreamings`.
- FR17: Localize all `sharedLists.*` error keys in `en` and `pt-BR`.
</requirements>

## Subtasks

- [ ] 2.1 Update `backend/src/types/list.ts` (`ListVisibility`, `visibility`, `sharedWithCount`) and create `backend/src/types/sharedList.ts`.
- [ ] 2.2 Create `backend/src/i18n/sharedListMessages.ts` and register `SharedListMessageKey` and translations in `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts`.
- [ ] 2.3 Create `backend/src/services/sharedListValidation.ts` with unit tests in `backend/src/services/sharedListValidation.test.ts` (`UT-01`).

## Implementation details

Follow `techspec.md` sections **Implementation design → Data models**, **Error envelope (`sharedLists.*`)**, and **Development sequencing → Build order (step 2)**.

## Related acceptance criteria

- AC-01
- AC-02

## Task tests

### Unit tests (if applicable)

- [ ] UT-01 - `sharedListValidation` validates visibility modes and deduplicated recipient UUID arrays

### Integration tests (if applicable)

Not applicable (HTTP and DB integration covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/types/list.ts`
- `backend/src/types/sharedList.ts`
- `backend/src/i18n/sharedListMessages.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/sharedListValidation.ts`
- `backend/src/services/sharedListValidation.test.ts`
