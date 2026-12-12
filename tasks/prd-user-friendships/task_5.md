# Task 5.0: Frontend Friends hub (/friends) and /u/:username contextual relationship actions

## Overview

Build the protected `/friends` hub with its four accessible tabs (**My Friends**, **Requests**, **Add Friend**, **Blocked**), the `FriendInviteModal` dialog, and the `ProfileRelationshipActions` bar mounted inside `ProfileHeaderCard`'s `actionSlot` on `/u/:username` (including the `blocked_by_me` notice and **Unblock** action), wired cleanly in `App.tsx` with component tests.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for small single-responsibility components (≤ 30 lines), explicit props, semantic HTML, WCAG 2.1 Level AA accessibility (`role="tablist"`/`"tab"`/`"tabpanel"`, focus trapping/restoration, `ConfirmDialog` confirmations, `aria-invalid`/`aria-describedby`/`role="alert"`), and Cyber-Neon Tailwind styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines per file, ≤ 30 lines per function/component, zero blank lines inside functions, zero comments, zero `any`, `views → components/hooks → services`, and passing `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.
</rules>

<requirements>
- FR1–FR4, FR17: Build `/friends` with **My Friends** (client-side filter, profile links, Unfriend/Block with confirmation), **Requests** (Incoming with optional message quote + Accept/Decline/Block; Sent with optional message + Cancel), **Add Friend** (exact `@username` lookup with explicit helper copy, self-lookup link, and Add Friend trigger), and **Blocked** (Unblock action).
- FR5, FR10, FR11, FR13, FR16: Build `FriendInviteModal` (optional message with `0/200` counter) and `ProfileRelationshipActions` on `/u/:username` handling `none`, `pending_outgoing`, `pending_incoming` (showing message), `friends`, and `blocked_by_me` (notice + Unblock), refreshing `FriendshipSummaryContext` after mutations.
- FR19: Ensure full bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) rendering.
</requirements>

## Subtasks

- [ ] 5.1 Create `frontend/src/components/friends/FriendInviteModal.tsx` (accessible dialog with focus trap, Escape dismissal, `0/200` character counter, and localized error alert) and `frontend/src/components/friends/ProfileRelationshipActions.tsx` (contextual controls + `ConfirmDialog` for Unfriend and Block).
- [ ] 5.2 Create `FriendsTabBar.tsx`, `MyFriendsPanel.tsx`, `FriendRequestsPanel.tsx`, `AddFriendPanel.tsx`, and `BlockedUsersPanel.tsx` under `frontend/src/components/friends/` reusing `ProfileAvatar` and `ConfirmDialog`.
- [ ] 5.3 Create `frontend/src/views/FriendsView.tsx`, wire `<Route path="/friends" element={<ProtectedRoute><FriendsView /></ProtectedRoute>} />` and `FriendshipSummaryProvider` in `frontend/src/App.tsx`, and integrate `ProfileRelationshipActions` + `blocked_by_me` notice into `frontend/src/views/UserProfileView.tsx`.
- [ ] 5.4 Add component tests in `frontend/src/views/FriendsView.test.tsx` and update `frontend/src/views/UserProfileView.test.tsx` (`UT-06`), then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)**, **Integration points**, and **Development sequencing → Build order (step 5)**, plus **User experience** in `prd.md`.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07

## Task tests

### Unit tests (if applicable)

- [ ] UT-06 - `FriendsView` tabs, `FriendInviteModal`, and `ProfileRelationshipActions` component tests

### Integration tests (if applicable)

Not applicable (backend HTTP integration covered in Task 3.0; full-stack flows covered in Task 6.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/components/friends/FriendInviteModal.tsx`
- `frontend/src/components/friends/ProfileRelationshipActions.tsx`
- `frontend/src/components/friends/FriendsTabBar.tsx`
- `frontend/src/components/friends/MyFriendsPanel.tsx`
- `frontend/src/components/friends/FriendRequestsPanel.tsx`
- `frontend/src/components/friends/AddFriendPanel.tsx`
- `frontend/src/components/friends/BlockedUsersPanel.tsx`
- `frontend/src/views/FriendsView.tsx`
- `frontend/src/views/FriendsView.test.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/views/UserProfileView.test.tsx`
- `frontend/src/App.tsx`
