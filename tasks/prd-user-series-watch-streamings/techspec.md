# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **Personal Series Watch Streamings** (Delivery 3 / Use Case 2A of the Streaming Platform Roadmap), derived from [prd.md](prd.md) and building on Delivery 1 ([prd-streaming-services-catalog/techspec.md](../prd-streaming-services-catalog/techspec.md)) and Delivery 2 ([prd-user-streaming-subscriptions/techspec.md](../prd-user-streaming-subscriptions/techspec.md)). It introduces a PostgreSQL `user_series_watch_streamings` table via a reversible `node-pg-migrate` migration with composite foreign-key cascade deletion from `watchlist_items(user_id, series_id)`, protected `ON DELETE RESTRICT` links to `streaming_services(id)`, and database check constraints mirroring all status-dependent date rules (`want_to_watch`, `watching`, `watched`).

To guarantee atomicity when adding a series to primary or custom lists together with an optional streaming entry inside `ListMembershipModal`, the existing `PUT /api/series/:seriesId/lists` endpoint is extended with an optional `watchStreaming` payload validated up front and persisted inside the same SQL transaction as `watchlist_items` and `custom_list_series`. Full multi-entry management (`GET`, `POST`, `PATCH`, `DELETE`) is exposed under `/api/series/:seriesId/watch-streamings` for `SeriesProfileView` and subsequent edits. Both `WatchlistItem` (in `GET /api/watchlist` and `GET /api/lists/:listId`) and `SeriesProfile` (`GET /api/series/:id`) hydrate `watchStreamings` in batch (including `isSubscribed` derived from Delivery 2 active subscriptions in a single SQL query with zero N+1 queries), enabling instant client-side streaming filtering (`All`, `My Active Subscriptions`, specific service, `No Streaming Linked`) on `WatchlistView` and `ListDetailView` without extra TVmaze calls.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1764700000000_user-series-watch-streamings.ts` (new):** Reversible migration creating `user_series_watch_streamings`, composite FK `(user_id, series_id) REFERENCES watchlist_items(user_id, series_id) ON DELETE CASCADE`, FK `streaming_service_id REFERENCES streaming_services(id) ON DELETE RESTRICT`, check constraint `chk_watch_streamings_status_dates`, and lookup indexes.
- **`backend/src/data/testDatabase.ts` (modified):** Adds `user_series_watch_streamings` to `TRUNCATE TABLE ... CASCADE` inside `resetTestDatabase`.
- **`backend/src/types/watchStreaming.ts` (new):** Domain and API DTO contracts (`SeriesWatchStreaming`, `WatchStreamingServiceSummary`, `CreateWatchStreamingInput`, `UpdateWatchStreamingInput`, response envelopes).
- **`backend/src/types/watchlist.ts`, `backend/src/types/series.ts`, `backend/src/types/list.ts` (modified):** Adds `watchStreamings: SeriesWatchStreaming[]` to `WatchlistItem` and `SeriesProfile`, and optional `watchStreaming?: CreateWatchStreamingInput` to `UpdateSeriesListsInput`.
- **`backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `watchStreamings.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/watchStreamingRowMapper.ts` (new):** Pure mapper converting joined rows (`user_series_watch_streamings` + `streaming_services` + active subscription `EXISTS` flag) into display-ready `SeriesWatchStreaming` objects.
- **`backend/src/data/watchStreamingRepository.ts` (new):** PostgreSQL repository implementing `WatchStreamingStore` with `TO_CHAR(..., 'YYYY-MM-DD')`, deterministic status-priority ordering (`watching` → `want_to_watch` → `watched`), single-query batch loading (`listBySeriesIdsForUser`), and transaction-aware `create(input, dbClient?)`.
- **`backend/src/services/watchStreamingValidation.ts` (new):** Pure validator reusing `calendarDate.ts` (`parseCalendarDate`, `getTodayCalendarDate`) and enforcing status-specific `startedAt`/`finishedAt` presence, non-future bounds (`watching`/`watched`), future-allowed planned `startedAt` (`want_to_watch`), and `finishedAt >= startedAt`.
- **`backend/src/services/watchStreamingService.ts` (new):** Domain service orchestrating list, batch hydration (`getSeriesWatchStreamingsMap`), create (verifying tracked series + active catalog service), transactional creation helper (`validateForAtomicCreate`), edit, delete, and structured audit logging, with injectable `now` clock and `APP_TIMEZONE`.
- **`backend/src/services/listSeriesCommit.ts` & `backend/src/services/listMembershipService.ts` (modified):** Validates optional `watchStreaming` up front (rejecting it if `targetStatus === null`), inserts it inside the same `membershipRepo.runTransaction` block after `watchlistRepo.upsert`, and returns updated `watchStreamings` in `UpdateSeriesListsResponse`.
- **`backend/src/services/watchlistHydrator.ts` (new), `backend/src/services/watchlistService.ts`, `backend/src/services/watchlistMapper.ts`, `backend/src/services/listDetailLoader.ts`, `backend/src/services/seriesService.ts`, `backend/src/services/seriesProfileMapper.ts` (modified):** Hydrates `watchStreamings` in batch for `WatchlistService`, `loadCustomSeriesItems`, and `SeriesService` while keeping every modified file `<= 100` lines.
- **`backend/src/routes/watchStreamingRoutes.ts` (new), `backend/src/routes/listRoutes.ts` (modified), `backend/src/registerApiRouters.ts` (modified):** Exposes authenticated `/api/series/:seriesId/watch-streamings*` CRUD routes, passes optional `watchStreaming` through `PUT /api/series/:seriesId/lists`, and wires `WatchStreamingService` into `ListMembershipService`, `WatchlistService`, `UserListService`, and `SeriesService`.

