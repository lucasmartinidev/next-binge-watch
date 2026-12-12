# Task 3.0: Backend circle repository, friendship cleanup hook, service, and HTTP routes

## Overview

Implement owner-scoped PostgreSQL persistence for circles and memberships, export the transactional `RelationshipCleanupHook` wired into Delivery 2's `FriendshipService`, build `FriendCircleService` enforcing accepted-friend-only membership and strict `404` owner isolation, and mount `/api/circles*` and `PUT /api/friends/:friendUserId/circles`.

<skills>
### Skill compliance

No project frontend skills apply to this backend task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `routes → services → data`, ≤ 100 lines per file, ≤ 30 lines per function, centralized non-PII `logger`, zero `any`, and `npm test` + `npm run build` passing in `backend/` with ≥ 80% coverage.
</rules>

<requirements>
- FR2, FR3, FR5–FR10: Owner-only CRUD, accepted-friend-only many-to-many assignment via circle and friend endpoints, zero-collateral delete, strict `404` for foreign circle IDs, and atomic mutual membership cleanup on Unfriend/Block.
</requirements>

## Subtasks

- [ ] 3.1 Create `backend/src/data/friendCircleQueries.ts`, `backend/src/data/friendCircleRowMapper.ts`, and `backend/src/data/friendCircleRepository.ts` (including `createCircleCleanupHook()`).
- [ ] 3.2 Create `backend/src/services/friendCircleService.ts` with unit tests in `backend/src/services/friendCircleService.test.ts` (`UT-02`).
- [ ] 3.3 Create `backend/src/routes/friendCircleRoutes.ts` (`requireAuth`) and wire `FriendCircleService`, `createFriendCircleRouter`, and `createCircleCleanupHook()` into `backend/src/registerApiRouters.ts`.
- [ ] 3.4 Add Supertest + PostgreSQL integration tests in `backend/src/routes/friendCircleRoutes.test.ts` covering `IT-02` and `IT-03`, then run `npm test` and `npm run build` in `backend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Primary interfaces**, **API endpoints**, **Integration points**, and **Development sequencing → Build order (step 3)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [ ] UT-02 - `FriendCircleService` enforces per-owner uniqueness, friend-only membership, owner-only `404` isolation, and zero-collateral deletion

### Integration tests (if applicable)

- [ ] IT-02 - Circle CRUD, many-to-many assignment, cross-owner `404` privacy isolation, and zero-collateral delete
- [ ] IT-03 - Transactional circle cleanup on Unfriend and Block

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/data/friendCircleQueries.ts`
- `backend/src/data/friendCircleRowMapper.ts`
- `backend/src/data/friendCircleRepository.ts`
- `backend/src/services/friendCircleService.ts`
- `backend/src/services/friendCircleService.test.ts`
- `backend/src/routes/friendCircleRoutes.ts`
- `backend/src/routes/friendCircleRoutes.test.ts`
- `backend/src/registerApiRouters.ts`
