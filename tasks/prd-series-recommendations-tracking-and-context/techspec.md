# Technical Specification

## Summary

This specification defines the implementation of **Delivery 3 (`prd-series-recommendations-tracking-and-context`)**, building on Delivery 2 (`prd-audio-subtitle-preferences-and-availability`). It introduces two dedicated live backend endpoints—isolated from the Layer 2 `user_series_profile_cache` to avoid cross-user invalidation fan-out—serving (1) a Series Profile **Friend Recommendations & Anti-Spoiler Progress Section** showing live progress (`status`, `progressPercent`, `watchedEpisodes/totalEpisodes`, `furthestWatchedEpisode`) for friends the viewer has recommended the series to (retaining history even after inbox dismissal) plus a compact received-recommendations banner; and (2) a **Smart Recommendation Candidates Modal** enriching each friend with status/visible custom lists, already-recommended flag, streaming subscription matches, audio/subtitle compatibility/warning signals, and non-blocking quick filters.

All friend progress, custom list visibility, active subscriptions, and audio preferences are aggregated via batched PostgreSQL queries (zero N+1 queries per friend) and strictly privacy-filtered on the backend before constructing API responses.

## System architecture

### Component overview

- **Database migration (`backend/migrations/1765800000000_series-shares-tracking-indexes.ts`) [new]:** Adds composite indexes on `series_shares` for fast sender-series history (`sender_user_id, series_id, shared_at DESC`) and recipient-series lookups (`recipient_user_id, series_id, shared_at DESC WHERE dismissed_at IS NULL`).
- **Backend types (`backend/src/types/seriesShareContext.ts`) [new]:** Defines `SeriesRecommendationTrackingResponse`, `SentSeriesRecommendationItem`, `ReceivedSeriesRecommendationSummary`, `SeriesRecommendationCandidatesResponse`, `SeriesRecommendationCandidate`, `AudioCompatibilityEvaluation`, and `FurthestEpisodeMilestone`.
- **Batched context repository (`backend/src/data/seriesShareContextQueries.ts`, `seriesShareContextRepository.ts`) [new]:** Executes batched queries for latest sent shares per active friend (`DISTINCT ON`), active received shares, friends' privacy/audio profiles, friends' watchlist/watched-episodes for a series, friends' viewer-visible custom series lists (`public`, `friends`, or `selected` with `list_shares`), and friends' active subscriptions.
- **Pure domain evaluators (`backend/src/services/seriesProgressEvaluator.ts`, `recommendationCompatibility.ts`) [new]:**
  - `seriesProgressEvaluator.ts`: Computes `watchStatus`, `watchedEpisodes`, `totalEpisodes`, `progressPercent`, and `furthestWatchedEpisode` (`{ season, number } | null`) from TVmaze episode list and watched episode IDs.
  - `recommendationCompatibility.ts`: Evaluates streaming subscription overlap against current series availability (`availabilityStatus === 'current'`) and computes deterministic audio/subtitle compatibility (`compatible`, `incompatible`, `unknown`, `neutral`) with severity (`none`, `info`, `warning`) and platform names.
- **Context orchestration service (`backend/src/services/seriesShareContextService.ts`) [new]:** Orchestrates batched repository calls, L1-cached `tvmaze.getShowWithEmbeds(seriesId)`, `SeriesAvailabilityService.listForSeries`, and server-side privacy redaction (`watchingProgress`, `subscriptions`, `audioPreference`, `displayName`, `avatar`).
- **HTTP routes & wiring (`backend/src/routes/seriesShareRoutes.ts`, `mountSocialRouters.ts`, `registerApiRouters.ts`) [modified]:** Exposes `GET /api/series-shares/series/:seriesId` and `GET /api/series-shares/series/:seriesId/candidates` behind `requireAuth`.
- **Frontend types & API client (`frontend/src/types/seriesShareContext.ts`, `services/seriesShareContextApi.ts`) [new]:** Typed clients for the two live endpoints.
- **Frontend hooks (`frontend/src/hooks/useSeriesRecommendations.ts`, `useSeriesRecommendationCandidates.ts`) [new]:** Fetch only when `isAuthenticated` is true (zero background `401` noise for visitors).
- **Series Profile Recommendations section (`frontend/src/components/series/SeriesRecommendationsSection.tsx`, `SentRecommendationRow.tsx`) [new] & `views/SeriesProfileView.tsx` [modified]:** Renders received notice, sent recommendations list with accessible progress bars and anti-spoiler milestones, quick resend/update-note action, and "Recommend to friends" CTA.
- **Smart Share Modal (`frontend/src/components/series/ShareSeriesModal.tsx`, `ShareSeriesModalContent.tsx` [modified], `ShareCandidatePicker.tsx`, `ShareCandidateRow.tsx`, `shareCandidateFilters.ts` [new]):** Displays context pills (status/visible lists, already recommended, streaming match, audio compatibility/warning), two non-blocking quick-filter toggles (*Hide already watched/saved*, *Matching streaming*), and supports pre-selected friend + note for quick resend/update.
- **Frontend localization (`frontend/src/i18n/en.ts`, `frontend/src/i18n/pt-BR.ts`) [modified]:** Adds bilingual strings for milestones (`S{s}E{e}` / `T{s}E{e}`), compatibility badges/warnings, privacy indicators, filters, and section copy.

