# Task 2.0: Define backend types, bilingual i18n error messages, input validation, and summary calculation

## Overview

Define the backend TypeScript contracts for user subscriptions, register all localized `subscriptions.*` error keys in `en` and `pt-BR`, implement the pure validation module (`subscriptionValidation.ts`), and implement the pure active portfolio summary calculator (`subscriptionSummary.ts`) with full isolated unit tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Place DTO contracts in `backend/src/types/` and pure domain helpers in `backend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, extracted named constants, guard clauses, strict `===`/`!==`, and zero `any`.
- Localize all backend `subscriptions.*` error messages cleanly in `en` and `pt-BR`.
- Write fast, repeatable FIRST unit tests (`UT-02`–`UT-04`) with `>= 80%` coverage.
- No deviations.
</rules>

<requirements>
- FR1, FR2: Validate non-future `startDate` and `endDate`, `endDate >= startDate`, `renewalPeriod` (`monthly`/`yearly`), optional `price` (`>= 0`, up to 2 decimal places), optional 3-letter ISO `currency` (default `BRL`), optional trimmed `notes` (`<= 500` chars), and `status` filter (`all`/`active`/`inactive`).
- FR12, FR13: Compute `SubscriptionSummary` (`activeCount`, `inactiveCount`, `pricedActiveCount`, `unpricedActiveCount`, `estimatedMonthlySpend` rounded to 2 decimal places summing active monthly + yearly/12, `currency: 'BRL'`, and distinct `activeServiceIds`).
- FR15: Provide complete `en` and `pt-BR` localization for all backend `subscriptions.*` error keys.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/types/subscription.ts` defining `SubscriptionStatus`, `SubscriptionStatusFilter`, `RenewalPeriod`, `SubscriptionServiceSummary`, `UserSubscription`, `SubscriptionSummary`, `SubscriptionsResponse`, `SubscriptionResponse`, and create/update/inactivate input/storage types.
- [x] 2.2 Update `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts` with all `subscriptions.*` message keys (`notFound`, `serviceInactive`, `invalidStartDate`, `futureStartDate`, `invalidEndDate`, `futureEndDate`, `endDateBeforeStart`, `invalidRenewalPeriod`, `invalidPrice`, `invalidCurrency`, `notesTooLong`, `invalidStatusFilter`, `invalidUpdate`, `cannotReactivate`, `useInactivateEndpoint`, `alreadyActive`, `alreadyInactive`).
- [x] 2.3 Create `backend/src/services/subscriptionValidation.ts` and `backend/src/services/subscriptionValidation.test.ts` covering `UT-02` and `UT-03`.
- [x] 2.4 Create `backend/src/services/subscriptionSummary.ts` and `backend/src/services/subscriptionSummary.test.ts` covering `UT-04` (monthly + yearly/12 rounding, unpriced count, excluding inactive rows, distinct `activeServiceIds`).
- [x] 2.5 Run `npm test` (targeting `subscriptionValidation.test.ts`, `subscriptionSummary.test.ts`, and `messages.test.ts`) from `backend/`.

## Implementation details

See `techspec.md` sections **Implementation design > Data models (`UserSubscription`, `SubscriptionSummary`, `CreateSubscriptionInput`/`UpdateSubscriptionInput`/`InactivateSubscriptionInput`, `ApiErrorResponse`)**, **Technical considerations > Known risks (floating-point rounding)**, and **Development sequencing > Build order (step 2)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests

- [x] UT-02 - `subscriptionValidation`: validates `startDate`/`endDate` bounds (`<= today`, `endDate >= startDate`)
- [x] UT-03 - `subscriptionValidation`: validates `renewalPeriod`, optional `price`, `currency`, `notes`, status filter
- [x] UT-04 - `calculateSubscriptionSummary`: sums active monthly + yearly/12, counts unpriced, excludes inactive

### Integration tests

Not applicable to Task 2.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 2.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `backend/src/types/subscription.ts` (new)
- `backend/src/types/messageKey.ts` (modified)
- `backend/src/i18n/enMessages.ts` (modified)
- `backend/src/i18n/ptBrMessages.ts` (modified)
- `backend/src/i18n/messages.test.ts`
- `backend/src/services/calendarDate.ts`
- `backend/src/services/subscriptionValidation.ts` (new)
- `backend/src/services/subscriptionValidation.test.ts` (new)
- `backend/src/services/subscriptionSummary.ts` (new)
- `backend/src/services/subscriptionSummary.test.ts` (new)
