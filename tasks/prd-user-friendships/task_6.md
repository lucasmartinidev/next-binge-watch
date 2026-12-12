# Task 6.0: Playwright E2E tests for friendships, exact lookup, blocking, and live profile privacy

## Overview

Implement end-to-end Playwright coverage verifying exact-username lookup, friend request lifecycle with optional message and header badge updates, live `friends`-only profile visibility activation and revocation on unfriend, block isolation (`404`) and unblock restoration, and bilingual responsive layouts across `375px` and `1280px+`.

<skills>
### Skill compliance

No specific frontend implementation skill applies to Playwright E2E specs, though test selectors should prioritize accessible roles and labels consistent with WCAG 2.1 Level AA.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: E2E tests live under `e2e/` outside `frontend/` and `backend/`, follow FIRST/independent test setup against `TEST_DATABASE_URL`, ≤ 100 lines per file and ≤ 30 lines per function, and verify complete user journeys without duplicating unit permutations.
</rules>

<requirements>
- FR1–FR19: End-to-end validation of exact vs partial/inactive lookup, invite send/decline/cancel + header badge count, accept + live `friends` profile visibility, unfriend + visibility revocation, block + indistinguishable `404` isolation + unblock restoration, and `en`/`pt-BR` responsive rendering.
</requirements>

## Subtasks

- [ ] 6.1 Create `e2e/helpers/friendshipHelper.ts` with clean helpers for seeding/cleaning E2E friendship test users and verifying responsive bilingual rendering.
- [ ] 6.2 Create `e2e/user-friendships.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04`.
- [ ] 6.3 Build `backend/` (`npm run build`), ensure PostgreSQL 18.7 is running, and execute `cd e2e && npx playwright test user-friendships.spec.ts` plus the full Playwright regression suite to confirm zero regressions.

## Implementation details

Follow `techspec.md` sections **Testing approach → E2E tests (`E2E-01`–`E2E-04`)** and **Development sequencing → Build order (step 6)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07

## Task tests

### Unit tests (if applicable)

Not applicable (covered in Tasks 2.0–5.0).

### Integration tests (if applicable)

Not applicable (covered in Tasks 1.0 and 3.0).

### E2E tests (if applicable)

- [ ] E2E-01 - Exact username lookup (vs partial/inactive) and friend invite with optional message + cancel/decline + header badge
- [ ] E2E-02 - Accept friend request activates live `friends`-only profile sections; unfriend revokes access
- [ ] E2E-03 - Block removes friendship/requests, enforces `404` isolation on blocked user, and unblock restores `none`
- [ ] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`375px` mobile & `1280px+` desktop) `/friends` hub and `/u/:username` actions

## Relevant files

- `e2e/helpers/friendshipHelper.ts`
- `e2e/user-friendships.spec.ts`
