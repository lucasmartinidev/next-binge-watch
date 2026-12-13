# Task 5.0: Frontend ListShareModal, ProfileListsSection, SharedListDetailView, and /shared Lists hub

## Overview

Build the Share & Visibility modal (embedding Delivery 3's `CircleFriendPicker` and copy-link confirmation), `ListVisibilityBadge`, `ProfileListsSection` on `/u/:username`, read-only `SharedListDetailView` (`/u/:username/lists/:listId`) with owner progress pills and quick-add controls, and the protected `/shared` hub (`SharedWithMeView` + `SharedTabBar` + `SharedListsPanel`) linked from `Header.tsx`.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for small single-responsibility components (≤ 30 lines), explicit props, semantic HTML, WCAG 2.1 Level AA accessibility (`role="radiogroup"`, `aria-live="polite"` copy confirmation, `role="tablist"`, `ConfirmDialog`), and Cyber-Neon Tailwind styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines/file, ≤ 30 lines/function/component, zero blank lines inside functions, zero comments, zero `any`, and passing `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.
</rules>

<requirements>
- FR1–FR5, FR8, FR9, FR11, FR13–FR17: Owner visibility badges and `ListShareModal` on `/watchlist`, `/watchlist/:listId`, and own `/u/:username`; authorized lists section on `/u/:username`; read-only `/u/:username/lists/:listId` with owner progress + quick add; `/shared` hub (**Lists** tab) with friend/name filters and **Leave share** confirmation; top nav **Shared with Me** link.
</requirements>

## Subtasks

- [x] 5.1 Create `ListVisibilityBadge.tsx` and `ListShareModal.tsx` under `frontend/src/components/lists/` (integrating `CircleFriendPicker` and copy-link button with `aria-live="polite"` feedback).
- [x] 5.2 Create `frontend/src/components/profile/ProfileListsSection.tsx` and mount it in `frontend/src/views/UserProfileView.tsx`; add visibility badge and Share button triggers to `WatchlistView.tsx` and `ListDetailView.tsx`.
- [x] 5.3 Create `SharedTabBar.tsx`, `SharedListsPanel.tsx`, `SharedSeriesCard.tsx`, and `SharedPersonCard.tsx` under `frontend/src/components/shared/`, plus `SharedWithMeView.tsx` and `SharedListDetailView.tsx` under `frontend/src/views/`.
- [x] 5.4 Register protected `/shared` and `/u/:username/lists/:listId` routes in `frontend/src/App.tsx` and add **Shared with Me** navigation link in `frontend/src/components/layout/Header.tsx`.
- [x] 5.5 Add component tests in `frontend/src/views/SharedListDetailView.test.tsx` and `frontend/src/views/SharedWithMeView.test.tsx` (`UT-04`), then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)** and **Development sequencing → Build order (step 5)**, plus **User experience** in `prd.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-07

## Task tests

### Unit tests (if applicable)

- [x] UT-04 - `ListShareModal`, `ProfileListsSection`, `SharedListDetailView`, and `SharedWithMeView` component tests

### Integration tests (if applicable)

Not applicable (covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/components/lists/ListVisibilityBadge.tsx`
- `frontend/src/components/lists/ListShareModal.tsx`
- `frontend/src/components/profile/ProfileListsSection.tsx`
- `frontend/src/components/shared/SharedTabBar.tsx`
- `frontend/src/components/shared/SharedListsPanel.tsx`
- `frontend/src/components/shared/SharedSeriesCard.tsx`
- `frontend/src/components/shared/SharedPersonCard.tsx`
- `frontend/src/views/SharedWithMeView.tsx`
- `frontend/src/views/SharedListDetailView.tsx`
- `frontend/src/views/SharedListDetailView.test.tsx`
- `frontend/src/views/SharedWithMeView.test.tsx`
- `frontend/src/views/WatchlistView.tsx`
- `frontend/src/views/ListDetailView.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/App.tsx`