High-level data flow:

```text
SeriesProfileView (authenticated only)
  |-- GET /api/series/:id                      -> L2 user_series_profile_cache (fast, user-isolated)
  |-- GET /api/series-shares/series/:seriesId  -> SeriesShareContextService (live friend progress, batched)
  +-- ShareSeriesModal (on open)
        +-- GET /api/series-shares/series/:seriesId/candidates -> live status/lists/streamings/audio match
        +-- POST /api/series-shares -> refreshes SeriesRecommendationsSection
```

## Implementation design

### Primary interfaces

```ts
// backend/src/services/seriesProgressEvaluator.ts
evaluateFriendSeriesProgress(episodes: TvmazeEpisode[], watchedIds: Set<number>, status: WatchStatus | null) -> FriendSeriesProgress

// backend/src/services/recommendationCompatibility.ts
matchStreamingSubscriptions(subs: CandidateStreamingSummary[], currentAvailability: SeriesStreamingAvailability[]) -> CandidateStreamingSummary[]
evaluateAudioCompatibility(input: AudioCompatibilityInput) -> AudioCompatibilityEvaluation

// backend/src/services/seriesShareContextService.ts
SeriesShareContextService
  getSeriesTracking(viewerUserId: string, seriesId: number) -> Promise<SeriesRecommendationTrackingResponse>
  getSeriesCandidates(viewerUserId: string, seriesId: number) -> Promise<SeriesRecommendationCandidatesResponse>
```

### Data models

JSON contracts normalize hidden or absent values to `null` and explicit boolean redaction flags (`progressHidden`, `subscriptionsHidden`, `audioPreferenceHidden`) so the frontend distinguishes "not configured" from "private".

#### `SentSeriesRecommendationItem` - friend row in Series Recommendations section

| Field                   | Type                                     | Required | Description                                                               |
| ----------------------- | ---------------------------------------- | -------- | ------------------------------------------------------------------------- |
| `shareId`               | `string`                                 | yes      | Latest recommendation UUID for this friend                                |
| `recipient`             | `FriendIdentitySummary`                  | yes      | `{ userId, username, displayName, avatarColor }` (privacy-filtered)       |
| `note`                  | `string \| null`                         | yes      | Note from latest recommendation                                           |
| `sharedAt`              | `string`                                 | yes      | ISO timestamp of latest recommendation                                    |
| `progressHidden`        | `boolean`                                | yes      | `true` when recipient's `visibility.watchingProgress === 'private'`       |
| `watchStatus`           | `WatchStatus \| 'not_in_watchlist' \| null` | yes   | `null` when `progressHidden` is `true`                                    |
| `watchedEpisodes`       | `number \| null`                         | yes      | `null` when `progressHidden` is `true`                                    |
| `totalEpisodes`         | `number \| null`                         | yes      | `null` when `progressHidden` is `true`                                    |
| `progressPercent`       | `number \| null`                         | yes      | Integer `0..100`; `null` when `progressHidden` is `true`                  |
| `furthestWatchedEpisode` | `{ season: number; number: number } \| null` | yes  | Highest watched `(season, number)` when partial (`>0` and `<100%`), else `null` |