#### Frontend (`frontend/`)

- **`frontend/src/types/watchStreaming.ts` (new), `frontend/src/types/watchlist.ts`, `frontend/src/types/series.ts`, `frontend/src/types/list.ts` (modified):** Frontend DTO types matching backend contracts and streaming filter union (`WatchStreamingFilter`).
- **`frontend/src/services/watchStreamingApi.ts` (new) & `frontend/src/services/listService.ts` (modified):** Encapsulates `/api/series/:seriesId/watch-streamings*` HTTP calls and extends `updateSeriesLists` with optional `watchStreaming`.
- **`frontend/src/i18n/watchStreamingsEn.ts`, `frontend/src/i18n/watchStreamingsPtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` translation dictionaries.
- **`frontend/src/components/streaming/watchStreamingUtils.ts` (new):** Pure helpers for grouping active catalog services into `"My Active Subscriptions"` vs. `"Other Services"`, validating status-dependent date rules client-side, and filtering `WatchlistItem[]` by `WatchStreamingFilter`.
- **`frontend/src/components/streaming/StreamingServiceSelect.tsx` (new):** Reusable subscription-aware `<select>` using semantic `<optgroup>` for `"My Active Subscriptions"` first and `"Other Services"` second (reusable in both `ListMembershipModal` and `SeriesProfileView`).
- **`frontend/src/components/streaming/WatchStreamingDateFields.tsx` (new):** Dynamic status-driven date inputs (`want_to_watch`: optional planned start; `watching`: required start `<= today`; `watched`: required start + finish `<= today` with `min = startedAt`) with localized helper hints.
- **`frontend/src/components/streaming/WatchStreamingBadges.tsx` (new):** Compact card badge strip reusing `StreamingServiceLogo`, displaying up to 2 linked platforms with a subtle subscribed indicator and `+N` overflow badge.
- **`frontend/src/components/streaming/WatchStreamingFilterSelect.tsx` (new):** Filter control for `WatchlistView` and `ListDetailView` (`All Services`, `My Active Subscriptions`, specific services, `No Streaming Linked`).
- **`frontend/src/hooks/useSeriesWatchStreamings.ts` (new):** Hook managing personal watch streaming entries, active catalog services, active subscription IDs (from `listSubscriptions('active')` + `listActiveStreamingServices`), and add/edit/delete mutations.
- **`frontend/src/components/series/SeriesWatchStreamingsSection.tsx`, `SeriesWatchStreamingRow.tsx`, `SeriesWatchStreamingModal.tsx` (new):** Dedicated **"Where I Watch / Watched"** card on `SeriesProfileView` with inline add, edit, and delete confirmation controls.
- **`frontend/src/components/lists/ListMembershipStreamingSection.tsx` (new) & `frontend/src/components/lists/ListMembershipModal.tsx` (modified):** Adds the collapsible optional streaming section to `ListMembershipModal` (for `entityType === 'series'`) synced to the selected primary status and submitting `watchStreaming` atomically with list memberships.
- **`frontend/src/components/watchlist/WatchlistCard.tsx`, `frontend/src/views/WatchlistView.tsx`, `frontend/src/views/ListDetailView.tsx`, `frontend/src/views/SeriesProfileView.tsx` (modified):** Renders `WatchStreamingBadges`, integrates `WatchStreamingFilterSelect` on Watchlist and Series List Detail views, and mounts `SeriesWatchStreamingsSection` on `SeriesProfileView`.

#### E2E (`e2e/`)

- **`e2e/user-series-watch-streamings.spec.ts` (new):** Playwright suite testing modal atomic save, status-dependent date validation, multi-entry Series Profile history, subscription grouping/badges, Watchlist/List filtering, custom-list removal vs. watchlist cascade delete, multi-user isolation, and bilingual responsiveness.

**High-level data flow:**

1. **Atomic add via `ListMembershipModal`:** User selects primary/custom lists + optional watch streaming → `PUT /api/series/:seriesId/lists` → `ListMembershipService` validates target lists + `watchStreaming` → single SQL transaction (`watchlist_items` upsert + `custom_list_series` replace + `user_series_watch_streamings` insert) → returns `{ seriesId, tracking, lists, watchStreamings }`.
2. **Direct Series Profile management:** `SeriesWatchStreamingsSection` → `useSeriesWatchStreamings` → `/api/series/:seriesId/watch-streamings` (`GET`/`POST`/`PATCH`/`DELETE`) → `WatchStreamingService` → `WatchStreamingRepository` → PostgreSQL.
3. **Watchlist & List Detail display + instant filtering:** `GET /api/watchlist` or `GET /api/lists/:listId` batch-hydrates `watchStreamings` (with `isSubscribed`) per `seriesId` in one query; `WatchlistView` and `ListDetailView` filter loaded items synchronously via `filterWatchlistByStreaming`.

## Implementation design

### Primary interfaces

```ts
export type WatchStreamingStore = {
  listBySeriesForUser(userId: string, seriesId: number): Promise<SeriesWatchStreaming[]>;
  listBySeriesIdsForUser(userId: string, seriesIds: number[]): Promise<Map<number, SeriesWatchStreaming[]>>;
  findByIdForUser(userId: string, seriesId: number, entryId: string): Promise<SeriesWatchStreaming | null>;
  create(input: CreateStoredWatchStreamingInput, dbClient?: PoolClient): Promise<SeriesWatchStreaming>;
  update(input: UpdateStoredWatchStreamingInput): Promise<SeriesWatchStreaming | null>;
  deleteForUser(userId: string, seriesId: number, entryId: string): Promise<boolean>;
};
```

