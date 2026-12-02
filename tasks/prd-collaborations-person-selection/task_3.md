# Task 3.0: Frontend Integrations: Unified selection mode on Series Profile and Custom People Lists

## Overview

Wire `useCollaborationSelection` and `CollaborationSelectionBar` into both `SeriesProfileView` (unifying Cast and Crew with person-ID deduplication, hidden for unauthenticated visitors) and `ListDetailView` (for `custom_list_people` lists, suppressing per-card removal actions while selecting) so both screens deliver identical selection UX, keyboard accessibility, and pre-populated handoff to `/collaborations`.

<skills>
### Skill compliance

- `.agents/skills/react/SKILL.md` (`$react`): Load and apply before modifying any component or view (keep every component/function `<= 30` lines and every file `<= 100` lines by extracting focused subcomponents where needed, explicit props with zero `{...props}` spreading, accessible `<button aria-pressed>` toggle semantics, Tailwind CSS styling).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:
- Keep every modified `.tsx` file `<= 100` lines, every component/function `<= 30` lines, `<= 3` parameters, zero blank lines inside functions, zero unnecessary comments, and zero `any`.
- Keep frontend API calls encapsulated in `services/` and avoid duplicating selection state logic across views.
- Follow `tests.md` and `AGENTS.md`: run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` with `>= 80%` coverage.
</rules>

<requirements>
- FR4, FR5, FR6, FR7, FR8: Render consistent selection trigger & sticky toolbar on Series Profile (hidden for unauthenticated visitors, disabled at 0 people) and Custom People Lists (disabled at 0 people), toggling cards manually instead of navigating while active.
- FR9: Suppress/disable per-card Remove buttons on `PersonListCard` while selection mode is active.
- FR10, FR11, FR12, FR13, FR14: Deduplicate multi-role people across Cast and Crew by `personId`, enforce the 8-person cap with localized feedback, discard draft selection on Cancel, and navigate to `/collaborations?personIds=...` with `preselectedPeople` when Explore Collaborations is clicked.
</requirements>

## Subtasks

- [ ] 3.1 Update `frontend/src/components/series/PersonCreditCard.tsx`, `CastGrid.tsx`, and `CrewGrid.tsx` to accept optional selection props and switch cleanly between normal `<Link>` navigation and accessible `<button aria-pressed>` toggle cards with visible selected indicator.
- [ ] 3.2 Update `frontend/src/views/SeriesProfileView.tsx` to instantiate `useCollaborationSelection(countDistinctSeriesPeople(profile.cast, profile.crew))`, render `CollaborationSelectionBar` directly above `CastGrid` and `CrewGrid` only when `isAuthenticated` is true, share unified selection props with both grids, and navigate via `buildCollaborationsHandoffTarget`.
- [ ] 3.3 Update `frontend/src/components/lists/PersonListCard.tsx` and `frontend/src/views/ListDetailView.tsx` so `entityType === 'person'` lists render the identical `CollaborationSelectionBar` directly below `ListDetailHeader`, toggle cards with matching visual/ARIA affordances while hiding per-card Remove buttons in selection mode, and navigate via `buildCollaborationsHandoffTarget` (while leaving `entityType === 'series'` lists unchanged).
- [ ] 3.4 Expand `frontend/src/views/SeriesProfileView.test.tsx` and `frontend/src/views/ListDetailView.test.tsx` to cover `IT-02`, `IT-03`, and `IT-04`; run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.

## Implementation details

Follow [techspec.md](techspec.md) sections **System architecture → Frontend (`PersonCreditCard`, `CastGrid`, `CrewGrid`, `SeriesProfileView`, `PersonListCard`, `ListDetailView`)**, **Data models (`CollaborationsHandoffQuery` & Cast/Crew summary normalization)**, and **Technical considerations → Key decisions & Known risks (file/function size limits)**.

## Related acceptance criteria

- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08
- AC-10

## Task tests

### Unit tests (if applicable)

Not applicable (selection hook & bar unit tests are in Task 2.0).

### Integration tests (if applicable)

- [ ] IT-02 - `SeriesProfileView` hides selection controls for visitors and disables start button when 0 people
- [ ] IT-03 - `SeriesProfileView` unifies Cast & Crew selection with deduplication and navigates to `/collaborations`
- [ ] IT-04 - `ListDetailView` (`custom_list_people`) provides identical selection mode and suppresses Remove button

### E2E tests (if applicable)

Not applicable for this task (covered in Task 4.0).

## Relevant files

- `frontend/src/components/series/PersonCreditCard.tsx`
- `frontend/src/components/series/CastGrid.tsx`
- `frontend/src/components/series/CrewGrid.tsx`
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/views/SeriesProfileView.test.tsx`
- `frontend/src/components/lists/PersonListCard.tsx`
- `frontend/src/views/ListDetailView.tsx`
- `frontend/src/views/ListDetailView.test.tsx`
