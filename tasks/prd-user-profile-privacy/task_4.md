# Task 4.0: Frontend profile types, API client, i18n dictionaries, utils, and hook

## Overview

Implement the frontend data layer and state hook for user profiles: TypeScript DTOs, `userProfileApi` HTTP client, complete `en` and `pt-BR` i18n dictionaries, pure utility/validation helpers, and the `useUserProfile` React hook with unit tests.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for hook design (`useUserProfile`), avoiding unnecessary `useEffect`/memoization, keeping API access encapsulated in `services/`, and strict TypeScript typing.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `hooks → services → backend` flow, ≤ 100 lines per file, ≤ 30 lines per function, zero `any`, bilingual `en` & `pt-BR` parity, and ≥ 80% test coverage.
</rules>

<requirements>
- FR1, FR2, FR13: Mirror owner/public profile DTOs, client-side validation helpers (`displayName <= 60`, `bio <= 280`, ISO-2 `country`), and update mutation state.
- FR14: Provide pure helper detecting all-private non-owner profiles (`hasVisibleDetails`) and initials/date formatting helpers.
- FR15: Provide complete `en` and `pt-BR` translation keys for profile view, visibility badges/selectors, stats, subscriptions, private/not-found states, and edit modal errors.
</requirements>

## Subtasks

- [ ] 4.1 Create `frontend/src/types/userProfile.ts` mirroring the backend profile and patch contracts (`OwnerUserProfile`, `PublicUserProfile`, `UserProfile`, `UpdateUserProfileInput`).
- [ ] 4.2 Create `frontend/src/services/userProfileApi.ts` (`getOwnProfile`, `getUserProfile`, `updateOwnProfile`) via `apiRequest` and add unit tests in `frontend/src/services/userProfileApi.test.ts` (`UT-04`).
- [ ] 4.3 Create `frontend/src/i18n/userProfileEn.ts` and `frontend/src/i18n/userProfilePtBR.ts`, and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [ ] 4.4 Create `frontend/src/components/profile/userProfileUtils.ts` (initials derivation, locale date formatting, `hasVisibleDetails`, client-side form validation) with unit tests in `frontend/src/components/profile/userProfileUtils.test.ts` (`UT-05`).
- [ ] 4.5 Create `frontend/src/hooks/useUserProfile.ts` (handling route `:username` changes cleanly, `404` `notFound` flag, error states, and `updateProfile` sync) with unit tests in `frontend/src/hooks/useUserProfile.test.tsx`.

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)**, **Implementation design → Primary interfaces**, and **Data models**.

## Related acceptance criteria

- AC-01
- AC-03
- AC-05
- AC-07

## Task tests

### Unit tests (if applicable)

- [ ] UT-04 - `userProfileApi` sends authenticated requests with locale and normalizes error envelopes
- [ ] UT-05 - `userProfileUtils` derives initials, formats dates, validates form inputs, and detects all-private profiles

### Integration tests (if applicable)

Not applicable (frontend unit/hook tests mock `apiRequest` / `fetch`).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/types/userProfile.ts`
- `frontend/src/services/userProfileApi.ts`
- `frontend/src/services/userProfileApi.test.ts`
- `frontend/src/i18n/userProfileEn.ts`
- `frontend/src/i18n/userProfilePtBR.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/components/profile/userProfileUtils.ts`
- `frontend/src/components/profile/userProfileUtils.test.ts`
- `frontend/src/hooks/useUserProfile.ts`
- `frontend/src/hooks/useUserProfile.test.tsx`