```ts
export class WatchStreamingService {
  listForSeries(userId: string, seriesId: number): Promise<SeriesWatchStreaming[]>;
  getSeriesWatchStreamingsMap(userId: string, seriesIds: number[]): Promise<Map<number, SeriesWatchStreaming[]>>;
  prepareAtomicCreate(input: PrepareAtomicWatchStreamingInput): Promise<CreateStoredWatchStreamingInput>;
  create(input: CreateWatchStreamingCommand): Promise<SeriesWatchStreaming>;
  update(input: UpdateWatchStreamingCommand): Promise<SeriesWatchStreaming>;
  delete(input: DeleteWatchStreamingCommand): Promise<void>;
}
```

```ts
export function listSeriesWatchStreamings(seriesId: number, locale: Locale): Promise<SeriesWatchStreaming[]>;
export function createSeriesWatchStreaming(seriesId: number, input: CreateWatchStreamingInput, locale: Locale): Promise<SeriesWatchStreaming>;
export function updateSeriesWatchStreaming(seriesId: number, entryId: string, patch: UpdateWatchStreamingInput, locale: Locale): Promise<SeriesWatchStreaming>;
export function deleteSeriesWatchStreaming(seriesId: number, entryId: string, locale: Locale): Promise<void>;
```

### Data models

All backend-to-UI contracts return camelCase JSON objects with calendar dates serialized strictly as `YYYY-MM-DD` (or `null` when absent).

#### `SeriesWatchStreaming` - single personal watch streaming entry for a tracked series

| Field                | Type                         | Required | Description                                                                          |
| -------------------- | ---------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `id`                 | `string`                     | yes      | Auto-generated UUID v4 identifier                                                    |
| `seriesId`           | `number`                     | yes      | TVmaze series identifier                                                             |
| `streamingServiceId` | `string`                     | yes      | Referenced streaming service UUID                                                    |
| `service`            | `SubscriptionServiceSummary` | yes      | Joined display metadata (`id`, `name`, `websiteUrl`, `logoUrl`, `isActive`)          |
| `isSubscribed`       | `boolean`                    | yes      | `true` iff the owning user currently holds an active subscription to this service    |
| `watchStatus`        | `WatchStatus`                | yes      | Entry status: `'want_to_watch' \| 'watching' \| 'watched'`                           |
| `startedAt`          | `string \| null`             | yes      | Calendar date (`YYYY-MM-DD`), optional for `want_to_watch`, required otherwise       |
| `finishedAt`         | `string \| null`             | yes      | Calendar date (`YYYY-MM-DD`), `null` unless `watchStatus === 'watched'` (required)   |
| `createdAt`          | `string`                     | yes      | ISO-8601 UTC creation timestamp                                                      |
| `updatedAt`          | `string`                     | yes      | ISO-8601 UTC last-update timestamp                                                   |

```text
{
  "id": "c4f1d2e3-8a7b-4c6d-9e5f-1029384756ab",
  "seriesId": 34512,
  "streamingServiceId": "8e11b7f4-9c44-4d6f-9b0d-2b4d91a54f01",
  "service": {
    "id": "8e11b7f4-9c44-4d6f-9b0d-2b4d91a54f01",
    "name": "Viki Rakuten",
    "websiteUrl": "https://www.viki.com",
    "logoUrl": null,
    "isActive": true
  },
  "isSubscribed": false,
  "watchStatus": "watched",
  "startedAt": "2023-01-10",
  "finishedAt": "2023-02-05",
  "createdAt": "2026-12-07T22:00:00.000Z",
  "updatedAt": "2026-12-07T22:00:00.000Z"
}
```

#### `CreateWatchStreamingInput` & `UpdateWatchStreamingInput`

| Type                        | Field                | Type             | Required | Rules                                                                              |
| --------------------------- | -------------------- | ---------------- | -------- | ---------------------------------------------------------------------------------- |
| `CreateWatchStreamingInput` | `streamingServiceId` | `string`         | yes      | Valid UUID of an existing active (`isActive = true`) streaming service             |
| `CreateWatchStreamingInput` | `watchStatus`        | `WatchStatus`    | yes      | Strictly `'want_to_watch'`, `'watching'`, or `'watched'`                           |
| `CreateWatchStreamingInput` | `startedAt`          | `string \| null` | cond.    | `want_to_watch`: optional (may be future); `watching`/`watched`: required `<= today` |
| `CreateWatchStreamingInput` | `finishedAt`         | `string \| null` | cond.    | `want_to_watch`/`watching`: must be `null`/omitted; `watched`: required `<= today` and `>= startedAt` |
| `UpdateWatchStreamingInput` | `streamingServiceId` | `string`         | no       | If changed, must reference an active streaming service (`isActive = true`)         |
| `UpdateWatchStreamingInput` | `watchStatus`        | `WatchStatus`    | no       | Updated status; resulting `(watchStatus, startedAt, finishedAt)` tuple must satisfy all rules |
| `UpdateWatchStreamingInput` | `startedAt`          | `string \| null` | no       | Evaluated together with effective `watchStatus` and `finishedAt`                   |
| `UpdateWatchStreamingInput` | `finishedAt`         | `string \| null` | no       | Evaluated together with effective `watchStatus` and `startedAt`                    |

#### Extended existing contracts (`WatchlistItem`, `SeriesProfile`, `UpdateSeriesListsInput`, `UpdateSeriesListsResponse`)

