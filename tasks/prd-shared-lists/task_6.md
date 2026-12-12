# Task 6.0: Playwright E2E tests for list visibility and read-only sharing

## Overview

Implement end-to-end Playwright coverage verifying privacy-first list defaults, `Selected friends` snapshot circle selection, cross-user `/u/:username` list authorization, read-only `/u/:username/lists/:listId` with owner progress + quick-add + zero leakage, `/shared` Lists filtering and leave-share, automatic Unfriend/Block revocation, and bilingual responsive layouts.

<skills>
### Skill compliance

No specific frontend implementation skill applies to Playwright E2E specs; prioritize accessible roles and labels consistent with WCAG 2.1 Level AA.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: E2E tests live under `e2e/`, follow FIRST/independent setup against `TEST_DATABASE_URL`, ≤ 100 lines/file and ≤ 30 lines/function.
</rules>

<requirements>
- FR1–FR17: Full-stack verification of list visibility modes, snapshot circle selection, read-only viewing without cross-list or watch-streaming leakage, `/shared` Lists hub, automatic revocation on Unfriend/Block, and `en`/`pt-BR` responsive rendering.
</requirements>

## Subtasks

- [ ] 6.1 Create `e2e/user-shared-lists.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04`.
- [ ] 6.2 Build `backend/` (`npm run build`), ensure PostgreSQL 18.7 is running, and run `cd e2e && npx playwright test user-shared-lists.spec.ts` plus full regression suite.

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

- [ ] E2E-01 - List visibility defaults, `Selected friends` via circle snapshot, and cross-user profile visibility
- [ ] E2E-02 - Read-only shared list view, owner progress, quick-add to watchlist, and zero leakage payload check
- [ ] E2E-03 - `/shared` Lists tab filtering, leave-share, and automatic revocation on Unfriend/Block
- [ ] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) sharing modal, shared detail, and `/shared` hub

## Relevant files

- `e2e/user-shared-lists.spec.ts`
