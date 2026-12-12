# Task 3.0: Backend list-share repository, read-only projection, cleanup hook, service, and routes

## Overview

Implement PostgreSQL persistence and transactional mode-switch cleanup for `list_shares`, export `createListShareCleanupHook()` wired into Delivery 2's `FriendshipService`, build the zero-leakage `sharedListProjection` (with graceful TVmaze fallback), implement `SharedListService` enforcing FR7 authorization, and mount all `/api/lists/:listId/sharing`, `/api/profiles/:username/lists*`, and `/api/shared/lists*` routes.

<skills>
### Skill compliance

No project frontend skills apply to this backend task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `routes → services → data`, ≤ 100 lines/file, ≤ 30 lines/function, centralized non-PII `logger`, zero `any`, and `npm test` + `npm run build` passing in `backend/` with ≥ 80% coverage.
</rules>

<requirements>
- FR1–FR4, FR6–FR12, FR14, FR16: Owner-only sharing config, friend-only recipient validation, atomic clear of `list_shares` when switching away from `selected`, indistinguishable `404` on unauthorized/blocked reads, dedicated non-owner projection omitting owner `lists`/`watchStreamings` (with graceful `ownerTotalEpisodes: null` fallback), recipient leave-share, and transactional cleanup on Unfriend/Block.
</requirements>

## Subtasks

- [ ] 3.1 Create `backend/src/data/listShareQueries.ts`, `backend/src/data/listShareRowMapper.ts`, and `backend/src/data/listShareRepository.ts` (including `createListShareCleanupHook()`).
- [ ] 3.2 Create `backend/src/services/sharedListProjection.ts` and `backend/src/services/sharedListService.ts` with unit tests in `backend/src/services/sharedListService.test.ts` (`UT-02`).
- [ ] 3.3 Create `backend/src/routes/sharedListRoutes.ts` (`requireAuth`) and wire `SharedListService`, `createSharedListRouter`, and `createListShareCleanupHook()` in `backend/src/registerApiRouters.ts`.
- [ ] 3.4 Add Supertest + PostgreSQL integration tests in `backend/src/routes/sharedListRoutes.test.ts` covering `IT-02`, `IT-03`, and `IT-04`, then run `npm test` and `npm run build` in `backend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Primary interfaces**, **API endpoints**, **Integration points**, and **Development sequencing → Build order (step 3)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- [ ] UT-02 - `SharedListService` & `sharedListProjection` enforce FR7 authorization, friend-only recipients, `selected` clear on mode switch, zero leakage (`lists`/`watchStreamings` omitted), and TVmaze graceful fallback

### Integration tests (if applicable)

- [ ] IT-02 - Owner `GET/PUT /api/lists/:listId/sharing` on primary & custom lists, friend validation, and mode-switch cleanup
- [ ] IT-03 - Cross-user `/api/profiles/:username/lists*` authorization matrix and anti-leakage projection
- [ ] IT-04 - `/api/shared/lists`, recipient leave-share, and transactional cleanup on Unfriend/Block

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/data/listShareQueries.ts`
- `backend/src/data/listShareRowMapper.ts`
- `backend/src/data/listShareRepository.ts`
- `backend/src/services/sharedListProjection.ts`
- `backend/src/services/sharedListService.ts`
- `backend/src/services/sharedListService.test.ts`
- `backend/src/routes/sharedListRoutes.ts`
- `backend/src/routes/sharedListRoutes.test.ts`
- `backend/src/registerApiRouters.ts`
