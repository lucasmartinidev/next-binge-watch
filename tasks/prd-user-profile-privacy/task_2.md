# Task 2.0: Backend profile types, i18n messages, validation, and visibility filtering

## Overview

Define backend TypeScript contracts for owner and public user profiles, add localized `profile.*` error messages (`en` and `pt-BR`), and implement pure validation and server-side visibility-filtering helpers (including the forward-compatible `ViewerRelationshipResolver`).

<skills>
### Skill compliance

No project frontend skills apply to this backend domain task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines per file, ≤ 30 lines per function, ≤ 3 parameters per function, no blank lines inside functions, no comments, named constants for limits/regexes, zero `any`, unidirectional imports (`services → types`), and ≥ 80% unit test coverage.
</rules>

<requirements>
- FR1, FR2: Validate `displayName` (trimmed, max 60), `bio` (trimmed, max 280), curated 8-color `avatarColor`, uppercase ISO 3166-1 alpha-2 `country`, valid granular visibility keys/values, and non-empty update patches.
- FR8, FR9, FR10: Normalize `:username` lookups (case-insensitive, stripping optional single leading `@`) and enforce strict server-side filtering so `PublicUserProfile` omits `email`, `visibility`, `updatedAt`, and hidden fields/sections (`null`).
- FR15: Provide localized `en` and `pt-BR` error messages for all `profile.*` error keys.
</requirements>

## Subtasks

- [ ] 2.1 Create `backend/src/types/userProfile.ts` defining `ProfileVisibility`, `ProfileAvatarColor`, `ProfileVisibilitySettings`, `UserProfileStats`, `ProfileSubscriptionItem`, `StoredUserProfileRecord`, `OwnerUserProfile`, `PublicUserProfile`, `UserProfile`, `UpdateUserProfileInput`, `ViewerRelationship`, and `ViewerRelationshipResolver`.
- [ ] 2.2 Create `backend/src/i18n/userProfileMessages.ts` and register `UserProfileMessageKey` and translations in `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts`.
- [ ] 2.3 Create `backend/src/services/userProfileValidation.ts` implementing input parsing/validation for profile updates and `:username` lookup normalization, with unit tests in `backend/src/services/userProfileValidation.test.ts` (`UT-01`).
- [ ] 2.4 Create `backend/src/services/userProfileVisibility.ts` implementing `DEFAULT_VIEWER_RELATIONSHIP_RESOLVER`, `canViewField`, and `buildPublicProfile` / `buildOwnerProfile`, with unit tests in `backend/src/services/userProfileVisibility.test.ts` (`UT-02`).

## Implementation details

Follow `techspec.md` sections **Implementation design → Primary interfaces**, **Data models**, **Error envelope**, and **Development sequencing → Build order (step 2)**.

## Related acceptance criteria

- AC-03
- AC-04
- AC-05

## Task tests

### Unit tests (if applicable)

- [ ] UT-01 - `userProfileValidation` validates displayName, bio, avatarColor, country, and visibility patch rules
- [ ] UT-02 - `userProfileVisibility` enforces `private`, `friends`, and `public` across `owner`, `friend`, `authenticated`, and `blocked` relationships

### Integration tests (if applicable)

Not applicable (pure domain logic; HTTP and database integration are covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/types/userProfile.ts`
- `backend/src/i18n/userProfileMessages.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/userProfileValidation.ts`
- `backend/src/services/userProfileValidation.test.ts`
- `backend/src/services/userProfileVisibility.ts`
- `backend/src/services/userProfileVisibility.test.ts`
