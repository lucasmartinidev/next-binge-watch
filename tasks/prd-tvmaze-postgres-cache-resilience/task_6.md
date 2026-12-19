# Task 6.0: Add end-to-end integration and Playwright tests verifying restart persistence, burst deduplication, and resilience

## Overview

Validate the complete Layer 1 PostgreSQL caching pipeline through Express routes against real PostgreSQL (`TEST_DATABASE_URL`) and Playwright E2E, confirming cross-restart persistence, normalized query reuse, concurrent deduplication, pre-sorted person credits, rate-limit queueing, and `stale-if-error` failover.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Follow `.agents/rules/tests.md` (`>= 80%` backend coverage, FIRST principles, Playwright tests under `e2e/`). Run `cd backend && npm test && npm run build` and `cd e2e && npx playwright test`.
</rules>

<requirements>
- FR1–FR14: End-to-end verification across Search, Series Profile, Person Profile, and Collaborations with zero regression.
</requirements>

## Subtasks

- [x] 6.1 Create `backend/src/routes/tvmazeCacheRoutes.test.ts` verifying cross-app-restart PostgreSQL cache hits (normalized search variants, show profile, pre-sorted person credits), 5-way concurrent request deduplication, rate-limit queueing, and `stale-if-error` failover on upstream `503`/`429`.
- [x] 6.2 Create `e2e/tvmaze-postgres-cache.spec.ts` verifying accent/case-variant searches and Series/Person profile reloads render consistently with zero console or network errors.
- [x] 6.3 Run full backend suite (`npm test && npm run build`) and Playwright E2E regression suite.

## Implementation details

Follow `IT-02`, `IT-03`, and `E2E-01` in `tasks/prd-tvmaze-postgres-cache-resilience/techspec.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

- N/A (unit tests completed in Tasks 2.0–5.0).

### Integration tests (if applicable)

- [x] IT-02 - Search, Series, and Person routes persist across app restarts and deduplicate bursts
- [x] IT-03 - End-to-end `stale-if-error` and rate-limit failover through Express routes

### E2E tests (if applicable)

- [x] E2E-01 - Accent/case-variant searches and Series/Person profile reloads reuse Postgres cache

## Relevant files

- `backend/src/routes/tvmazeCacheRoutes.test.ts`
- `e2e/tvmaze-postgres-cache.spec.ts`
