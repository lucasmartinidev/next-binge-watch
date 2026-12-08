# Task 6.0: Add Playwright E2E suite and run full-stack verification

## Overview

Create the Playwright end-to-end test suite `e2e/streaming-services-catalog.spec.ts` validating the full Admin Streaming Services Catalog flow against the real compiled backend, Vite frontend, and isolated PostgreSQL test database, then run all backend, frontend, and E2E test suites and builds to confirm zero regressions.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to Playwright E2E specs (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep E2E tests in root `e2e/` outside `frontend/` and `backend/`, following `e2e/user-authentication.spec.ts` patterns.
- Keep `e2e/streaming-services-catalog.spec.ts` clean, readable, and compliant with JS/TS standards (strict `===`, no `any`, no comments, deterministic assertions).
- Ensure `backend/` is built (`npm run build`) and PostgreSQL 18.7 is running (`npm run db:up`) before running `npx playwright test` from `e2e/`.
- Verify `backend/` (`npm test`, `npm run build`), `frontend/` (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`), and `e2e/` (`npx playwright test`) all pass cleanly.
- No deviations.
</rules>

<requirements>
- FR1–FR13: Verify end-to-end seeded catalog visibility, `ADMIN` create/duplicate/edit/deactivate/reactivate/delete lifecycle, active catalog API exclusion of deactivated services, `USER` RBAC denial, bilingual `en`/`pt-BR` localization, keyboard modal close, and responsive desktop/mobile layout.
</requirements>

## Subtasks

- [x] 6.1 Create `e2e/streaming-services-catalog.spec.ts` implementing `E2E-01` (admin sees 6 seeded Brazilian services; `USER` has no nav link and is denied `/admin/streaming-services`), `E2E-02` (create `"Viki Rakuten"`, duplicate `"viki rakuten"` rejection, edit & reload persistence), `E2E-03` (deactivate, filter inactive, verify exclusion from `GET /api/streaming-services`, reactivate, confirm physical delete), and `E2E-04` (`en` & `pt-BR` bilingual toggle, Escape modal close, `1280x720` and `375x812` zero horizontal overflow).
- [x] 6.2 Run full backend validation (`cd backend && npm test && npm run build`) and frontend validation (`cd frontend && npm test && npm run lint && npm run typecheck && npm run build`).
- [x] 6.3 Run the complete Playwright E2E suite (`cd e2e && npx playwright test`) against the isolated test database and verify every spec passes cleanly.

## Implementation details

See `techspec.md` sections **Testing approach > E2E tests**, **Development sequencing > Build order (step 6)**, and **Development sequencing > Technical dependencies**.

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

Not applicable to Task 6.0 (covered in Tasks 2.0, 3.0, 4.0, and 5.0).

### Integration tests

Not applicable to Task 6.0 (covered in Tasks 1.0 and 3.0).

### E2E tests

- [x] E2E-01 - Admin opens `/admin/streaming-services` and sees seeded catalog; `USER` is denied access
- [x] E2E-02 - Admin creates `"Viki Rakuten"`, sees duplicate error, edits details, and verifies reload persistence
- [x] E2E-03 - Admin deactivates, filters inactive, verifies active API exclusion, reactivates, and deletes service
- [x] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`1280×720` & `375×812`) layout and keyboard navigation

## Relevant files

- `tasks/prd-streaming-services-catalog/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `e2e/streaming-services-catalog.spec.ts` (new)
- `e2e/playwright.config.ts`
- `e2e/user-authentication.spec.ts` (reference pattern)
