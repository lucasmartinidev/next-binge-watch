# Task 3.0: Backend friendship repository, relationship resolver, service, and HTTP routes

## Overview

Implement PostgreSQL persistence and atomic transactions for friendships, pending requests, blocks, and `RelationshipCleanupHook` execution; build `FriendshipRelationshipResolver` and `FriendshipService`; expose all `requireAuth`-protected HTTP endpoints; and wire live friendship/block resolution into `UserProfileService` via `registerApiRouters.ts`.

<skills>
### Skill compliance

No project frontend skills apply to this backend task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `routes → services → data` unidirectional layering, ≤ 100 lines per file, ≤ 30 lines per function, ≤ 3 parameters, centralized `logger` without logging PII (`message` text or `email`), zero `any`, and `npm test` + `npm run build` passing in `backend/` with ≥ 80% coverage.
</rules>

<requirements>
- FR1–FR4: Exact case-insensitive username lookup (`GET /api/friendships/lookup`) with privacy-filtered preview, self indicator (`isSelf: true`), and identical `404` for partial/unknown/inactive/blocked-by-target accounts.
- FR5–FR14: Full invite lifecycle (`POST/GET/accept/decline/cancel`), mutual friendship listing and atomic unfriend, atomic block (removing friendship + pending requests in both directions + running `RelationshipCleanupHook[]`), unblock (restoring `none`), and summary counts (`GET /api/friendships/summary`).
- FR15: Plug `FriendshipRelationshipResolver` into `UserProfileService` so `GET /api/profiles/:username` activates live `friends` visibility, `blocked_by_me` null-fields response, and `blocked_by_target` `404`.
</requirements>

## Subtasks

- [x] 3.1 Create `backend/src/data/friendshipQueries.ts` and `backend/src/data/friendshipRowMapper.ts` with parameterized SQL queries and pure mappers (applying Delivery 1 visibility rules to friend/request previews and omitting profile fields for blocked entries).
- [x] 3.2 Create `backend/src/data/friendshipRepository.ts` implementing `FriendshipStore` with atomic PostgreSQL transactions for `acceptRequest`, `unfriend` (invoking `RelationshipCleanupHook[]`), and `blockUser` (inserting block, deleting friendships and requests in both directions, and invoking `RelationshipCleanupHook[]`).
- [x] 3.3 Create `backend/src/services/friendshipRelationshipResolver.ts` and `backend/src/services/friendshipService.ts` enforcing all business rules, anti-enumeration `404`s, conflict handling (`23505` -> `409`), and non-PII structured audit logs, with unit tests in `backend/src/services/friendshipService.test.ts` (`UT-02`).
- [x] 3.4 Create `backend/src/routes/friendshipRoutes.ts` (`requireAuth` on all routes) and wire `FriendshipRepository`, `FriendshipRelationshipResolver`, `FriendshipService`, and `createFriendshipRouter` in `backend/src/registerApiRouters.ts`.
- [x] 3.5 Add Supertest + PostgreSQL integration tests in `backend/src/routes/friendshipRoutes.test.ts` (and update `backend/src/routes/userProfileRoutes.test.ts` for `relationship` on `PublicUserProfile`) covering `IT-02`, `IT-03`, and `IT-04`, then run `npm test` and `npm run build` in `backend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Primary interfaces**, **API endpoints**, **Monitoring and observability**, and **Development sequencing → Build order (step 3)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-02 - `FriendshipService` enforces lookup rules, invite state transitions, unfriend, block/unblock, and cleanup hooks

### Integration tests (if applicable)

- [x] IT-02 - Exact username lookup (`GET /api/friendships/lookup`) and anti-enumeration `404`
- [x] IT-03 - Full invite lifecycle (`POST/GET/accept/decline/cancel`) & `GET /api/friendships/summary` badge counts
- [x] IT-04 - Unfriend, transactional block/unblock, profile isolation, and `RelationshipCleanupHook` invocation

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/data/friendshipQueries.ts`
- `backend/src/data/friendshipRowMapper.ts`
- `backend/src/data/friendshipRepository.ts`
- `backend/src/services/friendshipRelationshipResolver.ts`
- `backend/src/services/friendshipService.ts`
- `backend/src/services/friendshipService.test.ts`
- `backend/src/routes/friendshipRoutes.ts`
- `backend/src/routes/friendshipRoutes.test.ts`
- `backend/src/routes/userProfileRoutes.test.ts`
- `backend/src/registerApiRouters.ts`
