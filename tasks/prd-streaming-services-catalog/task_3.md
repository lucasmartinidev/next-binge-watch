# Task 3.0: Implement backend repository, domain service, HTTP routes, and integration tests

## Overview

Implement the PostgreSQL persistence layer (`StreamingServiceRepository` and `streamingServiceRowMapper`), the `StreamingServiceService` business logic and audit logging, the public and `ADMIN`-restricted HTTP routes in `streamingServiceRoutes.ts`, wire them into `registerApiRouters.ts`, and verify full behavior with service unit tests and real PostgreSQL HTTP integration tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and apply to this task:

- Enforce strict `routes -> services -> data` layering with zero circular dependencies and no business rules in routes.
- Keep every `.ts` file `<= 100` lines, every function `<= 30` lines, `<= 3` parameters (using typed command/input objects), 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Use centralized `logger` for admin mutation audit events without logging sensitive credentials.
- Run `npm test` (with `>= 80%` coverage) and `npm run build` from `backend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR3, FR4, FR5, FR6, FR7: Support admin listing with `status`/`q` filters and deterministic ordering (`is_active DESC, LOWER(name) ASC`), service creation with generated UUID, partial updates, and soft-deactivation/reactivation excluding inactive services from active catalog reads.
- FR8: Allow physical deletion only when unreferenced; translate PostgreSQL FK violation (`23503`) into `409 CONFLICT` (`streamingServices.inUse`) and unique violation (`23505`) into `409 CONFLICT` (`streamingServices.nameTaken`).
- FR11, FR12: Expose public `GET /api/streaming-services` (active only) and protect `/api/admin/streaming-services*` with `requireAuth` + `requireAdmin`.
</requirements>

## Subtasks

- [x] 3.1 Create `backend/src/data/streamingServiceRowMapper.ts` and `backend/src/data/streamingServiceRepository.ts` implementing `StreamingServiceStore` (`listActive`, `listAdmin`, `findById`, `findByLowerName`, `create`, `update`, `deleteById`) with SQLSTATE `23505` and `23503` translation into `AppError('CONFLICT', ...)`.
- [x] 3.2 Create `backend/src/services/streamingServiceService.ts` implementing `listActive`, `listAdmin`, `create`, `update`, and `delete` with validation, case-insensitive uniqueness checks, UUID generation, and `logger.info` audit events.
- [x] 3.3 Create `backend/src/services/streamingServiceService.test.ts` using a fast in-memory fake store to cover `UT-05` through `UT-08`.
- [x] 3.4 Create `backend/src/routes/streamingServiceRoutes.ts` mounting public `GET /api/streaming-services` and `requireAuth` + `requireAdmin`-protected `GET`, `POST`, `PATCH /:serviceId`, and `DELETE /:serviceId` under `/api/admin/streaming-services`, and register the router in `backend/src/registerApiRouters.ts`.
- [x] 3.5 Create `backend/src/routes/streamingServiceRoutes.test.ts` covering `IT-01` through `IT-07` against real PostgreSQL (`TEST_DATABASE_URL`), including a temporary `ON DELETE RESTRICT` child table check for `IT-05` (`409 streamingServices.inUse`).
- [x] 3.6 Run `npm test` and `npm run build` from `backend/` verifying all tests pass with `>= 80%` coverage and clean TypeScript compilation.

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

- [x] UT-05 - `StreamingServiceService.create`: generates UUID, defaults `countries` to `["BR"]`, rejects duplicates
- [x] UT-06 - `StreamingServiceService.update`: applies partial updates, clears `logoUrl`, rejects empty patch & conflicts
- [x] UT-07 - `StreamingServiceService.delete`: deletes unused service, handles missing ID and `inUse` conflict
- [x] UT-08 - `StreamingServiceService.listActive` & `listAdmin`: delegates active-only and filtered admin reads

### Integration tests

- [x] IT-01 - Seed & test-DB reset populate the 6 Brazilian streaming services
- [x] IT-02 - `POST /api/admin/streaming-services`: creates service and rejects duplicates/invalid inputs (`en` & `pt-BR`)
- [x] IT-03 - `PATCH /api/admin/streaming-services/:id`: updates fields, clears `logoUrl`, rejects name conflict
- [x] IT-04 - Soft-deactivation excludes service from public `GET /api/streaming-services` and keeps it in admin list
- [x] IT-05 - `DELETE /api/admin/streaming-services/:id`: removes unused row and blocks FK-referenced row (`409`)
- [x] IT-06 - RBAC boundaries across public read and admin mutation routes
- [x] IT-07 - `GET /api/admin/streaming-services` filters by `status` and case-insensitive `q` with deterministic sort

### E2E tests

Not applicable to Task 3.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-streaming-services-catalog/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `backend/src/data/streamingServiceRowMapper.ts` (new)
- `backend/src/data/streamingServiceRepository.ts` (new)
- `backend/src/services/streamingServiceService.ts` (new)
- `backend/src/services/streamingServiceService.test.ts` (new)
- `backend/src/routes/streamingServiceRoutes.ts` (new)
- `backend/src/routes/streamingServiceRoutes.test.ts` (new)
- `backend/src/registerApiRouters.ts` (modified)
- `backend/src/routes/authMiddleware.ts`
- `backend/src/routes/errorMiddleware.ts`
