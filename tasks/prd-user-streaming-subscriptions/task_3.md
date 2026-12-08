# Task 3.0: Implement backend repository, `SubscriptionService`, HTTP routes, and PostgreSQL integration tests

## Overview

Implement the PostgreSQL persistence layer (`subscriptionRowMapper.ts` and `subscriptionRepository.ts` using `TO_CHAR(..., 'YYYY-MM-DD')` and SQLSTATE `23505` conflict mapping), the `SubscriptionService` domain layer (with injectable clock and `APP_TIMEZONE`), the authenticated `/api/subscriptions` Express router (`GET`, `POST`, `PATCH /:subscriptionId`, `PATCH /:subscriptionId/inactivate`, `DELETE /:subscriptionId`), wiring in `registerApiRouters.ts`, unit tests, and PostgreSQL HTTP integration tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Enforce strict `routes -> services -> data` layering with zero circular dependencies and no business rules in routes.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Never log sensitive personal `notes` or financial `price` values in `logger.info` audit events.
- Derive `userId` strictly from `req.auth!.user.id`; enforce `404` on unowned subscription IDs.
- Run `npm test` (`>= 80%` coverage) and `npm run build` from `backend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR3–FR10: Support creating active or pre-ended inactive subscriptions from active catalog services, blocking duplicate active contracts per service while allowing history/re-subscription, editing without status transition or reactivation, explicit inactivation with mandatory `endDate`, deletion, and resilience when an `ADMIN` later deactivates the service.
- FR11–FR14: Return filtered subscriptions ordered active-first alongside the complete user `summary` (including `activeServiceIds`) strictly isolated to the authenticated user.
</requirements>

## Subtasks

- [ ] 3.1 Create `backend/src/data/subscriptionRowMapper.ts` and `backend/src/data/subscriptionRepository.ts` implementing `SubscriptionStore` with `JOIN streaming_services`, `TO_CHAR(start_date, 'YYYY-MM-DD')` / `TO_CHAR(end_date, 'YYYY-MM-DD')`, active-first ordering, and PG `23505` translation to `AppError('CONFLICT', 'subscriptions.alreadyActive')`.
- [ ] 3.2 Create `backend/src/services/subscriptionService.ts` orchestrating `listForUser`, `create`, `update` (disallowing `endDate` on active and disallowing reactivation on inactive), `inactivate` (requiring valid `endDate`), and `delete`, with injectable `now` clock, `timeZone`, `StreamingServiceStore`, and structured `logger.info` events.
- [ ] 3.3 Create `backend/src/services/subscriptionService.test.ts` using in-memory fakes and an injected clock covering `UT-05` through `UT-09`.
- [ ] 3.4 Create `backend/src/routes/subscriptionRoutes.ts` (`router.use('/subscriptions', requireAuth)`) mounting `GET /subscriptions`, `POST /subscriptions`, `PATCH /subscriptions/:subscriptionId`, `PATCH /subscriptions/:subscriptionId/inactivate`, and `DELETE /subscriptions/:subscriptionId`, and register it in `backend/src/registerApiRouters.ts`.
- [ ] 3.5 Create `backend/src/routes/subscriptionRoutes.test.ts` covering `IT-01` through `IT-07` against isolated `TEST_DATABASE_URL` (including verifying Delivery 1's `DELETE /api/admin/streaming-services/:id` returns `409 streamingServices.inUse` while a subscription references that service).
- [ ] 3.6 Run `npm test` and `npm run build` from `backend/` confirming all unit/integration tests pass with `>= 80%` coverage and clean TypeScript build.

## Implementation details

See `techspec.md` sections **Implementation design > Primary interfaces**, **Implementation design > API endpoints**, **Integration points**, **Monitoring and observability**, and **Development sequencing > Build order (step 3)**.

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

- [ ] UT-05 - `SubscriptionService.create`: creates active (no `endDate`) and pre-ended inactive subscriptions
- [ ] UT-06 - `SubscriptionService.create`: blocks duplicate active subscription and allows re-subscription after inactive
- [ ] UT-07 - `SubscriptionService.update`: edits active/inactive fields, blocks reactivation and `endDate` on active
- [ ] UT-08 - `SubscriptionService.inactivate`: requires valid `endDate` (`>= startDate`, `<= today`) and blocks already inactive
- [ ] UT-09 - `SubscriptionService.delete`: removes owned record and throws `404` when missing/unowned

### Integration tests

- [ ] IT-01 - `POST /api/subscriptions`: creates active & historical inactive rows and rejects invalid/future inputs
- [ ] IT-02 - `PATCH /api/subscriptions/:id/inactivate`: transitions active -> inactive with mandatory `endDate`
- [ ] IT-03 - Active uniqueness partial index & re-subscription history preservation
- [ ] IT-04 - `PATCH /api/subscriptions/:id` & `DELETE /api/subscriptions/:id`: edits and removes owned rows
- [ ] IT-05 - `GET /api/subscriptions`: filters by `status`, orders active-first, and computes `summary` + `activeServiceIds`
- [ ] IT-06 - Resilience when `ADMIN` deactivates service + Delivery 1 `DELETE` blocked by `ON DELETE RESTRICT`
- [ ] IT-07 - Multi-user isolation & unauthenticated access rejection

### E2E tests

Not applicable to Task 3.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `backend/src/data/subscriptionRowMapper.ts` (new)
- `backend/src/data/subscriptionRepository.ts` (new)
- `backend/src/services/subscriptionService.ts` (new)
- `backend/src/services/subscriptionService.test.ts` (new)
- `backend/src/routes/subscriptionRoutes.ts` (new)
- `backend/src/routes/subscriptionRoutes.test.ts` (new)
- `backend/src/registerApiRouters.ts` (modified)
- `backend/src/data/streamingServiceRepository.ts`
- `backend/src/routes/authMiddleware.ts`