| Contract                    | Added field       | Type                                     | Description                                                                   |
| --------------------------- | ----------------- | ---------------------------------------- | ----------------------------------------------------------------------------- |
| `WatchlistItem`             | `watchStreamings` | `SeriesWatchStreaming[]`                 | Ordered personal watch streaming entries for this tracked series (`[]` if none) |
| `SeriesProfile`             | `watchStreamings` | `SeriesWatchStreaming[]`                 | Authenticated user's personal watch streaming entries (`[]` when unauthenticated or untracked) |
| `UpdateSeriesListsInput`    | `watchStreaming`  | `CreateWatchStreamingInput \| undefined` | Optional new watch streaming entry inserted atomically within `PUT /api/series/:seriesId/lists` |
| `UpdateSeriesListsResponse` | `watchStreamings` | `SeriesWatchStreaming[]`                 | Resulting ordered personal watch streaming entries after the list update      |

#### `ApiErrorResponse` - error envelope

| Code               | HTTP | Message key(s)                                                                                                                                                                                                    | Meaning                                                                             |
| ------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | `common.invalidId`, `watchStreamings.serviceInactive`, `watchStreamings.invalidStatus`, `watchStreamings.invalidStartedAt`, `watchStreamings.startedAtRequired`, `watchStreamings.futureStartedAt`, `watchStreamings.invalidFinishedAt`, `watchStreamings.finishedAtRequired`, `watchStreamings.finishedAtNotAllowed`, `watchStreamings.futureFinishedAt`, `watchStreamings.finishedBeforeStarted`, `watchStreamings.invalidUpdate`, `watchStreamings.seriesNotTracked` | Any status-date rule violation, inactive service, empty patch, or attaching streaming while clearing all lists |
| `UNAUTHORIZED`     | 401  | `auth.unauthorized`                                                                                                                                                                                               | Unauthenticated caller                                                              |
| `NOT_FOUND`        | 404  | `watchStreamings.notFound`, `watchlist.notFound`, `streamingServices.notFound`                                                                                                                                    | Entry not found/unowned, series not in user's watchlist, or unknown service         |

#### Database schema: `user_series_watch_streamings`

| Column                 | PostgreSQL Type | Nullable | Default             | Constraints / Indexes                                                        |
| ---------------------- | --------------- | -------- | ------------------- | ---------------------------------------------------------------------------- |
| `id`                   | `uuid`          | no       | `gen_random_uuid()` | `PRIMARY KEY`                                                                |
| `user_id`              | `uuid`          | no       | -                   | Part of composite FK to `watchlist_items(user_id, series_id) ON DELETE CASCADE` |
| `series_id`            | `integer`       | no       | -                   | Part of composite FK to `watchlist_items(user_id, series_id) ON DELETE CASCADE` |
| `streaming_service_id` | `uuid`          | no       | -                   | `REFERENCES streaming_services(id) ON DELETE RESTRICT`                       |
| `watch_status`         | `text`          | no       | -                   | `CHECK (watch_status IN ('want_to_watch', 'watching', 'watched'))`           |
| `started_at`           | `date`          | yes      | `NULL`              | Governed by `chk_watch_streamings_status_dates`                              |
| `finished_at`          | `date`          | yes      | `NULL`              | Governed by `chk_watch_streamings_status_dates`                              |
| `created_at`           | `timestamptz`   | no       | `NOW()`             | -                                                                            |
| `updated_at`           | `timestamptz`   | no       | `NOW()`             | -                                                                            |

```sql
CREATE TABLE user_series_watch_streamings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  series_id integer NOT NULL,
  streaming_service_id uuid NOT NULL REFERENCES streaming_services(id) ON DELETE RESTRICT,
  watch_status text NOT NULL CHECK (watch_status IN ('want_to_watch', 'watching', 'watched')),
  started_at date,
  finished_at date,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  CONSTRAINT user_series_watch_streamings_watchlist_fkey
    FOREIGN KEY (user_id, series_id)
    REFERENCES watchlist_items(user_id, series_id)
    ON DELETE CASCADE,
  CONSTRAINT chk_watch_streamings_status_dates CHECK (
    (watch_status = 'want_to_watch' AND finished_at IS NULL)
    OR (watch_status = 'watching' AND started_at IS NOT NULL AND finished_at IS NULL)
    OR (watch_status = 'watched' AND started_at IS NOT NULL AND finished_at IS NOT NULL AND finished_at >= started_at)
  )
);

CREATE INDEX idx_watch_streamings_user_series
  ON user_series_watch_streamings (user_id, series_id);

CREATE INDEX idx_watch_streamings_service_id
  ON user_series_watch_streamings (streaming_service_id);
```

### API endpoints

#### Overview

| Method   | Route                                                 | Access        | Description                                                                        |
| -------- | ----------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------- |
| `PUT`    | `/api/series/:seriesId/lists` *(extended)*            | Authenticated | Update primary/custom lists and optionally insert a watch streaming entry atomically |
| `GET`    | `/api/series/:seriesId/watch-streamings`              | Authenticated | List ordered personal watch streaming entries for a series                         |
| `POST`   | `/api/series/:seriesId/watch-streamings`              | Authenticated | Add a personal watch streaming entry for a tracked series                          |
| `PATCH`  | `/api/series/:seriesId/watch-streamings/:entryId`     | Authenticated | Edit an owned personal watch streaming entry                                       |
| `DELETE` | `/api/series/:seriesId/watch-streamings/:entryId`     | Authenticated | Delete an owned personal watch streaming entry                                     |

---

#### `PUT /api/series/:seriesId/lists` *(extended)*