```text
{
  "shareId": "share-uuid-1",
  "recipient": { "userId": "u-bob", "username": "bob", "displayName": "Bob Silva", "avatarColor": "emerald" },
  "note": "Wait until season 2!",
  "sharedAt": "2026-12-18T14:20:00.000Z",
  "progressHidden": false,
  "watchStatus": "watching",
  "watchedEpisodes": 12,
  "totalEpisodes": 28,
  "progressPercent": 43,
  "furthestWatchedEpisode": { "season": 2, "number": 4 }
}
```

> **Private progress redaction:** When `recipient.visibility.watchingProgress === 'private'`, `progressHidden` is `true` and `watchStatus`, `watchedEpisodes`, `totalEpisodes`, `progressPercent`, and `furthestWatchedEpisode` are all `null`.

#### `SeriesRecommendationTrackingResponse` - aggregate tracking payload

| Field      | Type                                    | Required | Description                                                          |
| ---------- | --------------------------------------- | -------- | -------------------------------------------------------------------- |
| `seriesId` | `number`                                | yes      | TVmaze series identifier                                             |
| `sent`     | `SentSeriesRecommendationItem[]`        | yes      | Deduplicated latest recommendation per active friend (`sharedAt DESC`) |
| `received` | `ReceivedSeriesRecommendationSummary[]` | yes      | Active friends who recommended this series to the viewer             |

#### `AudioCompatibilityEvaluation` - compatibility analysis result

| Field                      | Type                                                                                                                          | Required | Description                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------- |
| `status`                   | `'compatible' \| 'incompatible' \| 'unknown' \| 'neutral'`                                                                    | yes      | Overall compatibility evaluation                               |
| `severity`                 | `'none' \| 'info' \| 'warning'`                                                                                               | yes      | `'warning'` for strict mismatch (`*_only`), `'info'` for soft (`prefer_*`) |
| `reason`                   | `'dubbed_available' \| 'subtitled_available' \| 'subtitled_only_platform' \| 'missing_dubbed_language' \| 'missing_subtitle_language' \| 'no_metadata' \| 'no_preference'` | yes | Machine-readable reason for localized copy |
| `matchingPlatformNames`    | `string[]`                                                                                                                    | yes      | Current platforms satisfying the preference                    |
| `conflictingPlatformNames` | `string[]`                                                                                                                    | yes      | Relevant platforms conflicting with the preference (e.g., `["Rakuten Viki"]`) |

```text
{
  "status": "incompatible",
  "severity": "warning",
  "reason": "subtitled_only_platform",
  "matchingPlatformNames": [],
  "conflictingPlatformNames": ["Rakuten Viki"]
}
```

#### `SeriesRecommendationCandidate` - enriched friend in Share modal

| Field                    | Type                               | Required | Description                                                                   |
| ------------------------ | ---------------------------------- | -------- | ----------------------------------------------------------------------------- |
| `userId`                 | `string`                           | yes      | Friend user UUID                                                              |
| `username`               | `string`                           | yes      | Friend `@username`                                                            |
| `displayName`            | `string \| null`                   | yes      | Privacy-filtered display name                                                 |
| `avatarColor`            | `ProfileAvatarColor \| null`       | yes      | Privacy-filtered avatar color                                                 |
| `alreadyRecommendedByMe` | `boolean`                          | yes      | `true` if sender has any prior recommendation for this series to this friend  |
| `lastRecommendedAt`      | `string \| null`                   | yes      | ISO timestamp of latest sent recommendation or `null`                         |
| `progressHidden`         | `boolean`                          | yes      | `true` when `visibility.watchingProgress === 'private'`                       |
| `watchStatus`            | `WatchStatus \| null`              | yes      | Friend's watchlist status or `null` (when absent or hidden)                   |
| `watchedEpisodes`        | `number \| null`                   | yes      | Watched episode count or `null` when hidden                                   |
| `totalEpisodes`          | `number \| null`                   | yes      | Total series episodes or `null` when hidden                                   |
| `progressPercent`        | `number \| null`                   | yes      | Integer `0..100` or `null` when hidden                                        |
| `visibleCustomListNames` | `string[]`                         | yes      | Friend's custom series lists containing this series that the viewer may see   |
| `subscriptionsHidden`    | `boolean`                          | yes      | `true` when `visibility.subscriptions === 'private'`                          |
| `activeSubscriptions`    | `CandidateStreamingSummary[]`      | yes      | Friend's active subscriptions (`[]` when hidden or none)                      |
| `matchingStreamings`     | `CandidateStreamingSummary[]`      | yes      | Subset of `activeSubscriptions` matching series's current availability        |
| `audioPreferenceHidden`  | `boolean`                          | yes      | `true` when `visibility.audioPreference === 'private'`                        |
| `audioPreference`        | `AudioPreference \| null`          | yes      | Friend's audio preference or `null` when unset/hidden                         |
| `preferredAudioLanguage` | `AudioLanguageCode \| null`        | yes      | Friend's preferred language or `null` when unset/hidden                       |
| `audioCompatibility`     | `AudioCompatibilityEvaluation \| null` | yes  | Compatibility result when `audioPreference` is visible & set, else `null`     |

