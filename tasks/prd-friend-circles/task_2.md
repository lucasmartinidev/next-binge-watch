# Task 2.0: Backend circle types, i18n messages, and validation

## Overview

Define backend TypeScript contracts for private contact circles, add localized `circles.*` error messages (`en` and `pt-BR`), and implement pure validation helpers for circle attributes and bulk membership UUID arrays.

<skills>
### Skill compliance

No project frontend skills apply to this backend domain task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines per file, ≤ 30 lines per function, ≤ 3 parameters, zero blank lines inside functions, no comments, named constants for limits/patterns, zero `any`, and ≥ 80% unit coverage.
</rules>

<requirements>
- FR1, FR4, FR5: Validate circle name (trimmed, 1–50), palette color (default `'cyan'`), optional description (trimmed, <= 140; blank clears to `null`), UUIDs, and deduplicated `friendUserIds`/`circleIds` arrays.
- FR14: Localize all `circles.*` error keys in `en` and `pt-BR`.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/types/friendCircle.ts` defining circle summary, member preview, and CRUD/membership input types.
- [x] 2.2 Create `backend/src/i18n/friendCircleMessages.ts` and register `FriendCircleMessageKey` and translations in `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts`.
- [x] 2.3 Create `backend/src/services/friendCircleValidation.ts` with unit tests in `backend/src/services/friendCircleValidation.test.ts` (`UT-01`).

## Implementation details

Follow `techspec.md` sections **Implementation design → Data models**, **Error envelope (`circles.*`)**, and **Development sequencing → Build order (step 2)**.

## Related acceptance criteria

- AC-01
- AC-02

## Task tests

### Unit tests (if applicable)

- [x] UT-01 - `friendCircleValidation` validates circle name (1–50), color palette, optional description (<=140), and deduplicated UUID arrays

### Integration tests (if applicable)

Not applicable (HTTP and database integration covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/types/friendCircle.ts`
- `backend/src/i18n/friendCircleMessages.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/friendCircleValidation.ts`
- `backend/src/services/friendCircleValidation.test.ts`