Preserves existing behavior when `watchStreaming` is omitted. When `watchStreaming` is supplied alongside a non-null resolved `targetStatus`, validates and inserts the watch streaming entry inside the same PostgreSQL transaction as `watchlist_items` and `custom_list_series`.

**Body (added optional field)**

| Parameter        | Type                                     | Default | Rules                                                                              |
| ---------------- | ---------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| `watchStreaming` | `CreateWatchStreamingInput \| undefined` | -       | Optional; rejected with `400 watchStreamings.seriesNotTracked` if clearing all lists (`targetStatus === null`) |

**Responses**

| Status | Body                        | When                                                                        |
| ------ | --------------------------- | --------------------------------------------------------------------------- |
| `200`  | `UpdateSeriesListsResponse` | Lists (and optional watch streaming) saved atomically; returns `watchStreamings` |
| `400`  | `ApiErrorResponse`          | Invalid lists or invalid `watchStreaming` (full transaction rolled back)    |
| `401`  | `ApiErrorResponse`          | Unauthenticated caller                                                      |
| `404`  | `ApiErrorResponse`          | Unknown series, custom list, or streaming service                           |

**Example - atomic list + planned future streaming**

```http
PUT /api/series/34512/lists
```

```text
{
  "primaryStatus": "want_to_watch",
  "customListIds": ["list-kdrama-id"],
  "watchStreaming": {
    "streamingServiceId": "550e8400-e29b-41d4-a716-446655440000",
    "watchStatus": "want_to_watch",
    "startedAt": "2027-01-15",
    "finishedAt": null
  }
}
```

> If `watchStreaming` fails validation or service lookup, neither `watchlist_items` nor `custom_list_series` is modified.

---

#### `GET /api/series/:seriesId/watch-streamings`

Returns the authenticated user's personal watch streaming records for `seriesId`, ordered by `watching` → `want_to_watch` → `watched`, then `COALESCE(finished_at, started_at) DESC NULLS LAST, created_at DESC`.

**Responses**

| Status | Body                             | When                                                     |
| ------ | -------------------------------- | -------------------------------------------------------- |
| `200`  | `{ entries: SeriesWatchStreaming[] }` | Entries returned (`[]` if series untracked or no links) |
| `400`  | `ApiErrorResponse`               | Invalid positive integer `seriesId`                      |
| `401`  | `ApiErrorResponse`               | Unauthenticated caller                                   |

---

#### `POST /api/series/:seriesId/watch-streamings`

Adds a new personal watch streaming record to a series currently in the user's watchlist.

**Body**

See `CreateWatchStreamingInput` under **Data models**.

**Responses**

| Status | Body                             | When                                                              |
| ------ | -------------------------------- | ----------------------------------------------------------------- |
| `201`  | `{ entry: SeriesWatchStreaming }` | Entry created with generated UUID                                 |
| `400`  | `ApiErrorResponse`               | Status-date rule violation or inactive streaming service          |
| `401`  | `ApiErrorResponse`               | Unauthenticated caller                                            |
| `404`  | `ApiErrorResponse`               | Series not in user's watchlist (`watchlist.notFound`) or unknown service |

**Example - error (`finishedAt` sent for `watching`)**

```http
POST /api/series/34512/watch-streamings
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Finish date can only be set when watch status is Watched."
  }
}
```

---

#### `PATCH /api/series/:seriesId/watch-streamings/:entryId`

Updates `streamingServiceId`, `watchStatus`, `startedAt`, and/or `finishedAt` on an owned watch streaming entry. Validation evaluates the merged resulting tuple `(effectiveStatus, effectiveStartedAt, effectiveFinishedAt)` against all status-date rules. Changing `streamingServiceId` requires the newly selected service to be active (`isActive = true`), while keeping an already-linked service that an `ADMIN` later soft-deactivated remains allowed.

**Responses**

| Status | Body                             | When                                                   |
| ------ | -------------------------------- | ------------------------------------------------------ |
| `200`  | `{ entry: SeriesWatchStreaming }` | Entry updated                                          |
| `400`  | `ApiErrorResponse`               | Invalid UUID, empty patch, or status-date rule failure |
| `401`  | `ApiErrorResponse`               | Unauthenticated caller                                 |
| `404`  | `ApiErrorResponse`               | Entry not found or owned by another user               |

---

#### `DELETE /api/series/:seriesId/watch-streamings/:entryId`

Deletes a single owned watch streaming entry without affecting the series' watchlist or custom list memberships.

**Responses**

| Status | Body               | When                                     |
| ------ | ------------------ | ---------------------------------------- |
| `204`  | empty              | Entry deleted                            |
| `400`  | `ApiErrorResponse` | Invalid `seriesId` or `entryId` UUID     |
| `401`  | `ApiErrorResponse` | Unauthenticated caller                   |
| `404`  | `ApiErrorResponse` | Entry not found or owned by another user |

---

## Integration points

- **Delivery 1 (`prd-streaming-services-catalog`):** Reuses `streaming_services` (`ON DELETE RESTRICT` blocking admin physical deletion while any watch log references it), `StreamingServiceRepository`, `listActiveStreamingServices`, and `StreamingServiceLogo`.
- **Delivery 2 (`prd-user-streaming-subscriptions`):** Reuses `calendarDate.ts` / `APP_TIMEZONE` for timezone-safe non-future date validation; joins `user_streaming_subscriptions` (`WHERE status = 'active'`) in SQL to compute `isSubscribed` per entry; frontend consumes `listSubscriptions('active')` (`summary.activeServiceIds`) to group `"My Active Subscriptions"` first inside `StreamingServiceSelect`.
- **Existing Lists & Watchlist Subsystem:** Extends `commitSeriesLists`, `WatchlistService`, `listDetailLoader`, `SeriesService`, `ListMembershipModal`, `WatchlistCard`, `WatchlistView`, `ListDetailView`, and `SeriesProfileView` with zero breaking changes for callers omitting `watchStreaming`.

