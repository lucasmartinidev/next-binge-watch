# Task 4.0: Wire surgical delete-on-write invalidation into all 8 backend mutation domains

## Overview

Inject the optional `UserCacheInvalidator` into all 8 backend mutation domains so every successful write immediately deletes only the affected Layer 2 cache rows before returning to the caller.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Keep every modified service `<= 100` lines and every method `<= 30` lines, run invalidations only AFTER the relational mutation succeeds, avoid circular dependencies, and preserve backwards compatibility for existing unit tests with optional invalidator injection.
</rules>

<requirements>
- FR4: `WatchlistService` & `ListMembershipService` (series) -> series + GIN search/person invalidation.
- FR5: `EpisodeTrackingService` -> series invalidation (+ GIN search/person when primary status transitions).
- FR6: `UserListService` (list edit/delete -> all user caches) & `ListMembershipService` (person -> person + GIN search).
- FR7: `WatchStreamingService` -> series-only invalidation.
- FR8: `SubscriptionService` -> all user series caches.
- FR9: `SeriesAvailabilityService` -> all users on that `seriesId`.
- FR10: `StreamingServiceService` -> all `user_series_profile_cache` rows.
- FR11: `UserManagementService` -> role change (user series caches) and user delete (CASCADE + contributed availability `seriesId`s).
</requirements>

## Subtasks

- [ ] 4.1 Wire `UserCacheInvalidator` into `watchlistService.ts`, `episodeTrackingService.ts`, `listMembershipService.ts`, and `userListService.ts` (capturing prior primary status in `EpisodeTrackingService` to pass accurate `affectsBadges`).
- [ ] 4.2 Wire `UserCacheInvalidator` into `watchStreamingService.ts`, `subscriptionService.ts`, `seriesAvailabilityService.ts`, and `streamingServiceService.ts`.
- [ ] 4.3 Wire `UserCacheInvalidator` into `userManagementService.ts` (fetching contributed `series_streaming_availability` series IDs before user deletion so `"Former user"` refreshes across other users' cached series profiles, plus role-change invalidation).
- [ ] 4.4 Wire `UserResponseCacheRepository` and `UserCacheInvalidator` across all services in `backend/src/registerApiRouters.ts`.
- [ ] 4.5 Verify existing service unit tests pass and add targeted invalidator assertions for each domain.

## Implementation details

Follow the "Complete Mutation-to-Invalidation Mapping" table in `tasks/prd-user-response-cache-invalidation/techspec.md`.

## Related acceptance criteria

- AC-04
- AC-05

## Task tests

### Unit tests (if applicable)

- [ ] UT-01 - Verify every mutation service triggers its mapped `UserCacheInvalidator` method with exact arguments after commit

### Integration tests (if applicable)

- N/A (full multi-service PostgreSQL invalidation integration tests executed in Task 6.0).

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/services/watchlistService.ts`
- `backend/src/services/episodeTrackingService.ts`
- `backend/src/services/listMembershipService.ts`
- `backend/src/services/userListService.ts`
- `backend/src/services/watchStreamingService.ts`
- `backend/src/services/subscriptionService.ts`
- `backend/src/services/seriesAvailabilityService.ts`
- `backend/src/services/streamingServiceService.ts`
- `backend/src/services/userManagementService.ts`
- `backend/src/registerApiRouters.ts`
