# Task 3.0: Expose live series tracking and candidate context HTTP endpoints in `seriesShareRoutes`

## Overview

Mount `GET /api/series-shares/series/:seriesId` and `GET /api/series-shares/series/:seriesId/candidates` behind `requireAuth` in `seriesShareRoutes.ts`, wire `SeriesShareContextService` in `mountSocialRouters.ts` and `registerApiRouters.ts`, and verify full HTTP integration tests against PostgreSQL 18.7.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep route handlers thin (parameter validation + service delegation only; zero business logic in `routes/`).
- Keep all modified files `<= 100` lines and functions `<= 30` lines.
- Maintain `>= 80%` coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR1–FR8 exposed over authenticated HTTP endpoints isolated from `user_series_profile_cache`.
- Reject unauthenticated callers (`401`), invalid `:seriesId` (`400`), and unknown series (`404`).
</requirements>

## Subtasks

- [ ] 3.1 Update `backend/src/routes/seriesShareRoutes.ts` to accept `SeriesShareContextService` and register `GET /series-shares/series/:seriesId` and `GET /series-shares/series/:seriesId/candidates` with `requireAuth` and positive integer `:seriesId` validation.
- [ ] 3.2 Update `backend/src/mountSocialRouters.ts` and `backend/src/registerApiRouters.ts` to inject `seriesAvailabilityService` and `SeriesShareContextRepository` into `SeriesShareContextService`.
- [ ] 3.3 Add full HTTP integration tests (`IT-01`, `IT-02`, `IT-03`, `IT-04`) in `backend/src/routes/seriesShareContextRoutes.test.ts` against PostgreSQL test DB.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> API endpoints -> `GET /api/series-shares/series/:seriesId` and `GET /api/series-shares/series/:seriesId/candidates`**

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-09
- AC-10

## Task tests

### Unit tests

Not applicable for this task.

### Integration tests

- [ ] IT-01 - `GET /api/series-shares/series/:seriesId` live tracking, dismissal continuity & unfriend
- [ ] IT-02 - `GET /api/series-shares/series/:seriesId` & `/candidates` privacy boundary enforcement
- [ ] IT-03 - `GET /api/series-shares/series/:seriesId/candidates` streaming & audio compatibility matrix
- [ ] IT-04 - Unauthenticated calls to tracking/candidates endpoints return `401`

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/src/routes/seriesShareRoutes.ts`
- `backend/src/routes/seriesShareContextRoutes.test.ts` (new)
- `backend/src/mountSocialRouters.ts`
- `backend/src/registerApiRouters.ts`
