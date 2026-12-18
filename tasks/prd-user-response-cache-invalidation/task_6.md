# Task 6.0: Add comprehensive integration tests (all 8 mutation domains + isolation) and Playwright E2E validation

## Overview

Validate the complete two-tier PostgreSQL JSONB cache and surgical invalidation system end-to-end via PostgreSQL-backed route integration tests covering all 8 mutation domains, multi-user/locale isolation, midnight rollover, and Playwright E2E regression tests.

<skills>
### Skill compliance

No frontend application code modified; Playwright E2E lives under `e2e/` per `.agents/rules/tests.md`.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Maintain `>= 80%` backend coverage, FIRST test principles, and run `cd backend && npm test && npm run build` plus `cd e2e && npx playwright test`.
</rules>

<requirements>
- FR1–FR13: End-to-end validation of Layer 2 hits, surgical GIN invalidation across all 8 mutation domains, daily rollover, multi-user & locale isolation, anonymous bypass, and `X-Cache` telemetry.
</requirements>

## Subtasks

- [ ] 6.1 Create `backend/src/routes/userResponseCacheRoutes.test.ts` verifying `IT-02` (multi-user isolation, `en`/`pt-BR` locale isolation, `X-Cache` transitions, cross-restart persistence, anonymous bypass, and daily `calendar_date` rollover).
- [ ] 6.2 Create `backend/src/routes/userResponseCacheInvalidation.test.ts` verifying `IT-03` (Watchlist, Episodes same-status vs status-transition, Custom Lists metadata/person membership, Watch Streamings + GIN isolation of unrelated caches) and `IT-04` (Subscriptions, Series Availability cross-user, Admin Streaming Catalog global, Admin User delete `"Former user"` + role change).
- [ ] 6.3 Create `e2e/user-response-cache.spec.ts` verifying `E2E-01` (live browser flow confirming `X-Cache: HIT-USER` on repeat visits and immediate UI refresh after watchlist, episode, custom list, watch streaming, and availability mutations in `en` and `pt-BR`).
- [ ] 6.4 Run full backend suite (`npm test && npm run build`) and full Playwright E2E regression suite.

## Implementation details

Follow `IT-02`, `IT-03`, `IT-04`, and `E2E-01` in `tasks/prd-user-response-cache-invalidation/techspec.md`.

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

- [ ] IT-02 - Multi-user isolation, bilingual locale keying, `X-Cache` transitions, and restart persistence
- [ ] IT-03 - Surgical invalidation on Watchlist, Episodes, Custom Lists, and Watch Streamings
- [ ] IT-04 - Cross-user/global invalidation on Subscriptions, Series Availability, Admin Streaming Catalog, and Admin User delete/role

### E2E tests (if applicable)

- [ ] E2E-01 - Authenticated Search, Series, and Person flows show `HIT-USER` and refresh immediately after mutations

## Relevant files

- `backend/src/routes/userResponseCacheRoutes.test.ts`
- `backend/src/routes/userResponseCacheInvalidation.test.ts`
- `e2e/user-response-cache.spec.ts`
