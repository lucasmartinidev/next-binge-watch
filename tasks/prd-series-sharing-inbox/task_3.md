# Task 3.0: Backend series-share repository, cleanup hook, service, and HTTP routes

## Overview

Implement PostgreSQL persistence and active upsert deduplication for `series_shares`, export `createSeriesShareCleanupHook()` wired into Delivery 2's `FriendshipService`, build `SeriesShareService` (validating accepted friends, capturing server-side series metadata via `TvmazeClient`, reading inbox 100% from PostgreSQL with live `viewerInWatchlist`, and enforcing recipient-only `404` on mutations), and mount all `/api/series-shares/*` routes.

<skills>
### Skill compliance

No project frontend skills apply to this backend task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `routes → services → data`, ≤ 100 lines/file, ≤ 30 lines/function, centralized non-PII `logger` (never logging note text), zero `any`, and `npm test` + `npm run build` passing in `backend/` with ≥ 80% coverage.
</rules>

<requirements>
- FR2–FR4, FR7, FR9, FR10, FR12: Friend-only delivery with server-side series snapshot capture, active upsert deduplication, DB-only inbox read with live recipient watchlist status (0 TVmaze calls), unread summary count, mark-read/read-all/dismiss scoped strictly to recipient (`404` foreign), and transactional cleanup on Unfriend/Block.
</requirements>

## Subtasks

- [x] 3.1 Create `backend/src/data/seriesShareQueries.ts`, `backend/src/data/seriesShareRowMapper.ts`, and `backend/src/data/seriesShareRepository.ts` (including `createSeriesShareCleanupHook()`).
- [x] 3.2 Create `backend/src/services/seriesShareService.ts` with unit tests in `backend/src/services/seriesShareService.test.ts` (`UT-02`).
- [x] 3.3 Create `backend/src/routes/seriesShareRoutes.ts` (`requireAuth`) and wire `SeriesShareService`, `createSeriesShareRouter`, and `createSeriesShareCleanupHook()` in `backend/src/registerApiRouters.ts`.
- [x] 3.4 Add Supertest + PostgreSQL integration tests in `backend/src/routes/seriesShareRoutes.test.ts` covering `IT-02` and `IT-03`, then run `npm test` and `npm run build` in `backend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Backend)**, **Implementation design → Primary interfaces**, **API endpoints**, **Integration points**, and **Development sequencing → Build order (step 3)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05

## Task tests

### Unit tests (if applicable)

- [x] UT-02 - `SeriesShareService` enforces friend-only recipients, server-side TVmaze snapshot capture, recipient-only `404` mutations, and cleanup hook contract

### Integration tests (if applicable)

- [x] IT-02 - `POST /api/series-shares` validation, friend-only check, server snapshot capture, and active upsert deduplication
- [x] IT-03 - Inbox read (0 TVmaze calls), unread summary, mark-read, read-all, dismiss, foreign `404`, and Unfriend/Block cleanup

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/data/seriesShareQueries.ts`
- `backend/src/data/seriesShareRowMapper.ts`
- `backend/src/data/seriesShareRepository.ts`
- `backend/src/services/seriesShareService.ts`
- `backend/src/services/seriesShareService.test.ts`
- `backend/src/routes/seriesShareRoutes.ts`
- `backend/src/routes/seriesShareRoutes.test.ts`
- `backend/src/registerApiRouters.ts`
