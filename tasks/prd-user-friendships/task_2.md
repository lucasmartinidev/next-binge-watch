# Task 2.0: Backend friendship types, i18n messages, validation, and profile visibility evolution

## Overview

Define backend TypeScript contracts for friendships, requests, lookup previews, blocks, and `RelationshipCleanupHook`; add localized `friendships.*` error messages (`en` and `pt-BR`); implement pure friendship input validation; and evolve Delivery 1's `UserProfile` visibility model to embed `relationship` in `PublicUserProfile` and distinguish `blocked_by_me` from `blocked_by_target`.

<skills>
### Skill compliance

No project frontend skills apply to this backend domain task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`). Relevant constraints: ≤ 100 lines per file, ≤ 30 lines per function, ≤ 3 parameters per function, zero blank lines inside functions, no comments, named constants for limits/regexes, zero `any`, unidirectional imports (`services → types`), and ≥ 80% unit test coverage.
</rules>

<requirements>
- FR1, FR5, FR6: Validate exact username lookup normalization (trim, strip optional single leading `@`, reject empty), UUID identifiers (`targetUserId`, `requestId`), and optional invite messages (trimmed, max 200 chars; blank clears to `null`).
- FR13, FR15: Embed `ProfileRelationshipSummary` on `PublicUserProfile`, treat `blocked_by_target` as indistinguishable `404 profile.notFound`, and treat `blocked_by_me` as a minimal null-fields `PublicUserProfile` without querying `stats` or `subscriptions`.
- FR19: Localize all `friendships.*` backend error keys in `en` and `pt-BR`.
</requirements>

## Subtasks

- [ ] 2.1 Create `backend/src/types/friendship.ts` defining `ProfileRelationshipStatus`, `ProfileRelationshipSummary`, `FriendUserPreview`, `FriendItem`, `FriendRequestItem`, `FriendRequestList`, `BlockedUserItem`, `UsernameLookupResult`, `FriendshipSummary`, `SendFriendRequestInput`, and `RelationshipCleanupHook`.
- [ ] 2.2 Update `backend/src/types/userProfile.ts` to define `ViewerRelationshipKind` (`owner` | `friend` | `authenticated` | `blocked_by_me` | `blocked_by_target`), `ResolvedViewerRelationship`, updated `ViewerRelationshipResolver`, and `relationship: ProfileRelationshipSummary` on `PublicUserProfile`.
- [ ] 2.3 Create `backend/src/i18n/friendshipMessages.ts` and register `FriendshipMessageKey` and `en`/`pt-BR` dictionaries in `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, and `backend/src/i18n/ptBrMessages.ts`.
- [ ] 2.4 Create `backend/src/services/friendshipValidation.ts` with unit tests in `backend/src/services/friendshipValidation.test.ts` (`UT-01`).
- [ ] 2.5 Update `backend/src/services/userProfileVisibility.ts`, `backend/src/services/userProfileService.ts`, and their unit tests (`userProfileVisibility.test.ts`, `userProfileService.test.ts`) to support `friends`, `blocked_by_me` (skipping stats/subscriptions queries), and `blocked_by_target` (`404`) (`UT-03`).

## Implementation details

Follow `techspec.md` sections **Implementation design → Primary interfaces**, **Data models**, **Error envelope (`friendships.*`)**, and **Development sequencing → Build order (step 2)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05

## Task tests

### Unit tests (if applicable)

- [ ] UT-01 - `friendshipValidation` validates exact username lookup, UUIDs, and optional 200-char message
- [ ] UT-03 - `userProfileVisibility` & `UserProfileService` with `FriendshipRelationshipResolver` enforce `friends`, `blocked_by_me`, and `blocked_by_target`

### Integration tests (if applicable)

Not applicable (pure domain logic; HTTP and database integration are covered in Task 3.0).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `backend/src/types/friendship.ts`
- `backend/src/types/userProfile.ts`
- `backend/src/i18n/friendshipMessages.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/friendshipValidation.ts`
- `backend/src/services/friendshipValidation.test.ts`
- `backend/src/services/userProfileVisibility.ts`
- `backend/src/services/userProfileVisibility.test.ts`
- `backend/src/services/userProfileService.ts`
- `backend/src/services/userProfileService.test.ts`
