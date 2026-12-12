# Task 6.0: Playwright E2E tests for direct series sharing and recommended series inbox

## Overview

Implement end-to-end Playwright coverage verifying direct series sharing from `/series/:id` via circle snapshot + note, active re-share deduplication, header unread badge and `/shared` **Recommended Series** filters, **Mark all as seen**, one-click **+ Add to Watchlist** (auto-marking seen), **Dismiss**, automatic cleanup on Unfriend/Block, and bilingual responsive layouts.

<skills>
### Skill compliance

No specific frontend implementation skill applies to Playwright E2E specs; prioritize accessible roles and labels consistent with WCAG 2.1 Level AA.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: E2E tests live under `e2e/`, follow FIRST/independent setup against `TEST_DATABASE_URL`, ≤ 100 lines/file and ≤ 30 lines/function.
</rules>

<requirements>
- FR1–FR13: Full-stack verification of direct series sharing, snapshot circle picking, anti-spam deduplication, unread header badge, `/shared` Recommended Series inbox actions, automatic cleanup on Unfriend/Block, and `en`/`pt-BR` responsive rendering.
</requirements>

## Subtasks

- [ ] 6.1 Create `e2e/user-series-sharing-inbox.spec.ts` implementing `E2E-01`, `E2E-02`, `E2E-03`, and `E2E-04`.
- [ ] 6.2 Build `backend/` (`npm run build`), ensure PostgreSQL 18.7 is running, and run `cd e2e && npx playwright test user-series-sharing-inbox.spec.ts` plus the full Playwright regression suite.

## Implementation details

Follow `techspec.md` sections **Testing approach → E2E tests (`E2E-01`–`E2E-04`)** and **Development sequencing → Build order (step 6)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06

## Task tests

### Unit tests (if applicable)

Not applicable (covered in Tasks 2.0–5.0).

### Integration tests (if applicable)

Not applicable (covered in Tasks 1.0 and 3.0).

### E2E tests (if applicable)

- [ ] E2E-01 - Share series from `/series/:id` via circle snapshot + note, and re-share deduplication
- [ ] E2E-02 - Header unread badge, `/shared` Recommended Series filters, **Mark all as seen**, **+ Add to Watchlist**, and **Dismiss**
- [ ] E2E-03 - Automatic cleanup of recommendations and unread badge on Unfriend/Block
- [ ] E2E-04 - Bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) Share modal and `/shared` two-tab hub

## Relevant files

- `e2e/user-series-sharing-inbox.spec.ts`
