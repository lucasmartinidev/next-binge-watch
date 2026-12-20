# Task 2.0: Extend backend User Profile domain with audio/subtitle preferences and new privacy controls

## Overview

Wire `audioPreference`, `preferredAudioLanguage`, `visibility.audioPreference`, and `visibility.watchingProgress` across backend User Profile types, SQL queries, row mapper, repository, validation, and server-side visibility projection, with unit and HTTP integration tests.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every modified file `<= 100` lines and every function `<= 30` lines (delegate validation to `audioPreferenceValidation.ts`).
- Enforce server-side redaction so unauthorized viewers never receive hidden fields or raw visibility maps.
- Maintain `>= 80%` coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR1, FR2, FR3: Persist and validate `audioPreference` and `preferredAudioLanguage` on `PATCH /api/profiles/me`.
- FR5: Enforce `visibility.audioPreference` (`private` | `friends` | `public`, default `friends`) on `GET /api/profiles/:username`.
- FR6: Persist and return `visibility.watchingProgress` (default `friends`) on owner profile reads/updates.
</requirements>

## Subtasks

- [ ] 2.1 Update `backend/src/types/userProfile.ts` adding `audioPreference` and `preferredAudioLanguage` to profile records/responses/updates and adding `'audioPreference' | 'watchingProgress'` to `ProfileVisibilityKey`.
- [ ] 2.2 Update `backend/src/data/userProfileQueries.ts`, `userProfileRowMapper.ts`, and `userProfileRepository.ts` to read, map, and update the 4 new columns.
- [ ] 2.3 Update `backend/src/services/userProfileValidation.ts` to validate `audioPreference`, `preferredAudioLanguage`, and the 2 new visibility keys.
- [ ] 2.4 Update `backend/src/services/userProfileVisibility.ts` (`buildOwnerProfile`, `buildBlockedPublicProfile`, `buildPublicProfile`) to gate `audioPreference` and `preferredAudioLanguage` via `canViewField(visibility.audioPreference, resolved.kind)`.
- [ ] 2.5 Update/add unit tests (`UT-02`) and HTTP integration tests (`IT-01`) covering defaults, updates, validation errors, and owner/friend/non-friend/private redaction.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> Data models -> `OwnerUserProfile` / `PublicUserProfile`**
- **Implementation design -> API endpoints -> `PATCH /api/profiles/me`**

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04

## Task tests

### Unit tests

- [ ] UT-02 - `userProfileVisibility` enforces `visibility.audioPreference` across relationships

### Integration tests

- [ ] IT-01 - `GET/PATCH /api/profiles/me` and `GET /api/profiles/:username` privacy enforcement

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/src/types/userProfile.ts`
- `backend/src/data/userProfileQueries.ts`
- `backend/src/data/userProfileRowMapper.ts`
- `backend/src/data/userProfileRepository.ts`
- `backend/src/services/userProfileValidation.ts`
- `backend/src/services/userProfileValidation.test.ts`
- `backend/src/services/userProfileVisibility.ts`
- `backend/src/services/userProfileVisibility.test.ts`
- `backend/src/routes/userProfileRoutes.test.ts`
