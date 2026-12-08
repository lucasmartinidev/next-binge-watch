# Task 2.0: Define backend types, bilingual i18n error messages, and input validation

## Overview

Define the backend TypeScript contracts for streaming services, register all 9 localized `streamingServices.*` error message keys in `en` and `pt-BR`, and implement the pure input validation and normalization module (`streamingServiceValidation.ts`) with full unit tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Place domain contracts in `backend/src/types/` and pure validation helpers in `backend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, extracted named constants, guard clauses, strict `===`/`!==`, and zero `any`.
- Localize all backend error messages cleanly in `en` and `pt-BR`.
- Write fast, isolated FIRST unit tests with zero mocks needed and `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1: Validate trimmed service name (1–120 chars), required `http:`/`https:` `websiteUrl` (max 2048 chars), optional `http:`/`https:` `logoUrl` normalized to `null` when blank, and uppercase deduplicated ISO 3166-1 alpha-2 `countries` defaulting to `["BR"]`.
- FR2: Reject missing required fields, malformed or disallowed URL schemes (`javascript:`, `data:`, etc.), invalid country codes, empty patches, and invalid admin status filter values with localized `VALIDATION_ERROR` messages.
- FR13: Provide complete `en` and `pt-BR` localization for all backend `streamingServices.*` errors.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/types/streamingService.ts` defining `StreamingService`, `StreamingServiceStatusFilter`, `AdminListStreamingServicesFilter`, `CreateStreamingServiceInput`, `UpdateStreamingServiceInput`, `CreateStoredStreamingServiceInput`, `UpdateStoredStreamingServicePatch`, `StreamingServicesResponse`, and `StreamingServiceResponse`.
- [x] 2.2 Update `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts` with all 9 `streamingServices.*` message keys (`notFound`, `invalidName`, `nameTaken`, `invalidWebsiteUrl`, `invalidLogoUrl`, `invalidCountries`, `invalidStatusFilter`, `invalidUpdate`, `inUse`).
- [x] 2.3 Create `backend/src/services/streamingServiceValidation.ts` implementing `validateServiceName`, `validateRequiredHttpUrl`, `validateOptionalHttpUrl`, `validateCountries`, and `validateStatusFilter` (reusing `validateUuid` from `userValidation.ts` where needed).
- [x] 2.4 Create `backend/src/services/streamingServiceValidation.test.ts` covering `UT-01` through `UT-04` (name boundaries, HTTP/HTTPS URL enforcement & dangerous scheme rejection, optional `logoUrl` clearing, ISO-2 country normalization/deduplication/default `["BR"]`, and status filter validation).
- [x] 2.5 Run `npm test` (targeting `streamingServiceValidation.test.ts` and `messages.test.ts`) from `backend/` to verify all validations and bilingual message coverage pass.

## Implementation details

See `techspec.md` sections **Implementation design > Data models (`StreamingService`, `CreateStreamingServiceInput`, `UpdateStreamingServiceInput`, `ApiErrorResponse`)** and **Development sequencing > Build order (step 2)**.

## Related acceptance criteria

- AC-02
- AC-03
- AC-04
- AC-08

## Task tests

### Unit tests

- [x] UT-01 - `streamingServiceValidation`: trims and validates service name length (1–120 chars)
- [x] UT-02 - `streamingServiceValidation`: validates required `websiteUrl` and optional `logoUrl` HTTP(S) rules
- [x] UT-03 - `streamingServiceValidation`: normalizes/deduplicates ISO-2 `countries` and defaults to `["BR"]`
- [x] UT-04 - `streamingServiceValidation`: validates admin `status` filter (`all`, `active`, `inactive`)

### Integration tests

Not applicable to Task 2.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 2.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-streaming-services-catalog/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `backend/src/types/streamingService.ts` (new)
- `backend/src/types/messageKey.ts` (modified)
- `backend/src/i18n/enMessages.ts` (modified)
- `backend/src/i18n/ptBrMessages.ts` (modified)
- `backend/src/i18n/messages.test.ts`
- `backend/src/services/streamingServiceValidation.ts` (new)
- `backend/src/services/streamingServiceValidation.test.ts` (new)
- `backend/src/services/userValidation.ts`
