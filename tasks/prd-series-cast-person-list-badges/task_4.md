# Task 4.0: Add Playwright E2E test for series cast and crew person list badges

## Overview

Add an end-to-end Playwright test verifying the complete flow across backend, PostgreSQL cache, and frontend UI: creating custom people lists (including short and >16-char names), adding cast and crew members to them, confirming shortest-name `+N` and `...` truncation pills and tooltips on `/series/:id`, and confirming immediate updates after renaming/removing a list.

<skills>
### Skill compliance

No React authoring skill is required for Playwright specs, though selectors must use accessible roles/labels matching the frontend implementation.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and `.agents/rules/tests.md` were read and apply:
- Place E2E tests in `e2e/` using Playwright.
- Ensure `backend/` is built (`npm run build`) and PostgreSQL 18.7 (`npm run db:up`) is running before executing `cd e2e && npx playwright test e2e/series-cast-person-list-badges.spec.ts`.
- Keep tests independent, deterministic, and self-validating.
</rules>

<requirements>
- FR1–FR12 validated end-to-end across authenticated and cache-refresh flows.
</requirements>

## Subtasks

- [ ] 4.1 Create `e2e/series-cast-person-list-badges.spec.ts` covering sign-in, creating multiple custom people lists (short, equal-length tie, and >16-character names), assigning cast and crew members, opening `/series/:id`, verifying pill text, truncation, and tooltip attributes.
- [ ] 4.2 Extend the spec to rename/remove a people list and verify the series profile immediately refreshes its badges (confirming Layer 2 cache invalidation).
- [ ] 4.3 Run `cd e2e && npx playwright test e2e/series-cast-person-list-badges.spec.ts` and confirm all assertions pass cleanly.

## Implementation details

See `techspec.md` section **Testing approach -> E2E tests**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-04
- AC-05
- AC-06
- AC-07

## Task tests

### Unit tests

Not applicable for this task.

### Integration tests

Not applicable for this task.

### E2E tests

- [ ] E2E-01 - Series profile displays shortest-name `+N` and truncated pills on cast and crew

## Relevant files

- `e2e/series-cast-person-list-badges.spec.ts` (new)
