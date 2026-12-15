# Task 2.0: Backend series-share types, i18n messages, and validation

## Overview

Define backend TypeScript contracts for direct series sharing and the Recommended Series inbox, add localized `seriesShares.*` error messages (`en` and `pt-BR`), and implement pure validators for `seriesId`, `1..50` deduplicated recipient UUIDs, optional `<= 280` note, and `shareId`.

<skills>
### Skill compliance

No project frontend skills apply to this backend domain task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines/file, ≤ 30 lines/function, ≤ 3 parameters, zero blank lines inside functions, no comments, zero `any`, and ≥ 80% unit coverage.
</rules>

<requirements>
- FR2, FR3: Validate positive integer `seriesId`, non-empty `1..50` deduplicated UUID array `recipientUserIds`, optional trimmed `note` (max 280 chars; blank clears to `null`), and UUID `shareId`.
- FR13: Localize all `seriesShares.*` error keys in `en` and `pt-BR`.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/types/seriesShare.ts` defining input, snapshot, inbox item, summary, and response types.
- [x] 2.2 Create `backend/src/i18n/seriesShareMessages.ts` and register `SeriesShareMessageKey` and translations in `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts`.
- [x] 2.3 Create `backend/src/services/seriesShareValidation.ts` with unit tests in `backend/src/services/seriesShareValidation.test.ts` (`UT-01`).

## Implementation details

Follow `techspec.md` sections **Implementation design → Data models**, **SeriesShareSummary and ApiErrorResponse**, and **Development sequencing → Build order (step 2)**.

## Related acceptance criteria

- AC-01

## Task tests

### Unit tests (if applicable)

- [x] UT-01 - `seriesShareValidation` validates positive `seriesId`, `1..50` deduplicated UUID recipients, optional `<= 280` note, and `shareId`

### Integration tests (if applicable)

Not applicable (HTTP and DB integration covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/types/seriesShare.ts`
- `backend/src/i18n/seriesShareMessages.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/seriesShareValidation.ts`
- `backend/src/services/seriesShareValidation.test.ts`
