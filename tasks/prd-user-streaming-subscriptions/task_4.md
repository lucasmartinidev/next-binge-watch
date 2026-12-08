# Task 4.0: Create frontend types, `subscriptionApi` client, bilingual dictionaries, and `useSubscriptions` hook

## Overview

Create the frontend data and localization layer for User Streaming Subscriptions: TypeScript DTOs, HTTP service client (`subscriptionApi.ts`) with unit tests, `en`/`pt-BR` dictionary modules merged into the global i18n catalog, and the `useSubscriptions` custom hook managing subscriptions, active catalog options, summary metrics, status filtering, and CRUD/inactivation mutations.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Encapsulate all HTTP calls in `frontend/src/services/subscriptionApi.ts`; encapsulate loading, error, filter, active catalog options, summary, and mutation state inside `useSubscriptions`; use `useEffect` strictly for synchronizing backend fetches; maintain pure, immutable state updates.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Direct all frontend API calls exclusively through `apiRequest` in `frontend/src/services/`.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Localize 100% of new UI strings in both `en` and `pt-BR`.
- Write FIRST-compliant Vitest tests (`UT-10`) and verify `npm run lint` and `npm run typecheck` from `frontend/`.
- No deviations.
</rules>

<requirements>
- FR6–FR13: Provide typed frontend client functions for `GET /api/subscriptions`, `POST /api/subscriptions`, `PATCH /api/subscriptions/:id`, `PATCH /api/subscriptions/:id/inactivate`, and `DELETE /api/subscriptions/:id`, plus loading active catalog services from Delivery 1 for creation options.
- FR15: Provide complete `en` and `pt-BR` translations for Header navigation, dashboard summary, status tabs, renewal badges, date/price/notes inputs, inactivation dialog, delete confirmation, empty states, and validation messages.
</requirements>

## Subtasks

- [x] 4.1 Create `frontend/src/types/subscription.ts` defining `SubscriptionStatus`, `SubscriptionStatusFilter`, `RenewalPeriod`, `SubscriptionServiceSummary`, `UserSubscription`, `SubscriptionSummary`, `SubscriptionsResponse`, `CreateSubscriptionInput`, and `UpdateSubscriptionInput`.
- [x] 4.2 Create `frontend/src/services/subscriptionApi.ts` exporting `listSubscriptions`, `createSubscription`, `updateSubscription`, `inactivateSubscription`, and `deleteSubscription` via `apiRequest`.
- [x] 4.3 Create `frontend/src/services/subscriptionApi.test.ts` covering `UT-10` (verifying `GET`, `POST`, `PATCH /:id`, `PATCH /:id/inactivate`, `DELETE /:id`, query params, and locale headers).
- [x] 4.4 Create `frontend/src/i18n/subscriptionsEn.ts` and `frontend/src/i18n/subscriptionsPtBR.ts` and merge them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [x] 4.5 Create `frontend/src/hooks/useSubscriptions.ts` loading subscriptions + summary and active streaming services (`listActiveStreamingServices`), managing `statusFilter`, `busyId`, `error`, and `load`, `createItem`, `updateItem`, `inactivateItem`, and `deleteItem` (reloading summary cleanly after mutations).
- [x] 4.6 Run `npm test` (targeting `subscriptionApi.test.ts`), `npm run lint`, and `npm run typecheck` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Implementation design > Primary interfaces**, **Implementation design > Data models**, and **Development sequencing > Build order (step 4)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests

- [x] UT-10 - `subscriptionApi`: invokes expected `/api/subscriptions*` endpoints with `PATCH` for edit and inactivate

### Integration tests

Not applicable to Task 4.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 4.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `frontend/src/types/subscription.ts` (new)
- `frontend/src/services/subscriptionApi.ts` (new)
- `frontend/src/services/subscriptionApi.test.ts` (new)
- `frontend/src/i18n/subscriptionsEn.ts` (new)
- `frontend/src/i18n/subscriptionsPtBR.ts` (new)
- `frontend/src/i18n/en.ts` (modified)
- `frontend/src/i18n/ptBR.ts` (modified)
- `frontend/src/hooks/useSubscriptions.ts` (new)
- `frontend/src/services/streamingServiceApi.ts` (from Delivery 1)
- `frontend/src/services/apiClient.ts`