## Testing approach

Follows the project testing pyramid (`Vitest` unit/integration tests enforcing `>= 80%` coverage across `backend/` and `frontend/`, plus `Playwright` E2E tests in `e2e/`).

### Unit tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `watchStreamingValidation`: validates `want_to_watch` (optional future/past `startedAt`, null `finishedAt`) | AC-01       | Accepts omitted, past, today, and future `startedAt`; rejects any non-null `finishedAt`             |
| UT-02 | `watchStreamingValidation`: validates `watching` (required non-future `startedAt`, null `finishedAt`) | AC-02            | Rejects missing or future `startedAt` and any `finishedAt`; accepts `startedAt <= today`            |
| UT-03 | `watchStreamingValidation`: validates `watched` (required non-future `startedAt`/`finishedAt`, `finishedAt >= startedAt`) | AC-03 | Rejects missing/future dates or `finishedAt < startedAt`; accepts valid historical ranges           |
| UT-04 | `WatchStreamingService.create`: verifies tracked series & active service, generates UUID           | AC-01, AC-04        | Creates entry; rejects untracked series (`404`) and inactive/missing service (`400`/`404`)          |
| UT-05 | `WatchStreamingService.update`: validates merged status/date tuple and allows editing admin-deactivated entry | AC-02, AC-03, AC-08 | Persists valid transitions (`watching -> watched` with `finishedAt`); allows keeping deactivated service; rejects switching to deactivated service |
| UT-06 | `WatchStreamingService.delete` & `getSeriesWatchStreamingsMap`: removes owned entry & hydrates batch map | AC-04, AC-05  | Deletes owned entry (`404` if missing/unowned); returns grouped map without mutating caller input   |
| UT-07 | `watchStreamingApi` & `listService.updateSeriesLists`: sends expected payloads, URLs, and locale   | AC-01–AC-04         | Includes optional `watchStreaming` on `PUT /api/series/:id/lists` and calls CRUD endpoints cleanly  |
| UT-08 | `watchStreamingUtils`: groups active subscriptions first and filters `WatchlistItem[]` cleanly     | AC-06, AC-07        | Partitions `"My Active Subscriptions"` vs. `"Other Services"`; filters `all`/`subscribed`/service/`unlinked` accurately |
| UT-09 | `WatchStreamingBadges`: displays up to 2 streaming chips with subscribed badge and `+N` overflow   | AC-05, AC-06, AC-08 | Renders logos/monograms cleanly and collapses 3+ entries into `+N` badge                            |
| UT-10 | `ListMembershipModal`: saves without streaming, saves atomically with optional streaming, validates dates | AC-01, AC-02, AC-06 | Pre-fills streaming status from selected primary status; groups subscribed platforms first; validates inline |
| UT-11 | `SeriesWatchStreamingsSection`: adds, edits, and deletes multiple entries with dynamic status date fields | AC-02, AC-03, AC-04, AC-08 | Displays ordered entries with subscribed indicators and handles `en`/`pt-BR` + ARIA labels cleanly |
| UT-12 | `WatchlistView` & `ListDetailView`: applies streaming filter alongside status tabs and shows badges | AC-05, AC-07, AC-08 | Filters cards accurately across all 4 filter modes without breaking existing tabs or empty states   |

### Integration tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| IT-01 | `PUT /api/series/:id/lists`: saves without streaming, saves atomically with `want_to_watch` streaming, and rolls back on invalid streaming | AC-01 | Valid payload persists watchlist, custom lists, and watch streaming in one transaction; invalid `watchStreaming` leaves DB unchanged |
| IT-02 | `POST` / `PATCH` `/api/series/:id/watch-streamings`: enforces `watching` and `watched` date rules (`en` & `pt-BR`) | AC-02, AC-03, AC-08 | Persists valid entries with `YYYY-MM-DD`; returns localized `400` errors on rule violations         |
| IT-03 | Multiple entries per series return in `watching -> want_to_watch -> watched` order and hydrate `GET /api/series/:id` | AC-04 | Distinct UUIDs persist for same series; `GET /api/series/:id` and `GET /api/series/:id/watch-streamings` match expected order |
| IT-04 | Batch hydration in `GET /api/watchlist` & `GET /api/lists/:listId`, custom-list preservation, and watchlist `ON DELETE CASCADE` | AC-05 | Same badges appear across primary + custom lists; removing from one custom list preserves entries; deleting from watchlist cascades all entries |
| IT-05 | `isSubscribed` reflects Delivery 2 active vs. inactive/unsubscribed platforms accurately           | AC-06               | Returns `isSubscribed: true` for active subscription and `false` after inactivation or when unsubscribed |
| IT-06 | Resilience after `ADMIN` deactivates service + Delivery 1 `DELETE` blocked (`409 streamingServices.inUse`) | AC-08        | Existing watch log remains readable/editable/deletable; new link to inactive service fails (`400`); admin delete returns `409` |
| IT-07 | Multi-user isolation & unauthenticated access boundaries                                           | AC-08               | Unauthenticated calls return `401` (and anonymous `GET /api/series/:id` returns `watchStreamings: []`); `User B` gets `404` on `User A`'s entry ID |
| IT-08 | Migration `up` / `down` reversibility and PostgreSQL check/FK constraints                          | AC-01–AC-05         | DB check constraint rejects invalid status-date tuples directly; `down` drops table cleanly         |

