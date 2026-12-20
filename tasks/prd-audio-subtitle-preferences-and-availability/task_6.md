# Task 6.0: Add Playwright E2E test for profile audio preferences and series availability language badges

## Overview

Add an end-to-end Playwright test verifying profile audio/subtitle preference editing and friend visibility on `/u/:username`, plus creating/editing a streaming availability entry with `subtitledOnly` and subtitle languages (e.g., *Rakuten Viki*) and confirming updated badges appear immediately on `/series/:id`.

<skills>
### Skill compliance

No React authoring skill is required for Playwright specs, though selectors must target accessible roles and labels matching the frontend UI.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and `.agents/rules/tests.md` were read and apply:
- Place E2E tests in `e2e/` using Playwright.
- Build `backend/` (`npm run build`) and ensure PostgreSQL 18.7 (`npm run db:up`) is running before executing `cd e2e && npx playwright test e2e/audio-preferences-and-availability.spec.ts`.
- Keep tests independent, repeatable, and self-validating.
</rules>

<requirements>
- FR1–FR11 verified end-to-end across User Profile, privacy boundaries, and Series Streaming Availability.
</requirements>

## Subtasks

- [ ] 6.1 Create `e2e/audio-preferences-and-availability.spec.ts` covering owner profile audio preference update (`Dubbed only`, `pt-BR`), privacy verification between friend and non-friend/private states, and series availability `subtitledOnly` + subtitle language creation/display.
- [ ] 6.2 Run `cd e2e && npx playwright test e2e/audio-preferences-and-availability.spec.ts` and confirm all assertions pass.

## Implementation details

See `techspec.md` section **Testing approach -> E2E tests**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests

Not applicable for this task.

### Integration tests

Not applicable for this task.

### E2E tests

- [ ] E2E-01 - Profile audio preference + privacy visibility and series availability language badges

## Relevant files

- `e2e/audio-preferences-and-availability.spec.ts` (new)
