# Task 2.0: Implement batched `SeriesShareContextRepository` and privacy-enforcing `SeriesShareContextService`

## Overview

Implement batched PostgreSQL queries and repository methods for sent/received recommendation history, friend privacy profiles, watchlist/watched-episode states, viewer-visible custom series lists (SQL-filtered), and active subscriptions, then wire them into `SeriesShareContextService` with strict server-side privacy redaction.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines and every function `<= 30` lines; avoid circular dependencies (`services -> data -> types`).
- Enforce all privacy rules (`watchingProgress`, `subscriptions`, `audioPreference`, `displayName`, `avatar`, and individual custom list visibility) strictly server-side using batched queries (zero N+1).
- Maintain `>= 80%` coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR1, FR2: Deduplicate latest sent recommendation per active friend (including dismissed inbox rows), ordered by `sharedAt DESC`, excluding unfriended/blocked or inactive users.
- FR3, FR5: Compute anti-spoiler progress respecting `visibility.watchingProgress` and return active received recommendations for the series.
- FR6, FR7, FR8: Enrich every active friend candidate with privacy-filtered status, viewer-visible custom list names (never private lists), `alreadyRecommendedByMe`, active/matching subscriptions, and audio compatibility.
</requirements>

## Subtasks

- [ ] 2.1 Create `backend/src/data/seriesShareContextQueries.ts` with batched SQL queries for `listLatestSentBySeries` (`DISTINCT ON`), `listReceivedBySeries`, `listFriendContextProfiles`, `listFriendsWatchStateForSeries`, `listFriendsVisibleCustomListsForSeries` (joining `user_lists` + `list_shares`), and `listFriendsActiveSubscriptions`.
- [ ] 2.2 Create `backend/src/data/seriesShareContextRepository.ts` implementing `SeriesShareContextStore`.
- [ ] 2.3 Create `backend/src/services/seriesShareContextService.ts` orchestrating `getSeriesTracking` and `getSeriesCandidates` with L1-cached `tvmaze.getShowWithEmbeds`, `SeriesAvailabilityService.listForSeries`, evaluators, and privacy redaction.
- [ ] 2.4 Add service unit/integration tests verifying dismissal continuity, unfriend exclusion, private progress/subscription/audio redaction, and private custom list hiding.

## Implementation details

See `techspec.md` sections:
- **System architecture -> Component overview**
- **Implementation design -> Primary interfaces**
- **Integration points**
- **Technical considerations -> Key decisions** (dedicated live queries, SQL-level custom list filtering, subscribed-platform-first audio evaluation).

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-09

## Task tests

### Unit tests

Not applicable (pure evaluators tested in Task 1.0; service/repository integration tested below and in Task 3.0).

### Integration tests

- [ ] IT-01 - `GET /api/series-shares/series/:seriesId` live tracking, dismissal continuity & unfriend (repository/service coverage)
- [ ] IT-02 - `GET /api/series-shares/series/:seriesId` & `/candidates` privacy boundary enforcement
- [ ] IT-03 - `GET /api/series-shares/series/:seriesId/candidates` streaming & audio compatibility matrix

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/src/data/seriesShareContextQueries.ts` (new)
- `backend/src/data/seriesShareContextRepository.ts` (new)
- `backend/src/services/seriesShareContextService.ts` (new)
- `backend/src/services/seriesShareContextService.test.ts` (new)
