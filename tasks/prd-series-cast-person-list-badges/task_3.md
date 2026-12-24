# Task 3.0: Implement frontend person list badge utility, summary pill, localization, and Cast/Crew card integration

## Overview

Implement the pure shortest-name selection and 16-character truncation utility, render a non-interactive color-coded summary pill with an accessible full-names tooltip inside `PersonCreditCard`, wire `member.lists` through `CastGrid` and `CrewGrid`, and add `en`/`pt-BR` localization strings.

<skills>
### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Must be loaded before editing any frontend component, hook, type, or test. Ensure clean prop typing, Tailwind design tokens (`LIST_COLOR_STYLES`), and strict WCAG 2.1 AA accessibility (no nested interactive elements inside `<Link>` or `<button>`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`, named constants for `16` and `13`.
- Localize all user-facing strings in both `en` and `pt-BR`.
- Maintain `>= 80%` coverage and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.
</rules>

<requirements>
- FR5: Select the list with the fewest characters, breaking ties by the first list encountered.
- FR6: Cap displayed list name at 16 characters (`13` characters trimmed + `...` when > 16).
- FR7: Render `[Name]` for 1 list and `[Name +N]` (`N = total - 1`) for multiple lists.
- FR8: Style the pill with the selected list's color palette token.
- FR9: Expose all full list names separated by commas via tooltip (`title`) and localized `aria-label` without nesting interactive elements inside credit cards.
</requirements>

## Subtasks

- [x] 3.1 Add optional `lists?: ListBadgeSummary[]` to `CastMember` and `CrewMember` in `frontend/src/types/series.ts`.
- [x] 3.2 Add localized tooltip/accessible label keys in `frontend/src/i18n/en.ts` and `frontend/src/i18n/pt-BR.ts`.
- [x] 3.3 Create `frontend/src/components/series/personListBadgeUtils.ts` with `selectPrimaryPersonList`, `formatPersonListBadgeName`, and `buildPersonListBadgeSummary`.
- [x] 3.4 Create `frontend/src/components/series/PersonListSummaryPill.tsx` rendering the non-interactive colored `<span>` pill with tooltip and localized `aria-label`.
- [x] 3.5 Update `PersonCreditCard.tsx`, `CastGrid.tsx`, and `CrewGrid.tsx` to pass and render `lists` cleanly in both normal navigation mode and collaboration selection mode.
- [x] 3.6 Add unit tests (`UT-01`, `UT-02`, `UT-03`, `UT-05`) verifying selection, tie-breaking, truncation, tooltips, color tokens, and card rendering.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> Primary interfaces**
- **Implementation design -> Data models -> `PersonListBadgeSummary`**
- **Technical considerations -> Key decisions** and **Known risks**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests

- [x] UT-01 - `selectPrimaryPersonList` picks shortest name and breaks ties by first match
- [x] UT-02 - `formatPersonListBadgeName` caps at 16 chars (`13` + `...`)
- [x] UT-03 - `buildPersonListBadgeSummary` formats single vs multiple lists & comma tooltip
- [x] UT-05 - `PersonCreditCard` / `CastGrid` / `CrewGrid` render pill, tooltip, and link

### Integration tests

Not applicable for this task (covered in Tasks 1.0 and 2.0).

### E2E tests

Not applicable for this task (covered in Task 4.0).

## Relevant files

- `frontend/src/types/series.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
- `frontend/src/components/series/personListBadgeUtils.ts` (new)
- `frontend/src/components/series/personListBadgeUtils.test.ts` (new)
- `frontend/src/components/series/PersonListSummaryPill.tsx` (new)
- `frontend/src/components/series/PersonCreditCard.tsx`
- `frontend/src/components/series/CastGrid.tsx`
- `frontend/src/components/series/CrewGrid.tsx`
- `frontend/src/views/SeriesProfileView.test.tsx`
