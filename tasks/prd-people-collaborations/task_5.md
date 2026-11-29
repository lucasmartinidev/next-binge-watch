# Task 5.0: Frontend collaboration results, CollaborationsView, routing & entry points

## Overview

Build the collaboration results UI (`CollaborationFilterBar`, `CollaborationResultCard`, `CollaborationResultsSection`), compose the protected `CollaborationsView` screen with in-place `ListMembershipModal` quick-add/management, register the `/collaborations` route behind `ProtectedRoute`, add the authenticated `Header` navigation link, and add the "Explore Collaborations" CTA on `PersonProfileView` / `PersonHeader`.

<skills>
### Skill compliance

- **`react` (`.agents/skills/react/SKILL.md`):** Load and follow all React 19 + TypeScript standards—small single-responsibility components (`<= 30` lines), explicit props (no `{...props}` spreading), reuse of existing `ListMembershipBadges`, `ListMembershipModal`, `HudPanel`, `MediaImage`, `LoadingState`, `EmptyState`, and `ErrorState`, polite ARIA live regions for async updates, and Tailwind CSS responsive design (`1280px+` and `375px`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read. Relevant constraints:
- Non-test `.tsx` files `<= 100` lines; components/functions `<= 30` lines; `<= 3` parameters; zero blank lines inside functions; zero unnecessary comments; zero `any`.
- Views/components must access backend only via `services/` and custom hooks (`useCollaborations`, `useLists`, `updateSeriesLists`).
- Keep all copy localized in `en` and `pt-BR`; verify `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/` with `>= 80%` coverage.
</rules>

<requirements>
- FR1, FR2, FR3: Mount `/collaborations` inside `ProtectedRoute` (preserving `?personId=` on post-login return) and render the Collaborations link in `Header` only when authenticated.
- FR4, FR5: Add the "Explore Collaborations" action on `PersonHeader` / `PersonProfileView` navigating to `/collaborations?personId=<id>` (passing snapshot route state when signed in; triggering Login redirect with return URL when signed out).
- FR15, FR16, FR17, FR18, FR19: Display ranked full and partial match groups/badges, series poster/title/year/rating, participating contributors with their cast/crew roles, partial-data warning banner, and empty states.
- FR20, FR21, FR22, FR23: Display primary and custom Series list badges (`ListMembershipBadges`), provide list-status filters (`All`, `Not in my lists`, `In my lists`) with live counts, allow quick-adding/updating lists via `ListMembershipModal` + `updateSeriesLists` with immediate state refresh, and link series titles/posters to `/series/:seriesId`.
</requirements>

## Subtasks

- [x] 5.1 Create `frontend/src/components/collaborations/CollaborationFilterBar.tsx` with accessible `aria-pressed` filter controls (`All`, `Not in my lists`, `In my lists`) and live counts.
- [x] 5.2 Create `frontend/src/components/collaborations/CollaborationResultCard.tsx` displaying poster, title link to `/series/:seriesId`, premiere year, rating, match badge, contributor cast/crew roles, `ListMembershipBadges`, and quick "Manage lists" button.
- [x] 5.3 Create `frontend/src/components/collaborations/CollaborationResultsSection.tsx` handling partial-data warnings, full vs. partial match sections, filter bar, result cards grid, and empty states (no collaborations vs. empty filter).
- [x] 5.4 Create `frontend/src/views/CollaborationsView.tsx` integrating `useCollaborations`, `useLists({ type: 'series' })`, `PersonSearchCombobox`, `SelectedPeopleTray`, `CollaborationResultsSection`, `ListMembershipModal`, and polite ARIA live announcements.
- [x] 5.5 Wire `/collaborations` in `frontend/src/App.tsx`, add the authenticated nav link in `frontend/src/components/layout/Header.tsx`, and add the "Explore Collaborations" button in `frontend/src/components/person/PersonHeader.tsx` and `frontend/src/views/PersonProfileView.tsx`.
- [x] 5.6 Add view and navigation tests in `frontend/src/views/CollaborationsView.test.tsx` (and update `PersonProfileView.test.tsx` / `authGuardsAndHeader.test.tsx` as needed) covering `UT-11` and `UT-12`, and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.

## Implementation details

Follow the UI component hierarchy, routing/redirect behavior, in-place badge update flow, and accessibility specifications in `tasks/prd-people-collaborations/techspec.md` under **System architecture → Component overview**, **Integration points**, and **Technical considerations**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-07
- AC-08
- AC-09
- AC-10
- AC-12

## Task tests

### Unit tests (if applicable)

- [x] UT-11 - `CollaborationsView` renders grouped results, partial warning, filter switching, and quick list modal
- [x] UT-12 - `Header` & `PersonProfileView` entry points for authenticated vs. guest users

### Integration tests (if applicable)

Not applicable for this task.

### E2E tests (if applicable)

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/components/collaborations/CollaborationFilterBar.tsx` (new)
- `frontend/src/components/collaborations/CollaborationResultCard.tsx` (new)
- `frontend/src/components/collaborations/CollaborationResultsSection.tsx` (new)
- `frontend/src/views/CollaborationsView.tsx` (new)
- `frontend/src/views/CollaborationsView.test.tsx` (new)
- `frontend/src/App.tsx` (modified)
- `frontend/src/components/layout/Header.tsx` (modified)
- `frontend/src/components/person/PersonHeader.tsx` (modified)
- `frontend/src/views/PersonProfileView.tsx` (modified)
- `frontend/src/views/PersonProfileView.test.tsx` (modified)
- `frontend/src/components/auth/authGuardsAndHeader.test.tsx` (modified)
- `frontend/src/components/lists/ListMembershipModal.tsx` (reused)
- `frontend/src/components/lists/ListMembershipBadges.tsx` (reused)
- `frontend/src/components/auth/ProtectedRoute.tsx` (reused)
- `frontend/src/hooks/useLists.ts` (reused)
- `frontend/src/services/listService.ts` (reused)
