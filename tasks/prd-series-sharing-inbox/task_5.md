# Task 5.0: Frontend ShareSeriesModal on /series/:id and Recommended Series tab on /shared

## Overview

Build `ShareSeriesModal` (embedding Delivery 3's `CircleFriendPicker`, empty-friends guidance to `/friends`, and `0/280` note counter) triggered from `/series/:id`, and build the **Recommended Series** (`Séries indicadas`) tab (`RecommendedSeriesPanel` + `RecommendedSeriesCard`) inside `/shared` (`SharedWithMeView`), wired with `SeriesShareSummaryProvider` in `App.tsx` and verified with component tests.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for small single-responsibility components (≤ 30 lines), explicit props, semantic HTML, WCAG 2.1 Level AA accessibility (focus-trapped modal, `0/280` `aria-describedby` counter, `role="tablist"`, `aria-live` confirmation), and Cyber-Neon Tailwind styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines/file, ≤ 30 lines/function/component, zero blank lines inside functions, zero comments, zero `any`, and passing `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.
</rules>

<requirements>
- FR1, FR2, FR5: Mount **Share with Friends** button on `/series/:id` (`SeriesHeader` / `SeriesProfileView`) opening `ShareSeriesModal` with `CircleFriendPicker`, 0-friends CTA to `/friends`, optional note (`<= 280`), and confirmation toast.
- FR6–FR8, FR11, FR13: Enable **Recommended Series** tab with inline unread pill inside `/shared`, supporting `All`/`Unread` toggle, friend dropdown, series search, **Mark all as seen**, one-click **+ Add to Watchlist** (auto-marking seen & decrementing badge), **Mark as seen**, and **Dismiss**.
</requirements>

## Subtasks

- [ ] 5.1 Create `frontend/src/components/series/ShareSeriesModal.tsx` and integrate **Share with Friends** trigger into `SeriesHeader.tsx` and `SeriesProfileView.tsx`.
- [ ] 5.2 Create `RecommendedSeriesCard.tsx` and `RecommendedSeriesPanel.tsx` under `frontend/src/components/shared/`, update `SharedTabBar.tsx` and `SharedWithMeView.tsx` to host both **Lists** and **Recommended Series**, and wrap `AppRoutes` in `SeriesShareSummaryProvider` inside `frontend/src/App.tsx`.
- [ ] 5.3 Add component tests in `frontend/src/components/series/ShareSeriesModal.test.tsx` and update `frontend/src/views/SharedWithMeView.test.tsx` (`UT-05`), then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)** and **Development sequencing → Build order (step 5)**, plus **User experience** in `prd.md`.

## Related acceptance criteria

- AC-01
- AC-03
- AC-04
- AC-06

## Task tests

### Unit tests (if applicable)

- [ ] UT-05 - `ShareSeriesModal`, `RecommendedSeriesPanel`, and `SharedWithMeView` component tests

### Integration tests (if applicable)

Not applicable (covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/components/series/ShareSeriesModal.tsx`
- `frontend/src/components/series/ShareSeriesModal.test.tsx`
- `frontend/src/components/series/SeriesHeader.tsx`
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/components/shared/RecommendedSeriesCard.tsx`
- `frontend/src/components/shared/RecommendedSeriesPanel.tsx`
- `frontend/src/components/shared/SharedTabBar.tsx`
- `frontend/src/views/SharedWithMeView.tsx`
- `frontend/src/views/SharedWithMeView.test.tsx`
- `frontend/src/App.tsx`
