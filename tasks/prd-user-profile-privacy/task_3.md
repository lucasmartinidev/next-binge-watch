# Task 3.0: Backend profile repository, service, and authenticated HTTP routes

## Overview

Implement PostgreSQL persistence and aggregation queries for user profiles, watching stats, and active subscriptions, build `UserProfileService` with conditional lazy loading and anti-enumeration `404` behavior, and expose `requireAuth`-protected HTTP routes (`GET /api/profile`, `PATCH /api/profile`, `GET /api/profiles/:username`).

<skills>
### Skill compliance

No project frontend skills apply to this backend task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `routes → services → data` unidirectional layering, ≤ 100 lines per file, ≤ 30 lines per function, ≤ 3 parameters, centralized `logger` without logging PII (`email`/`bio`), no `any`, and `npm test` + `npm run build` passing in `backend/` with ≥ 80% coverage.
</rules>

<requirements>
- FR4, FR5, FR6: Aggregate `memberSince`, live watching statistics (`totalSeries`, `wantToWatch`, `watching`, `watched`, `watchedEpisodes`), and active streaming subscriptions (omitting private billing fields) only when visible to the viewer.
- FR7, FR8, FR9, FR10, FR11: Enforce `requireAuth` (`401` anonymous), case-insensitive `:username` lookup, indistinguishable `404` for nonexistent/inactive/blocked accounts, owner-only editing on `PATCH /api/profile`, and zero leakage of private fields, `email`, or `visibility` in cross-user responses.
</requirements>

## Subtasks

- [x] 3.1 Create `backend/src/data/userProfileQueries.ts` and `backend/src/data/userProfileRowMapper.ts` with parameterized SQL queries and pure mappers for profile rows, watching stats, and active subscriptions (non-billing projection).
- [x] 3.2 Create `backend/src/data/userProfileRepository.ts` implementing `UserProfileStore` (`findByUserId`, `findByLowerUsername`, `updateForUser`, `getWatchingStats`, `listActiveSubscriptions`).
- [x] 3.3 Create `backend/src/services/userProfileService.ts` orchestrating `getOwnProfile`, `getProfileByUsername`, and `updateOwnProfile` with injectable `ViewerRelationshipResolver`, conditional stats/subscriptions queries, and structured audit logging, plus unit tests in `backend/src/services/userProfileService.test.ts` (`UT-03`).
- [x] 3.4 Create `backend/src/routes/userProfileRoutes.ts` (`GET /api/profile`, `PATCH /api/profile`, `GET /api/profiles/:username` with `requireAuth`) and wire it in `backend/src/registerApiRouters.ts`.
- [x] 3.5 Add Supertest + PostgreSQL integration tests in `backend/src/routes/userProfileRoutes.test.ts` covering authentication, validation, persistence, live stats/subscriptions aggregation, privacy filtering, anti-leakage, and inactive/unknown `404` (`IT-03`, `IT-04`), then run `npm test` and `npm run build` in `backend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Primary interfaces**, **API endpoints**, and **Monitoring and observability**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-03 - `UserProfileService` orchestrates own profile, cross-user filtering, lazy stats/subscriptions loading, and inactive/blocked `404`

### Integration tests (if applicable)

- [x] IT-03 - `GET /api/profile` & `PATCH /api/profile` authentication, persistence, and validation
- [x] IT-04 - `GET /api/profiles/:username` case-insensitive lookup, live stats/subscriptions, privacy filtering, and anti-leakage

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/data/userProfileQueries.ts`
- `backend/src/data/userProfileRowMapper.ts`
- `backend/src/data/userProfileRepository.ts`
- `backend/src/services/userProfileService.ts`
- `backend/src/services/userProfileService.test.ts`
- `backend/src/routes/userProfileRoutes.ts`
- `backend/src/routes/userProfileRoutes.test.ts`
- `backend/src/registerApiRouters.ts`