Integration tests live in `backend/src/routes/watchStreamingRoutes.test.ts` (and list-route atomic test cases) against isolated `TEST_DATABASE_URL`.

### E2E tests

| ID     | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| E2E-01 | Modal atomic flow: subscribed service highlighted first, add series without streaming and with planned `want_to_watch` date | AC-01, AC-06 | `"My Active Subscriptions"` displays `Netflix` first; series + planned future streaming persist atomically |
| E2E-02 | Series Profile multi-entry flow: add `watched` (`Viki Rakuten`) + `watching` (`Netflix`), validate dates, edit & delete | AC-02, AC-03, AC-04 | Both entries appear ordered (`watching` before `watched`), inline date errors show, edits and deletes persist |
| E2E-03 | Shared badges across primary & custom list, Watchlist/List streaming filters, custom-list removal vs. untrack cascade | AC-05, AC-07 | Filtering by `Netflix`, `My Active Subscriptions`, and `No Streaming Linked` works; custom-list removal preserves streaming; untracking deletes it |
| E2E-04 | Multi-user isolation, bilingual `en`/`pt-BR` rendering, and responsive `1280×720` / `375×812` layout | AC-08              | Zero cross-user leakage, 100% localized UI, zero horizontal overflow across viewports               |

E2E tests live in `e2e/user-series-watch-streamings.spec.ts` running against the isolated Playwright test stack.

## Development sequencing

### Build order

1. **Migration & test-DB reset (`1764700000000_user-series-watch-streamings.ts`, `testDatabase.ts`):** Creates schema, composite cascade FK, `ON DELETE RESTRICT` service FK, and status-date check constraints (`IT-08`).
2. **Backend types, i18n messages & validation (`types/watchStreaming.ts`, `messageKey.ts`, `i18n/*`, `watchStreamingValidation.ts`):** Implements contracts, error messages, and pure status-date validation (`UT-01`–`UT-03`).
3. **Backend repository, service, atomic list commit, batch hydration & routes (`watchStreamingRowMapper.ts`, `watchStreamingRepository.ts`, `watchStreamingService.ts`, `watchStreamingRoutes.ts`, `listSeriesCommit.ts`, `listMembershipService.ts`, `watchlistHydrator.ts`, `watchlistService.ts`, `listDetailLoader.ts`, `seriesService.ts`, `registerApiRouters.ts`):** Completes full backend with unit (`UT-04`–`UT-06`) and PostgreSQL integration tests (`IT-01`–`IT-07`).
4. **Frontend types, API client, i18n, utils & hook (`types/watchStreaming.ts`, `watchStreamingApi.ts`, `listService.ts`, `i18n/watchStreamings*.ts`, `watchStreamingUtils.ts`, `useSeriesWatchStreamings.ts`):** Builds backend integration, subscription grouping, and pure filtering (`UT-07`–`UT-08`).
5. **Frontend UI components & view integrations (`StreamingServiceSelect`, `WatchStreamingDateFields`, `WatchStreamingBadges`, `WatchStreamingFilterSelect`, `ListMembershipStreamingSection`, `ListMembershipModal`, `SeriesWatchStreamingsSection`/`Row`/`Modal`, `WatchlistCard`, `WatchlistView`, `ListDetailView`, `SeriesProfileView`):** Implements full Cyber-Neon UI with component tests (`UT-09`–`UT-12`) and lint/typecheck/build verification.
6. **Playwright E2E suite & full regression (`e2e/user-series-watch-streamings.spec.ts`):** Validates end-to-end journeys (`E2E-01`–`E2E-04`) across `backend/`, `frontend/`, and `e2e/`.

### Technical dependencies

- **Prerequisites:** Delivery 1 (`tasks/prd-streaming-services-catalog/`) and Delivery 2 (`tasks/prd-user-streaming-subscriptions/`) must be implemented first (providing `streaming_services`, `user_streaming_subscriptions`, `calendarDate.ts`, `StreamingServiceLogo`, and `listSubscriptions`).
- Running PostgreSQL 18.7 (`backend/compose.yaml`) with `DATABASE_URL` and `TEST_DATABASE_URL`.

## Monitoring and observability

- **Structured logging (`backend/src/config/logger.ts`):**
  - `logger.info` on watch streaming mutations: `'User added series watch streaming'`, `'User updated series watch streaming'`, `'User deleted series watch streaming'` with `{ userId, seriesId, entryId, streamingServiceId, watchStatus }`.
  - `logger.warn` / `logger.error` handled consistently by `errorMiddleware`.

## Technical considerations

### Key decisions

- **Atomic transactional extension of `PUT /api/series/:seriesId/lists` + dedicated CRUD routes:** Extending `commitSeriesLists` to accept an optional `watchStreaming` inside `membershipRepo.runTransaction` guarantees all-or-nothing persistence when users add a new series and its initial streaming entry together in `ListMembershipModal`, while dedicated `/api/series/:seriesId/watch-streamings*` endpoints keep multi-entry management on `SeriesProfileView` clean and independent of list mutations.
- **Single-query SQL batch hydration with `EXISTS` active-subscription join:** Hydrating `watchStreamings` (with `isSubscribed`) across all `seriesIds` in one parameterized `ANY($2::int[])` query eliminates N+1 database round-trips on `WatchlistView` and `ListDetailView`.
- **Client-side pure filtering on hydrated items:** Because `WatchlistView` and `ListDetailView` already fetch the full item list with `watchStreamings` and `isSubscribed`, filtering in-memory via `filterWatchlistByStreaming` yields instant transitions and avoids repeating TVmaze `nextEpisode` fetches on every filter click.
- **Helper extraction (`watchlistHydrator.ts`, `ListMembershipStreamingSection.tsx`):** Existing `watchlistService.ts` (99 lines), `listMembershipService.ts` (98 lines), and `ListMembershipModal.tsx` (93 lines) are near the 100-line ceiling; extracting hydration and streaming subcomponents preserves strict `<= 100`-line file compliance.

