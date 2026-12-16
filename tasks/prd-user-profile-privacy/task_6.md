# Task 6.0: Playwright E2E tests for user profile and granular privacy

## Overview

Implement end-to-end Playwright coverage verifying the complete user profile and granular privacy flows across authenticated and anonymous sessions, two distinct users, inactive/unknown accounts, raw API anti-leakage assertions, bilingual locales (`en` and `pt-BR`), and responsive viewports (`375px` and `1280px+`).

<skills>
### Skill compliance

No specific frontend implementation skill applies to Playwright E2E specs, though test selectors should prioritize accessible roles and labels consistent with WCAG 2.1 Level AA.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: E2E tests live under `e2e/` outside `frontend/` and `backend/`, follow FIRST/independent test setup against `TEST_DATABASE_URL`, ≤ 100 lines per file and ≤ 30 lines per function, and verify complete user journeys without duplicating unit-level permutations.
</rules>

<requirements>
- FR1–FR15: End-to-end verification of authentication boundary, privacy-first defaults, profile editing and per-field/section visibility persistence, cross-user server-side filtering with zero JSON leakage, all-private fallback, inactive/unknown `404`, and responsive bilingual UI.
</requirements>

## Subtasks

- [x] 6.1 Create `e2e/helpers/userProfileHelper.ts` with clean helpers for seeding secondary/inactive users, watchlist stats, and subscriptions via existing authenticated APIs.
- [x] 6.2 Create `e2e/user-profile-privacy.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04` (including raw `GET /api/profiles/:username` payload assertions confirming absence of `email`, `visibility`, and hidden fields/sections).
- [x] 6.3 Build `backend/` (`npm run build`), ensure PostgreSQL 18.7 is running, and execute `cd e2e && npx playwright test user-profile-privacy.spec.ts` plus the full E2E regression suite to confirm zero regressions.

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

- [x] E2E-01 - Anonymous redirect & owner default profile with navigation from header
- [x] E2E-02 - Owner edits profile details & granular visibility; second user observes exact filtered profile & payload
- [x] E2E-03 - All-private profile fallback & unknown/inactive user 404
- [x] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`375px` mobile & `1280px+` desktop) profile & edit modal

## Relevant files

- `e2e/helpers/userProfileHelper.ts`
- `e2e/user-profile-privacy.spec.ts`