#### Database schema delta - `series_shares` indexes

```text
CREATE INDEX idx_series_shares_sender_series
  ON series_shares (sender_user_id, series_id, shared_at DESC);
CREATE INDEX idx_series_shares_recipient_series
  ON series_shares (recipient_user_id, series_id, shared_at DESC)
  WHERE dismissed_at IS NULL;
```

### API endpoints

#### Overview

| Method | Route                                             | Description                                                                   |
| ------ | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `GET`  | `/api/series-shares/series/:seriesId`             | Live sent-recommendations anti-spoiler tracking & received summary for series |
| `GET`  | `/api/series-shares/series/:seriesId/candidates`  | Live enriched friend candidates for recommending this series                  |

---

#### `GET /api/series-shares/series/:seriesId`

Requires authentication (`requireAuth`). Validates positive integer `seriesId`. Returns deduplicated sent recommendations (including dismissed inbox rows) with live privacy-respecting progress and active received recommendations for that series.

**Responses**

| Status | Body                                   | When                                   |
| ------ | -------------------------------------- | -------------------------------------- |
| `200`  | `SeriesRecommendationTrackingResponse` | Authenticated user; valid `seriesId`   |
| `400`  | `ErrorResponse`                        | Invalid `:seriesId` parameter          |
| `401`  | `ErrorResponse`                        | Unauthenticated caller                 |
| `404`  | `ErrorResponse`                        | Series does not exist in TVmaze        |

**Example - empty state**

```http
GET /api/series-shares/series/169
```

```text
{
  "seriesId": 169,
  "sent": [],
  "received": []
}
```

---

#### `GET /api/series-shares/series/:seriesId/candidates`

Requires authentication (`requireAuth`). Validates positive integer `seriesId`. Returns every active friend enriched with privacy-filtered status, visible custom lists, `alreadyRecommendedByMe`, streaming matches, and audio/subtitle compatibility.

**Responses**

| Status | Body                                     | When                                 |
| ------ | ---------------------------------------- | ------------------------------------ |
| `200`  | `SeriesRecommendationCandidatesResponse` | Authenticated user; valid `seriesId` |
| `400`  | `ErrorResponse`                          | Invalid `:seriesId` parameter        |
| `401`  | `ErrorResponse`                          | Unauthenticated caller               |
| `404`  | `ErrorResponse`                          | Series does not exist in TVmaze      |

> Note: Frontend `SeriesProfileView` only invokes `GET /api/series-shares/series/:seriesId` when `isAuthenticated === true`, avoiding background `401` errors for anonymous visitors.

---

## Integration points

- **TVmaze Layer 1 PostgreSQL Cache (`tvmaze.getShowWithEmbeds`):** Reused to read the series's episode catalog (`_embedded.episodes`) for episode totals and furthest watched `(season, number)` calculation without extra upstream calls.
- **`SeriesAvailabilityService.listForSeries`:** Reused to retrieve evaluated `availabilityStatus` (`current` | `upcoming` | `past`) and Delivery 2 language metadata (`dubbedLanguages`, `subtitleLanguages`, `subtitledOnly`).
- **Existing `SeriesShareService.shareSeries`:** Reused unchanged for sending and resending/updating recommendation notes; `UPSERT_SERIES_SHARES` already handles active deduplication, and `DISTINCT ON (recipient_user_id)` handles deduplication across dismissed + re-sent shares.

## Testing approach