### Known risks

- **File-size creep on already-dense files (`watchlistService.ts`, `listMembershipService.ts`, `ListMembershipModal.tsx`):** *Mitigation:* Extract `watchlistHydrator.ts`, `ListMembershipStreamingSection.tsx`, and `useListMembershipStreaming.ts` before adding new behavior so every file stays cleanly under 100 lines.
- **Stale `isSubscribed` badge if user modifies subscriptions in another tab:** *Mitigation:* `isSubscribed` is always derived live from PostgreSQL on each page/modal fetch rather than cached indefinitely in memory.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and applied:
- **Repository separation & layering (`AGENTS.md`, `folder-structure.md`):** Independent `frontend/`, `backend/`, and `e2e/`; strict `routes → services → data` and `views → components/hooks → services` without circular imports.
- **Code standards (`code-standards.md`, `javascript-typescript.md`):** Every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, max 3 parameters, zero comments, zero blank lines inside functions, guard clauses, named constants, strict `===`/`!==`, zero `any`, immutable updates.
- **Node.js & testing rules (`node.md`, `tests.md`):** Pure `async/await`, centralized `logger`, FIRST-compliant Vitest tests (`>= 80%` coverage) with injectable clock, plus Playwright E2E coverage.

### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every new and modified React component stays `<= 30` lines, uses explicit props (zero `{...props}` spread), keeps HTTP/state in `services/` and `hooks/`, avoids unnecessary `useEffect`/`useMemo`, styles with Tailwind CSS utilities, and includes full WCAG 2.1 Level AA ARIA semantics (`<optgroup>`, `aria-labelledby`, `aria-invalid`, `aria-describedby`, `role="alert"`, `aria-expanded`).
- No deviations from `.agents/skills/react/SKILL.md` are required.

### Relevant and dependent files

#### New files
- `backend/migrations/1764700000000_user-series-watch-streamings.ts`
- `backend/src/types/watchStreaming.ts`
- `backend/src/data/watchStreamingRowMapper.ts`
- `backend/src/data/watchStreamingRepository.ts`
- `backend/src/services/watchStreamingValidation.ts`
- `backend/src/services/watchStreamingValidation.test.ts`
- `backend/src/services/watchStreamingService.ts`
- `backend/src/services/watchStreamingService.test.ts`
- `backend/src/services/watchlistHydrator.ts`
- `backend/src/routes/watchStreamingRoutes.ts`
- `backend/src/routes/watchStreamingRoutes.test.ts`
- `frontend/src/types/watchStreaming.ts`
- `frontend/src/services/watchStreamingApi.ts`
- `frontend/src/services/watchStreamingApi.test.ts`
- `frontend/src/hooks/useSeriesWatchStreamings.ts`
- `frontend/src/components/streaming/watchStreamingUtils.ts`
- `frontend/src/components/streaming/watchStreamingUtils.test.ts`
- `frontend/src/components/streaming/StreamingServiceSelect.tsx`
- `frontend/src/components/streaming/WatchStreamingDateFields.tsx`
- `frontend/src/components/streaming/WatchStreamingBadges.tsx`
- `frontend/src/components/streaming/WatchStreamingBadges.test.tsx`
- `frontend/src/components/streaming/WatchStreamingFilterSelect.tsx`
- `frontend/src/components/lists/ListMembershipStreamingSection.tsx`
- `frontend/src/components/series/SeriesWatchStreamingRow.tsx`
- `frontend/src/components/series/SeriesWatchStreamingModal.tsx`
- `frontend/src/components/series/SeriesWatchStreamingsSection.tsx`
- `frontend/src/components/series/SeriesWatchStreamingsSection.test.tsx`
- `frontend/src/i18n/watchStreamingsEn.ts`
- `frontend/src/i18n/watchStreamingsPtBR.ts`
- `e2e/user-series-watch-streamings.spec.ts`

#### Modified files
- `backend/src/data/testDatabase.ts`
- `backend/src/types/watchlist.ts`
- `backend/src/types/series.ts`
- `backend/src/types/list.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/listSeriesCommit.ts`
- `backend/src/services/listMembershipService.ts`
- `backend/src/services/watchlistService.ts`
- `backend/src/services/watchlistMapper.ts`
- `backend/src/services/listDetailLoader.ts`
- `backend/src/services/seriesService.ts`
- `backend/src/services/seriesProfileMapper.ts`
- `backend/src/routes/listRoutes.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/types/watchlist.ts`
- `frontend/src/types/series.ts`
- `frontend/src/types/list.ts`
- `frontend/src/services/listService.ts`
- `frontend/src/components/lists/ListMembershipModal.tsx`
- `frontend/src/components/watchlist/WatchlistCard.tsx`
- `frontend/src/views/WatchlistView.tsx`
- `frontend/src/views/ListDetailView.tsx`
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`

#### Referenced / dependent existing files
- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `backend/src/services/calendarDate.ts` (from Delivery 2)
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (from Delivery 1)
- `frontend/src/services/subscriptionApi.ts` (from Delivery 2)
