# Task 6.0: Add Playwright E2E test for anti-spoiler tracking and smart recommendation modal flow

## Overview

Add an end-to-end Playwright test verifying the complete multi-user workflow across backend, PostgreSQL, and frontend: smart candidate context badges (status, visible vs hidden private custom lists, Netflix match, Rakuten Viki subtitled-only warning, neutral no-metadata), quick filters, non-blocking selection, live anti-spoiler progress (`%`, episodes, `S#E#`/`T#E#`), continuity after inbox dismissal, resend/update note, received notice, private progress redaction, and zero background `401` errors for anonymous visitors.

<skills>
### Skill compliance

No React authoring skill is required for Playwright specs, though selectors must use accessible roles and labels matching the implemented UI.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and `.agents/rules/tests.md` were read and apply:
- Place E2E tests in `e2e/` using Playwright.
- Build `backend/` (`npm run build`) and ensure PostgreSQL 18.7 (`npm run db:up`) is running before running `cd e2e && npx playwright test e2e/series-recommendations-tracking.spec.ts`.
- Keep tests independent, repeatable, and self-validating.
</rules>

<requirements>
- FR1–FR9 verified end-to-end across multi-user friendship, privacy, availability, and recommendation flows.
</requirements>

## Subtasks

- [ ] 6.1 Create `e2e/series-recommendations-tracking.spec.ts` covering multi-user setup (friends with visible vs private settings, Rakuten Viki subtitled-only vs Netflix availability, visible vs private custom lists), modal badges/warnings/filters, non-blocking submission, live anti-spoiler progress tracking, inbox dismissal continuity, resend note, received banner, and unauthenticated zero-401 check.
- [ ] 6.2 Run `cd e2e && npx playwright test e2e/series-recommendations-tracking.spec.ts` and verify all assertions pass cleanly.

## Implementation details

See `techspec.md` section **Testing approach -> E2E tests**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-09
- AC-10

## Task tests

### Unit tests

Not applicable for this task.

### Integration tests

Not applicable for this task.

### E2E tests

- [ ] E2E-01 - Anti-spoiler recommendation tracking on Series Profile + smart context Share Modal flow

## Relevant files

- `e2e/series-recommendations-tracking.spec.ts` (new)