Target coverage: `>= 80%` across backend and frontend (`AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                             | Acceptance criteria | Expected result                                                                                      |
| ----- | ------------------------------------------------------------------------------------------ | ------------------- | ---------------------------------------------------------------------------------------------------- |
| UT-01 | `evaluateFriendSeriesProgress` computes status, %, episode counts, and furthest milestone  | AC-01               | Partial watch returns `{ season, number }`; 0% and 100%/watched return `null` milestone; 0 eps -> 0% |
| UT-02 | `evaluateAudioCompatibility` covers dubbed_only, prefer_dubbed, subtitled_only & no-metadata | AC-06, AC-07      | Flags Rakuten Viki `subtitledOnly` warning for `dubbed_only`; returns `unknown` (no warning) when metadata absent |
| UT-03 | `matchStreamingSubscriptions` intersects active subscriptions with current availability    | AC-06, AC-08        | Ignores `upcoming`/`past` availability entries; returns matching active services                     |
| UT-04 | `filterShareCandidates` applies circle, search, hide-watched/saved, and matching-streaming | AC-08               | Combines all filters cleanly; keeps `progressHidden` friends visible when hiding saved/watched       |
| UT-05 | `SeriesRecommendationsSection` & `SentRecommendationRow` render progress, private, received | AC-01, AC-03, AC-04, AC-09 | Renders progressbar + `S2E04`/`T2E04`, `Private progress`, received notice, and resend trigger |
| UT-06 | `ShareSeriesModal` & `ShareCandidatePicker` render badges, warnings, filters & non-blocking | AC-05, AC-06, AC-07, AC-08, AC-09 | All checkboxes enabled; displays status/lists/streaming/audio alerts; filters work accumulatively |
| UT-07 | Migration `1765800000000_series-shares-tracking-indexes` `up` and `down`                   | AC-01, AC-02        | Creates both indexes on `up` and drops them on `down`                                                |

### Integration tests

| ID    | Test case name                                                                              | Acceptance criteria | Expected result                                                                                     |
| ----- | ------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| IT-01 | `GET /api/series-shares/series/:seriesId` live tracking, dismissal continuity & unfriend    | AC-01, AC-02, AC-03, AC-04 | Retains dismissed shares deduplicated to latest; removes unfriended/blocked users; includes received |
| IT-02 | `GET /api/series-shares/series/:seriesId` & `/candidates` privacy boundary enforcement      | AC-05, AC-09        | Private `watchingProgress`/`subscriptions`/`audioPreference` and private custom lists never leak    |
| IT-03 | `GET /api/series-shares/series/:seriesId/candidates` streaming & audio compatibility matrix | AC-06, AC-07        | Accurate Rakuten Viki `subtitled_only_platform` warning, Netflix match, and neutral no-metadata     |
| IT-04 | Unauthenticated calls to tracking/candidates endpoints return `401`                         | AC-10               | Rejects anonymous callers with `401 Unauthorized`                                                   |

### E2E tests

| ID     | Test case name                                                                          | Acceptance criteria | Expected result                                                                                     |
| ------ | --------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| E2E-01 | Anti-spoiler recommendation tracking on Series Profile + smart context Share Modal flow | AC-01..AC-10        | Full multi-user flow: context badges, Rakuten Viki warning, quick filters, non-blocking send, live progress `T#E#`/`S#E#`, dismissal continuity, resend note, privacy redaction, and anonymous zero-401 check |

## Development sequencing

### Build order

1. **Migration & backend types/evaluators:** Add `1765800000000_series-shares-tracking-indexes.ts`, `types/seriesShareContext.ts`, `seriesProgressEvaluator.ts`, and `recommendationCompatibility.ts` with unit tests (`UT-01`, `UT-02`, `UT-03`, `UT-07`).
2. **Backend batched repository, service & routes:** Implement `seriesShareContextQueries.ts`, `seriesShareContextRepository.ts`, `seriesShareContextService.ts`, wire endpoints in `seriesShareRoutes.ts` and `mountSocialRouters.ts`, and add integration tests (`IT-01`..`IT-04`).
3. **Frontend Series Recommendations section:** Add `types/seriesShareContext.ts`, `seriesShareContextApi.ts`, `useSeriesRecommendations.ts`, `SeriesRecommendationsSection.tsx`, `SentRecommendationRow.tsx`, localization (`en`/`pt-BR`), wire into `SeriesProfileView.tsx` (authenticated-only), and add unit tests (`UT-05`).
4. **Frontend Smart Share Modal:** Add `useSeriesRecommendationCandidates.ts`, `shareCandidateFilters.ts`, `ShareCandidateRow.tsx`, `ShareCandidatePicker.tsx`, update `ShareSeriesModal.tsx` and `ShareSeriesModalContent.tsx` (including resend prefill + post-submit refresh), and add unit tests (`UT-04`, `UT-06`).
5. **Playwright E2E test:** Add `e2e/series-recommendations-tracking.spec.ts` validating the full multi-user flow (`E2E-01`).

### Technical dependencies

- Requires **Delivery 2 (`prd-audio-subtitle-preferences-and-availability`)** merged/implemented first (`user_profiles` audio preference & `watchingProgress` visibility columns, and `series_streaming_availability` language columns).
- PostgreSQL 18.7 running via `backend/compose.yaml`.

## Monitoring and observability

- Log structured info events in `SeriesShareContextService` on unexpected errors or debug diagnostics without exposing friends' private profile fields.
- Keep existing `Series shared with friends` log on `POST /api/series-shares`.

## Technical considerations

### Key decisions

- **Dedicated live endpoints vs embedding friend progress in `GET /api/series/:id`:** Embedding other users' live progress into `user_series_profile_cache` would either show stale progress or require N-to-N cross-user cache invalidation on every episode toggle. Dedicated endpoints keep Layer 2 cache blazing fast and isolated while keeping anti-spoiler progress 100% live.
- **SQL-level filtering for visible custom lists:** Filtering `user_lists` visibility (`public`, `friends`, or `selected` joined with `list_shares`) directly in SQL guarantees private custom list names never even leave PostgreSQL.
- **Preference evaluation prioritizes subscribed platforms first:** If a friend subscribes to both Netflix (dubbed `pt-BR`) and Rakuten Viki (subtitled only) and the show is on both, checking subscribed platforms marks the recommendation compatible; if the friend only subscribes to Rakuten Viki and the show is subtitled-only there, it raises the warning specifically naming Rakuten Viki.

### Known risks

- **Anonymous `/series/:id` requests triggering `401`:** Mitigation: guard `useSeriesRecommendations` with `enabled: isAuthenticated` so anonymous visitors never call `/api/series-shares/series/:id`.
- **Series with `0` episodes in TVmaze:** Mitigation: `evaluateFriendSeriesProgress` explicitly returns `progressPercent: 0` and `furthestWatchedEpisode: null` without dividing by zero.
- **File size limits (`<= 100` lines):** Split queries, repository, evaluators, service, picker, candidate row, and filters into cohesive small modules.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were read and applied:
- Every `.ts`/`.tsx` file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Reversible TypeScript migration in `backend/migrations/`.
- `>= 80%` test coverage across backend and frontend, plus Playwright E2E in `e2e/`.

### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Applies to all new and updated frontend components and hooks (`SeriesRecommendationsSection`, `SentRecommendationRow`, `ShareCandidatePicker`, `ShareCandidateRow`, `ShareSeriesModal`, `SeriesProfileView`), ensuring accessible `progressbar`, `aria-pressed` filter toggles, non-blocking checkboxes, and clean Tailwind tokens.

### Relevant and dependent files

- `backend/migrations/1765800000000_series-shares-tracking-indexes.ts` (new)
- `backend/src/types/seriesShareContext.ts` (new)
- `backend/src/data/seriesShareContextQueries.ts` (new)
- `backend/src/data/seriesShareContextRepository.ts` (new)
- `backend/src/services/seriesProgressEvaluator.ts` (new)
- `backend/src/services/recommendationCompatibility.ts` (new)
- `backend/src/services/seriesShareContextService.ts` (new)
- `backend/src/routes/seriesShareRoutes.ts`
- `backend/src/mountSocialRouters.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/types/seriesShareContext.ts` (new)
- `frontend/src/services/seriesShareContextApi.ts` (new)
- `frontend/src/hooks/useSeriesRecommendations.ts` (new)
- `frontend/src/hooks/useSeriesRecommendationCandidates.ts` (new)
- `frontend/src/components/series/SeriesRecommendationsSection.tsx` (new)
- `frontend/src/components/series/SentRecommendationRow.tsx` (new)
- `frontend/src/components/series/shareCandidateFilters.ts` (new)
- `frontend/src/components/series/ShareCandidateRow.tsx` (new)
- `frontend/src/components/series/ShareCandidatePicker.tsx` (new)
- `frontend/src/components/series/ShareSeriesModal.tsx`
- `frontend/src/components/series/ShareSeriesModalContent.tsx`
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
- `e2e/series-recommendations-tracking.spec.ts` (new)
