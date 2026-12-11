# Task 5.0: Frontend profile view, privacy edit modal, and header navigation

## Overview

Build the Cyber-Neon `/u/:username` profile page, modular profile components (`ProfileAvatar`, `ProfileVisibilityBadge`, `ProfileHeaderCard`, `ProfileStatsCard`, `ProfileSubscriptionsCard`, `ProfilePrivacyFields`, `ProfileEditModal`), protected route registration, and the **My Profile** header navigation entry with component tests.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for component composition, semantic HTML, WCAG 2.1 Level AA accessibility (keyboard focus trapping/restoration, `<label>`/`<fieldset>`/`<legend>`, `aria-invalid`, `aria-describedby`, `role="alert"`), and Cyber-Neon Tailwind styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines per file, ≤ 30 lines per function, no comments, zero `any`, `views → components/hooks → services`, and passing `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.
</rules>

<requirements>
- FR1, FR4, FR5, FR6, FR10: Render avatar (initials + curated color when visible; neutral silhouette when hidden), display name, `@username`, country, member since, bio, live watching statistics tiles, and active streaming subscription cards (reusing `StreamingServiceLogo` with safe external links).
- FR7, FR8, FR12, FR13, FR14, FR15: Protect `/u/:username` via `ProtectedRoute`, add **My Profile** (`Meu Perfil`) link in `AccountMenu`, render owner visibility pills and accessible **Edit Profile & Privacy** modal (with read-only private e-mail notice and character counters), render clean localized all-private and user-not-found states, and support responsive `375px` and `1280px+` layouts in `en` and `pt-BR`.
</requirements>

## Subtasks

- [ ] 5.1 Create `ProfileAvatar.tsx`, `ProfileVisibilityBadge.tsx`, and `ProfileHeaderCard.tsx` under `frontend/src/components/profile/` (including the reserved forward-compatible action slot for Delivery 2).
- [ ] 5.2 Create `ProfileStatsCard.tsx` and `ProfileSubscriptionsCard.tsx` under `frontend/src/components/profile/` reusing `StreamingServiceLogo` and safe `rel="noopener noreferrer"` links.
- [ ] 5.3 Create `ProfilePrivacyFields.tsx` and `ProfileEditModal.tsx` under `frontend/src/components/profile/` with accessible focus trapping, Escape dismissal, focus restoration, per-field/section visibility selectors, character counters, read-only private e-mail notice, and inline/`role="alert"` error handling.
- [ ] 5.4 Create `frontend/src/views/UserProfileView.tsx`, register `<Route path="/u/:username" element={<ProtectedRoute><UserProfileView /></ProtectedRoute>} />` in `frontend/src/App.tsx`, and add the **My Profile** link to `/u/${user.username}` in `frontend/src/components/layout/AccountMenu.tsx`.
- [ ] 5.5 Add component tests in `frontend/src/views/UserProfileView.test.tsx` (and `AccountMenu` test update) covering owner view, edit/privacy persistence, validation alerts, non-owner filtered view, all-private fallback, 404 state, `en`/`pt-BR` copy, and header navigation (`UT-06`, `UT-07`), then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` in `frontend/`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)**, **User experience** in `prd.md`, and **Skill compliance**.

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

- [ ] UT-06 - `useUserProfile` & `UserProfileView` + `ProfileEditModal` component tests
- [ ] UT-07 - `AccountMenu` renders **My Profile** link pointing to `/u/:username`

### Integration tests (if applicable)

Not applicable (backend HTTP integration covered in Task 3.0; full-stack flows covered in Task 6.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/components/profile/ProfileAvatar.tsx`
- `frontend/src/components/profile/ProfileVisibilityBadge.tsx`
- `frontend/src/components/profile/ProfileHeaderCard.tsx`
- `frontend/src/components/profile/ProfileStatsCard.tsx`
- `frontend/src/components/profile/ProfileSubscriptionsCard.tsx`
- `frontend/src/components/profile/ProfilePrivacyFields.tsx`
- `frontend/src/components/profile/ProfileEditModal.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/views/UserProfileView.test.tsx`
- `frontend/src/components/layout/AccountMenu.tsx`
- `frontend/src/App.tsx`
