# Task 5.0: Frontend Circles tab, My Friends circle filters, and assignment modals

## Overview

Integrate private contact circles into `/friends` with the **Circles** tab (`CirclesPanel`, `CircleFormModal`, `CircleMembersModal`), add `CircleFilterBar` + private circle badges + `FriendCirclesAssignModal` to **My Friends**, and verify full component tests, lint, typecheck, and build.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for small semantic components (≤ 30 lines), explicit props, accessible color swatch pickers, `aria-pressed` filter chips, focus-trapped modals, and Cyber-Neon Tailwind styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines/file, ≤ 30 lines/function/component, zero blank lines inside functions, zero comments, zero `any`, and passing `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.
</rules>

<requirements>
- FR11, FR12, FR14: Add **Circles** tab in `/friends` (privacy note, empty-state examples, circle cards with avatar stacks, Manage Members/Edit/Delete actions) and enhance **My Friends** with `All` / circle / `Uncategorized` filter chips, private circle badges per friend, and quick **Circles** assignment modal.
</requirements>

## Subtasks

- [ ] 5.1 Create `CircleFormModal.tsx`, `CircleMembersModal.tsx`, and `FriendCirclesAssignModal.tsx` under `frontend/src/components/friends/`.
- [ ] 5.2 Create `CircleFilterBar.tsx` and `CirclesPanel.tsx` under `frontend/src/components/friends/`.
- [ ] 5.3 Update `FriendsTabBar.tsx`, `MyFriendsPanel.tsx`, and `frontend/src/views/FriendsView.tsx` to integrate the **Circles** tab, **My Friends** circle filtering + quick assignment, and automatic circle reload on Unfriend/Block.
- [ ] 5.4 Expand `frontend/src/views/FriendsView.test.tsx` (`UT-05`) and run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)** and **Development sequencing → Build order (step 5)**, plus **User experience** in `prd.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-08

## Task tests

### Unit tests (if applicable)

- [ ] UT-05 - `CirclesPanel`, `CircleFilterBar`, modals, and `FriendsView` integration component tests

### Integration tests (if applicable)

Not applicable (covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/components/friends/CircleFormModal.tsx`
- `frontend/src/components/friends/CircleMembersModal.tsx`
- `frontend/src/components/friends/FriendCirclesAssignModal.tsx`
- `frontend/src/components/friends/CircleFilterBar.tsx`
- `frontend/src/components/friends/CirclesPanel.tsx`
- `frontend/src/components/friends/FriendsTabBar.tsx`
- `frontend/src/components/friends/MyFriendsPanel.tsx`
- `frontend/src/views/FriendsView.tsx`
- `frontend/src/views/FriendsView.test.tsx`
