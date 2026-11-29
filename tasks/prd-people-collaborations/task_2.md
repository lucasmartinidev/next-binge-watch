# Task 2.0: Backend collaboration service, authenticated API routes & PostgreSQL integration tests

## Overview

Implement `CollaborationService` (integrating `TvmazeClient` and `ListMembershipService` with graceful partial upstream degradation and strict per-user isolation), expose `GET /api/collaborations/people` and `POST /api/collaborations/search` behind `requireAuth`, wire them in `registerApiRouters.ts`, and verify with unit and PostgreSQL integration tests.

<skills>
### Skill compliance

No `.agents/skills/` implementation skills apply to this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read. Relevant constraints:
- Non-test `.ts` files `<= 100` lines; functions `<= 30` lines; `<= 3` parameters; zero blank lines inside functions; zero unnecessary comments.
- Non-blocking `async/await` I/O, centralized `logger` (`backend/src/config/logger.ts`), acyclic flow (`routes → services → data`).
- User-scoped list badges must never be stored in the global `TtlCache`.
- Integration tests run against isolated PostgreSQL `TEST_DATABASE_URL` (`next_binge_watch_test`) via `createApp({ db, fetchFn })` with `>= 80%` overall backend coverage.
</rules>

<requirements>
- FR1: Protect both collaboration endpoints with `requireAuth` so unauthenticated callers receive `401 UNAUTHORIZED`.
- FR6, FR7: Return capped person suggestions (`<= 10`) with photo, name, explicit `country`, and the authenticated user's `custom_list_people` tags.
- FR10, FR12: Reject requests with `< 2`, `> 5`, invalid, or duplicate `personIds` (`400`) and nonexistent TVmaze people (`404`).
- FR15, FR16, FR17, FR18, FR19: Load cast and crew credits via `TvmazeClient`, degrade gracefully with `partialData: true` and `failedPersonIds` when a subset of credit calls fails, and propagate upstream errors (`429`/`502`/`504`) if all credit calls fail.
- FR20: Cross-reference every matched series with the authenticated user's primary and custom Series lists (`ListMembershipService.getSeriesBadgesMap`), guaranteeing zero cross-user data leakage.
</requirements>

## Subtasks

- [x] 2.1 Implement `backend/src/services/collaborationService.ts` (`suggestPeople` and `findCollaborations`) reusing `TvmazeClient`, `ListMembershipService`, `collaborationAggregator`, and structured logging via `logger`.
- [x] 2.2 Create `backend/src/routes/collaborationRoutes.ts` exposing `GET /collaborations/people` and `POST /collaborations/search` behind `requireAuth`.
- [x] 2.3 Register `CollaborationService` and `createCollaborationRouter` in `backend/src/registerApiRouters.ts`.
- [x] 2.4 Add unit tests in `backend/src/services/collaborationService.test.ts` covering `UT-06` and `UT-07`.
- [x] 2.5 Add PostgreSQL integration tests in `backend/src/routes/collaborationRoutes.test.ts` covering `IT-01` through `IT-05`, and run `cd backend && npm test && npm run build`.

## Implementation details

Follow the service contracts, partial-degradation rules, HTTP endpoints, status codes, logging events, and integration points in `tasks/prd-people-collaborations/techspec.md` under **System architecture**, **Implementation design → API endpoints**, **Integration points**, and **Monitoring and observability**.

## Related acceptance criteria

- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-09
- AC-11

## Task tests

### Unit tests (if applicable)

- [x] UT-06 - `CollaborationService.suggestPeople` caps suggestions and attaches user `custom_list_people` tags
- [x] UT-07 - `CollaborationService.findCollaborations` degrades gracefully on partial TVmaze failure

### Integration tests (if applicable)

- [x] IT-01 - `GET /api/collaborations/people` rejects unauthenticated callers (`401`) and invalid params (`400`)
- [x] IT-02 - `GET /api/collaborations/people` returns user-isolated `custom_list_people` tags from PostgreSQL
- [x] IT-03 - `POST /api/collaborations/search` rejects unauthenticated (`401`), `< 2`, `> 5`, duplicates (`400`), and missing person (`404`)
- [x] IT-04 - `POST /api/collaborations/search` returns full + partial cast/crew collaborations cross-referenced with PostgreSQL primary and custom Series lists
- [x] IT-05 - `POST /api/collaborations/search` handles partial upstream credit failure (`200` with `partialData: true`) and total failure (`502`/`504`)

### E2E tests (if applicable)

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/src/services/collaborationService.ts` (new)
- `backend/src/services/collaborationService.test.ts` (new)
- `backend/src/routes/collaborationRoutes.ts` (new)
- `backend/src/routes/collaborationRoutes.test.ts` (new)
- `backend/src/registerApiRouters.ts` (modified)
- `backend/src/data/tvmazeClient.ts` (reused)
- `backend/src/services/listMembershipService.ts` (reused)
- `backend/src/routes/authMiddleware.ts` (reused)
- `backend/src/config/logger.ts` (reused)
