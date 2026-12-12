# Task 4.0: Frontend friendship types, API client, i18n, summary context, hooks, and header badge

## Overview

Implement the frontend data layer, bilingual dictionaries, navigation/action-triggered pending-request badge context (`FriendshipSummaryContext`, with zero periodic polling), state hooks (`useFriendsHub`, `useUsernameLookup`), and the discreet **Friends** navigation link with pending count badge in `Header.tsx`.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for context/hook design, keeping components ≤ 30 lines, avoiding unnecessary `useEffect`/memoization, encapsulating HTTP calls in `services/`, accessible `aria-label` badge markup, and Tailwind Cyber-Neon styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `hooks → services → backend` flow, ≤ 100 lines per file, ≤ 30 lines per function/component, zero blank lines inside functions, zero `any`, full `en` & `pt-BR` parity, and ≥ 80% test coverage.
</rules>

<requirements>
- FR1, FR2, FR5–FR14: Mirror backend friendship, lookup, request, block, summary, and `PublicUserProfile.relationship` DTOs and HTTP client methods.
- FR18: Render a discreet numeric badge on the **Friends** (`Amigos`) navigation item whenever `pendingIncomingCount > 0`, synchronized on login, route navigation, and mutation completions via `refreshSummary()` without background polling intervals.
- FR19: Provide complete `en` and `pt-BR` dictionaries for `/friends`, lookup feedback, invite modal, confirmations, relationship statuses, and badge accessibility labels.
</requirements>

## Subtasks

- [x] 4.1 Create `frontend/src/types/friendship.ts` and update `frontend/src/types/userProfile.ts` to include `relationship: ProfileRelationshipSummary` on `PublicUserProfile`.
- [x] 4.2 Create `frontend/src/services/friendshipApi.ts` covering all friendship, request, lookup, summary, and block endpoints via `apiRequest`, with unit tests in `frontend/src/services/friendshipApi.test.ts` (`UT-04`).
- [x] 4.3 Create `frontend/src/i18n/friendshipEn.ts` and `frontend/src/i18n/friendshipPtBR.ts`, and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [x] 4.4 Create `frontend/src/hooks/friendshipSummaryContextValue.ts`, `frontend/src/hooks/FriendshipSummaryContext.tsx` (fetching `getFriendshipSummary` on auth/route change and exposing `refreshSummary`, with zero `setInterval`), `frontend/src/hooks/useFriendshipSummary.ts`, `frontend/src/hooks/useFriendsHub.ts`, and `frontend/src/hooks/useUsernameLookup.ts`.
- [x] 4.5 Update `frontend/src/components/layout/Header.tsx` to render the authenticated **Friends** link with discreet pending-request badge and descriptive `aria-label`, and add unit tests in `frontend/src/components/layout/layoutAndCommon.test.tsx` (`UT-05`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)**, **Implementation design → Data models**, and **Development sequencing → Build order (step 4)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-05
- AC-06
- AC-07

## Task tests

### Unit tests (if applicable)

- [x] UT-04 - `friendshipApi` sends authenticated requests with locale and normalizes error envelopes
- [x] UT-05 - `FriendshipSummaryContext` & `Header` render discreet pending badge on login/navigation and update on refresh without background polling

### Integration tests (if applicable)

Not applicable (frontend unit/hook tests mock API responses).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/types/friendship.ts`
- `frontend/src/types/userProfile.ts`
- `frontend/src/services/friendshipApi.ts`
- `frontend/src/services/friendshipApi.test.ts`
- `frontend/src/i18n/friendshipEn.ts`
- `frontend/src/i18n/friendshipPtBR.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/hooks/friendshipSummaryContextValue.ts`
- `frontend/src/hooks/FriendshipSummaryContext.tsx`
- `frontend/src/hooks/useFriendshipSummary.ts`
- `frontend/src/hooks/useFriendsHub.ts`
- `frontend/src/hooks/useUsernameLookup.ts`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/layoutAndCommon.test.tsx`
