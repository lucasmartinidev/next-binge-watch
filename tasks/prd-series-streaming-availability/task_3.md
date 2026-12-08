# Task 3.0: Implement backend repository, `SeriesAvailabilityService`, `SeriesProfile` hydration, CRUD routes, and integration tests

## Overview

Implement PostgreSQL persistence (`seriesAvailabilityRowMapper.ts`, `seriesAvailabilityRepository.ts` with username-only `LEFT JOIN users`, active-subscription `EXISTS` `is_subscribed` join, `TO_CHAR` dates, and PG `23505` conflict translation), `SeriesAvailabilityService` (validating show existence via cached `TvmazeClient.getShowWithEmbeds` and enforcing creator/`ADMIN` authorization), `GET /api/series/:id` hydration via `SeriesService`, public/authenticated `/api/series/:seriesId/streaming-availability*` routes, service unit tests, and PostgreSQL integration tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Enforce strict `routes -> services -> data` layering without circular dependencies.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Never expose contributor email or internal secrets on public endpoints (project `users.username` only).
- Use centralized `logger.info` for collaborative mutation audit events.
- Run `npm test` (`>= 80%` coverage) and `npm run build` from `backend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR4–FR9: Support public reads (`GET /api/series/:id` and `GET /api/series/:seriesId/streaming-availability`), authenticated creation (verifying series existence via cached `TvmazeClient.getShowWithEmbeds` and active service, blocking open-ended duplicates with `409`), creator/`ADMIN`-only edits and deletes (`403` for other `USER`s, `401` for anonymous), and live `isSubscribed` highlighting from Delivery 2 active subscriptions.
- Resilience: Preserve community entries cleanly when a contributor account is deleted (`createdByUsername: null`) or when an `ADMIN` soft-deactivates the referenced streaming service (and enforce Delivery 1 `409 streamingServices.inUse` delete guard).
</requirements>

## Subtasks

- [ ] 3.1 Create `backend/src/data/seriesAvailabilityRowMapper.ts` and `backend/src/data/seriesAvailabilityRepository.ts` implementing `SeriesAvailabilityStore` with `TO_CHAR` date selects, username-only `LEFT JOIN users`, optional-viewer `EXISTS` active-subscription `is_subscribed`, and PG `23505` mapping to `AppError('CONFLICT', 'seriesAvailability.duplicateOpenEntry')`.
- [ ] 3.2 Create `backend/src/services/seriesAvailabilityService.ts` and `seriesAvailabilityService.test.ts` covering `UT-03` and `UT-04` using in-memory fakes, mocked `tvmaze.getShowWithEmbeds`, and an injected clock.
- [ ] 3.3 Update `backend/src/routes/seriesRoutes.ts`, `backend/src/services/seriesService.ts`, and `backend/src/services/seriesProfileMapper.ts` to pass optional `viewer: { id, role }` and hydrate `streamingAvailability` concurrently inside `GET /api/series/:id`.
- [ ] 3.4 Create `backend/src/routes/seriesAvailabilityRoutes.ts` (public `GET` + `requireAuth`-protected `POST`, `PATCH /:entryId`, `DELETE /:entryId`) and register everything in `backend/src/registerApiRouters.ts`.
- [ ] 3.5 Create `backend/src/routes/seriesAvailabilityRoutes.test.ts` covering `IT-01` through `IT-06` against isolated `TEST_DATABASE_URL`, then run `npm test` and `npm run build` from `backend/`.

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

## Task tests

### Unit tests

- [ ] UT-03 - `SeriesAvailabilityService.create`: verifies TVmaze show + active catalog service and rejects duplicates
- [ ] UT-04 - `SeriesAvailabilityService.update` & `delete`: enforces creator/`ADMIN` authorization (`403` for other `USER`)

### Integration tests

- [ ] IT-01 - Public read via `GET /api/series/:id` and `GET /api/series/:id/streaming-availability` across `current`/`upcoming`/`past`
- [ ] IT-02 - Authenticated `POST /api/series/:id/streaming-availability`: default `"BR"`, future dates, validation & unknown show (`404`)
- [ ] IT-03 - Partial unique index blocks duplicate open-ended entry and allows second period after setting `availableTo`
- [ ] IT-04 - Creator & `ADMIN` edit/delete vs. other `USER` `403 Forbidden` & anonymous `401 Unauthorized`
- [ ] IT-05 - Authenticated viewer sees `isSubscribed: true` matching Delivery 2 active subscriptions alongside Delivery 3 `watchStreamings`
- [ ] IT-06 - Resilience after contributor deletion (`ON DELETE SET NULL`) and admin service deactivation + `409` delete guard

### E2E tests

Not applicable to Task 3.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-series-streaming-availability/techspec.md`
- `backend/src/data/seriesAvailabilityRowMapper.ts` (new)
- `backend/src/data/seriesAvailabilityRepository.ts` (new)
- `backend/src/services/seriesAvailabilityService.ts` (new)
- `backend/src/services/seriesAvailabilityService.test.ts` (new)
- `backend/src/routes/seriesAvailabilityRoutes.ts` (new)
- `backend/src/routes/seriesAvailabilityRoutes.test.ts` (new)
- `backend/src/services/seriesService.ts` (modified)
- `backend/src/services/seriesProfileMapper.ts` (modified)
- `backend/src/routes/seriesRoutes.ts` (modified)
- `backend/src/registerApiRouters.ts` (modified)
- `backend/src/data/tvmazeClient.ts`
