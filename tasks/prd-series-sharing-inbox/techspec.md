# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **Direct Series Sharing and the "Recommended Series" Inbox** (**Delivery 5—final delivery of the User Profiles, Friendships & Sharing Roadmap**), derived from [prd.md](prd.md). It introduces a `series_shares` PostgreSQL table via a reversible `node-pg-migrate` migration storing sender/recipient references (`ON DELETE CASCADE`), an optional trimmed note (`<= 280` chars), read/dismiss timestamps (`read_at`, `dismissed_at`), and server-captured cached TVmaze series metadata (`series_name`, `series_localized_name`, `series_image_url`, `series_genres`, `series_rating`, `series_tvmaze_url`). A partial unique index on `(sender_user_id, recipient_user_id, series_id) WHERE dismissed_at IS NULL` enforces anti-spam deduplication at the database level so re-sharing an already active recommendation updates its note, timestamp, and unread state in place, while allowing fresh recommendations after dismissal.

When creating a recommendation via `POST /api/series-shares`, the backend resolves and snapshots series metadata directly from `TvmazeClient` (preventing client spoofing while guaranteeing inbox reads execute 100% against PostgreSQL with zero TVmaze fan-out), validates every recipient (`1..50`) is an active accepted friend, and registers a transactional `RelationshipCleanupHook` (`deleteMutualSeriesShares`) into Delivery 2's `FriendshipService` so Unfriend and Block atomically purge recommendations in both directions. On the frontend, `/series/:id` gains a **Share with Friends** action opening a modal powered by Delivery 3's reusable **`CircleFriendPicker`** (snapshot semantics), `/shared` completes its two-tab experience with the **Recommended Series** (`Séries indicadas`) tab (live watchlist status, one-click **+ Add to Watchlist** that also marks seen, `All`/`Unread`/friend/title filters, **Mark all as seen**, and **Dismiss**), and the top navigation **Shared with Me** link surfaces a discreet unread badge synced on login, navigation, and actions via `SeriesShareSummaryContext` (zero background polling).

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1765300000000_series-shares.ts` (new):** Reversible migration creating `series_shares` (`id uuid PK`, `sender_user_id`, `recipient_user_id`, `series_id`, cached series metadata columns, `note CHECK (<= 280)`, `read_at`, `dismissed_at`, `shared_at`, `CHECK (sender_user_id <> recipient_user_id)`), partial unique index `idx_series_shares_active_unique ON (sender_user_id, recipient_user_id, series_id) WHERE dismissed_at IS NULL`, and inbox index `idx_series_shares_inbox ON (recipient_user_id, dismissed_at, read_at, shared_at DESC)`.
- **`backend/src/data/testDatabase.ts` (modified):** Adds `series_shares` to `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- **`backend/src/types/seriesShare.ts` (new):** Defines `CreateSeriesShareInput`, `SeriesShareSnapshot`, `SeriesShareInboxItem`, `SeriesShareSummary`, `SeriesShareInboxResponse`, and `CreateSeriesShareResult`.
- **`backend/src/i18n/seriesShareMessages.ts` (new), `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `seriesShares.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/seriesShareQueries.ts` (new), `backend/src/data/seriesShareRowMapper.ts` (new), & `backend/src/data/seriesShareRepository.ts` (new):** Parameterized SQL constants, pure mappers (applying Delivery 1 `canViewField(..., 'friend')` to sender preview and joining recipient's live `watchlist_items` for `viewerInWatchlist`/`viewerStatus`), and PostgreSQL repository implementing `SeriesShareStore` (`upsertActiveShares`, `listActiveInbox`, `getUnreadSummary`, `markAsRead`, `markAllAsRead`, `dismissShare`) plus exported `createSeriesShareCleanupHook(): RelationshipCleanupHook`.
- **`backend/src/services/seriesShareValidation.ts` (new):** Pure validators enforcing positive integer `seriesId`, deduplicated UUID array `recipientUserIds` (`1..50` items), optional trimmed `note` (`<= 280` chars; blank clears to `null`), and UUID `shareId`.
- **`backend/src/services/seriesShareService.ts` (new):** Domain service coordinating `shareSeries` (validating accepted friends via `FriendshipStore`, loading series metadata server-side via `TvmazeClient.getShow` + `resolveLocalizedName` without trusting client titles/URLs, upserting active recommendations atomically), `getSummary`, `listInbox`, `markAsRead`, `markAllAsRead`, and `dismissShare` (enforcing recipient ownership with `404` on foreign share IDs), plus non-PII audit logs.
- **`backend/src/routes/seriesShareRoutes.ts` (new) & `backend/src/registerApiRouters.ts` (modified):** Mounts `requireAuth`-protected `/api/series-shares/summary`, `/api/series-shares/inbox`, `POST /api/series-shares`, `POST /api/series-shares/read-all`, `POST /api/series-shares/:shareId/read`, and `DELETE /api/series-shares/:shareId`, and registers `createSeriesShareCleanupHook()` in `FriendshipService`'s `cleanupHooks`.

#### Frontend (`frontend/`)

- **`frontend/src/types/seriesShare.ts` (new):** Frontend DTO contracts mirroring backend series share, inbox item, and unread summary shapes.
- **`frontend/src/services/seriesShareApi.ts` (new):** HTTP client encapsulating `getSeriesShareSummary`, `listSeriesShareInbox`, `createSeriesShares`, `markSeriesShareRead`, `markAllSeriesSharesRead`, and `dismissSeriesShare` via `apiRequest`.
- **`frontend/src/i18n/seriesShareEn.ts`, `frontend/src/i18n/seriesSharePtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` localization for **Share with Friends**, share modal (including zero-friends guidance to `/friends`), **Recommended Series** tab, unread badges (with accessible `aria-label` counts), filters, quick-add confirmation, and validation errors.
- **`frontend/src/hooks/seriesShareSummaryContextValue.ts` (new), `frontend/src/hooks/SeriesShareSummaryContext.tsx` (new), `frontend/src/hooks/useSeriesShareSummary.ts` (new):** Lightweight context fetching `GET /api/series-shares/summary` on login and route navigation (zero background polling intervals) and exposing `refreshUnreadCount()` for immediate badge updates after mark-seen, mark-all-seen, dismiss, add-to-watchlist, or unfriend/block actions.
- **`frontend/src/hooks/useSeriesShareInbox.ts` (new):** Custom hook managing inbox loading, `All`/`Unread` toggle, friend dropdown filter, series title search, `markRead`, `markAllRead`, `dismiss`, and `addToWatchlistAndMarkRead` (adds series to `want_to_watch` via existing `watchlistService` + marks share as seen + refreshes badge).
- **`frontend/src/components/series/ShareSeriesModal.tsx` (new):** Accessible modal launched from `/series/:id` displaying compact series preview, empty-friends guidance CTA to `/friends` when the user has 0 friends, Delivery 3's **`CircleFriendPicker`** (snapshot semantics), optional note textarea (`0/280` counter), and **Send Recommendation** submit with localized confirmation toast.
- **`frontend/src/components/shared/RecommendedSeriesCard.tsx` (new) & `frontend/src/components/shared/RecommendedSeriesPanel.tsx` (new):** **Recommended Series** tab panel for `/shared` with `All`/`Unread` toggle, friend dropdown, series search, **Mark all as seen** button, and cards showing poster, series link, genres/rating, sender preview + link to `/u/:username`, optional note block, unread accent/dot + "New" pill, **+ Add to Watchlist** (or *"In your Watchlist"* pill), **Mark as seen**, and **Dismiss**.
- **`frontend/src/components/series/SeriesHeader.tsx`, `frontend/src/views/SeriesProfileView.tsx`, `frontend/src/components/shared/SharedTabBar.tsx`, `frontend/src/views/SharedWithMeView.tsx`, `frontend/src/components/layout/Header.tsx`, `frontend/src/App.tsx` (modified):** Adds **Share with Friends** button on `/series/:id`, enables the **Recommended Series** tab (with inline unread count pill) inside `SharedWithMeView`, wraps `AppRoutes` in `SeriesShareSummaryProvider`, and displays the discreet unread badge on **Shared with Me** in `Header.tsx`.

#### E2E (`e2e/`)

- **`e2e/user-series-sharing-inbox.spec.ts` (new):** Playwright suite covering `/series/:id` share via circle snapshot + note + deduplication upsert, header unread badge & `/shared` **Recommended Series** tab filters + **Mark all as seen**, one-click **+ Add to Watchlist** (auto-marking seen & decrementing badge) + **Dismiss** + foreign `404`, automatic cleanup on Unfriend/Block, and bilingual responsive layout.

**High-level data flow:**

1. **Direct Series Share:** User A opens `/series/:id`, clicks **Share with Friends**, picks recipients via `CircleFriendPicker` (snapshot expansion) + optional note → `POST /api/series-shares` → `SeriesShareService` validates `1..50` accepted friends, snapshots catalog metadata via `TvmazeClient`, upserts active recommendations in `series_shares` → returns `201` with created/updated count.
2. **Unread Badge & Inbox Read (Zero TVmaze Calls):** User B signs in or navigates → `GET /api/series-shares/summary` populates the discreet **Shared with Me** badge → User B opens `/shared` -> **Recommended Series** → `GET /api/series-shares/inbox` reads cached series metadata directly from `series_shares` joined with `users`, `user_profiles`, and User B's `watchlist_items` (0 TVmaze requests).
3. **Act on Recommendation & Cleanup:** User B clicks **+ Add to Watchlist** → calls existing `PUT /api/watchlist/:seriesId` (`want_to_watch`) + `POST /api/series-shares/:shareId/read` → updates card pill and decrements header badge immediately via `SeriesShareSummaryContext`. Unfriend/Block invokes `deleteMutualSeriesShares` atomically inside Delivery 2's transaction.

## Implementation design

### Primary interfaces

```ts
export type SeriesShareStore = {
  upsertActiveShares(input: UpsertSeriesSharesRecord): Promise<number>;
  listActiveInbox(recipientUserId: string): Promise<StoredSeriesShareInboxRow[]>;
  getUnreadSummary(recipientUserId: string): Promise<SeriesShareSummary>;
  markAsRead(recipientUserId: string, shareId: string): Promise<boolean>;
  markAllAsRead(recipientUserId: string): Promise<number>;
  dismissShare(recipientUserId: string, shareId: string): Promise<boolean>;
};
```

```ts
export class SeriesShareService {
  shareSeries(senderUserId: string, input: CreateSeriesShareInput, locale: Locale): Promise<CreateSeriesShareResult>;
  getSummary(recipientUserId: string): Promise<SeriesShareSummary>;
  listInbox(recipientUserId: string): Promise<SeriesShareInboxResponse>;
  markAsRead(recipientUserId: string, rawShareId: string): Promise<void>;
  markAllAsRead(recipientUserId: string): Promise<{ updatedCount: number }>;
  dismissShare(recipientUserId: string, rawShareId: string): Promise<void>;
}
```

### Data models

#### PostgreSQL schema (`1765300000000_series-shares.ts`)

| Table | Key columns & constraints | Description |
| ----- | ------------------------- | ----------- |
| `series_shares` | `id uuid PK`, `sender_user_id uuid FK→users CASCADE`, `recipient_user_id uuid FK→users CASCADE`, `series_id int`, cached series columns (`series_name`, `series_localized_name`, `series_image_url`, `series_genres jsonb`, `series_rating double precision`, `series_tvmaze_url`), `note text CHECK (<= 280)`, `read_at timestamptz`, `dismissed_at timestamptz`, `shared_at timestamptz`, `CHECK (sender_user_id <> recipient_user_id)`, partial `UNIQUE (sender_user_id, recipient_user_id, series_id) WHERE dismissed_at IS NULL` | One-way friend series recommendations with cached catalog snapshot and anti-spam active deduplication. |

```sql
CREATE TABLE series_shares (
  id uuid PRIMARY KEY,
  sender_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  series_id integer NOT NULL CHECK (series_id > 0),
  series_name text NOT NULL,
  series_localized_name text,
  series_image_url text,
  series_genres jsonb NOT NULL DEFAULT '[]'::jsonb,
  series_rating double precision,
  series_tvmaze_url text NOT NULL,
  note text CHECK (note IS NULL OR char_length(note) <= 280),
  read_at timestamptz,
  dismissed_at timestamptz,
  shared_at timestamptz NOT NULL DEFAULT NOW(),
  CHECK (sender_user_id <> recipient_user_id)
);
CREATE UNIQUE INDEX idx_series_shares_active_unique
  ON series_shares (sender_user_id, recipient_user_id, series_id)
  WHERE dismissed_at IS NULL;
CREATE INDEX idx_series_shares_inbox
  ON series_shares (recipient_user_id, dismissed_at, read_at, shared_at DESC);
```

#### `SeriesShareInboxItem` - inbox recommendation card payload

| Field | Type | Required | Description |
| ----- | ---- | -------- | ----------- |
| `id` | `string` | yes | Recommendation UUID. |
| `series` | `{ id, name, localizedName, imageUrl, genres, rating, tvmazeUrl }` | yes | Cached catalog snapshot captured server-side at share time. |
| `sender` | `FriendUserPreview` | yes | Privacy-filtered sender preview (`userId`, `username`, `displayName`, `avatarColor`). Never exposes sender's circle metadata or email. |
| `note` | `string \| null` | yes | Optional trimmed sender note (`<= 280` chars). |
| `isRead` | `boolean` | yes | `true` when `read_at !== null`; `false` when unread. |
| `sharedAt` | `string` | yes | ISO-8601 timestamp of initial share or latest upsert re-share. |
| `viewerInWatchlist` | `boolean` | yes | Live check against recipient's `watchlist_items`. |
| `viewerStatus` | `WatchStatus \| null` | yes | Recipient's live watch status (`null` if not in watchlist). |

```text
{
  "id": "f1a2b3c4-1111-4222-8333-444455556666",
  "series": {
    "id": 169,
    "name": "Breaking Bad",
    "localizedName": null,
    "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/0/2400.jpg",
    "genres": ["Drama", "Crime", "Thriller"],
    "rating": 9.2,
    "tvmazeUrl": "https://www.tvmaze.com/shows/169/breaking-bad"
  },
  "sender": {
    "userId": "u-alice",
    "username": "alice",
    "displayName": "Alice Silva",
    "avatarColor": "violet"
  },
  "note": "You have to watch this one — season 4 is unreal!",
  "isRead": false,
  "sharedAt": "2026-12-12T18:10:00.000Z",
  "viewerInWatchlist": false,
  "viewerStatus": null
}
```

#### `SeriesShareSummary` and `ApiErrorResponse`

| Contract / Error | Details |
| ---------------- | ------- |
| `SeriesShareSummary` | `{ unreadCount: number }` |
| `400 seriesShares.invalidSeriesId` | `seriesId` is not a positive integer. |
| `400 seriesShares.invalidRecipients` | `recipientUserIds` is empty, not an array of valid UUIDs, or exceeds 50 recipients. |
| `400 seriesShares.recipientMustBeFriend` | One or more recipients are self, inactive, blocked, pending, or not accepted friends. |
| `400 seriesShares.noteTooLong` | Optional note is non-string or exceeds 280 characters. |
| `400 seriesShares.invalidShareId` | `shareId` is not a valid UUID. |
| `404 seriesShares.notFound` | Share does not exist, is already dismissed, or does not belong to the authenticated recipient. |
| `404 series.notFound` | Referenced TVmaze `seriesId` does not exist. |

### API endpoints

#### Overview

| Method | Route | Description |
| ------ | ----- | ----------- |
| `GET` | `/api/series-shares/summary` | Return `{ unreadCount }` for the authenticated user's **Shared with Me** header badge. |
| `GET` | `/api/series-shares/inbox` | List active (non-dismissed) incoming recommendations newest-first with live recipient watchlist flags (0 TVmaze calls). |
| `POST` | `/api/series-shares` | Recommend a series to `1..50` accepted friends with an optional note (upserting active duplicates cleanly). |
| `POST` | `/api/series-shares/:shareId/read` | Mark a single incoming recommendation as seen (`read_at = NOW()`). |
| `POST` | `/api/series-shares/read-all` | Mark all unread incoming recommendations for the authenticated user as seen. |
| `DELETE` | `/api/series-shares/:shareId` | Dismiss an incoming recommendation (`dismissed_at = NOW()`) so it disappears permanently from inbox. |

> All endpoints require `requireAuth` (`401`). All recipient mutations strictly filter by `recipient_user_id = req.auth.user.id` and return `404 seriesShares.notFound` on foreign share IDs.

---

#### `POST /api/series-shares`

Validates `seriesId`, `recipientUserIds` (`1..50` accepted active friends), and optional `note` (`<= 280`), resolves series metadata from `TvmazeClient`, and performs transactional upsert using `ON CONFLICT (sender_user_id, recipient_user_id, series_id) WHERE dismissed_at IS NULL DO UPDATE SET note = EXCLUDED.note, read_at = NULL, shared_at = NOW(), ...`.

**Body**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `seriesId` | `number` | `-` | Required positive integer. |
| `recipientUserIds` | `string[]` | `-` | Required non-empty array of `1..50` unique UUIDs; every user must be an active accepted friend. |
| `note` | `string \| null` | `null` | Optional trimmed string, max 280 chars; empty string clears to `null`. |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `201` | `{ deliveredCount: number }` | Recommendations persisted/updated atomically for all validated recipients. |
| `400` | `ApiErrorResponse` | Invalid seriesId, empty/>50 recipients, non-friend recipient, or note > 280 chars. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Series not found in TVmaze (`series.notFound`). |

---

#### `GET /api/series-shares/summary` and `GET /api/series-shares/inbox`

- `GET /api/series-shares/summary`: Returns `200 { unreadCount: number }` counting active non-dismissed unread rows from active senders.
- `GET /api/series-shares/inbox`: Returns `200 { items: SeriesShareInboxItem[], unreadCount: number }` ordered by `shared_at DESC` directly from PostgreSQL (zero external TVmaze calls).

---

#### `POST /api/series-shares/:shareId/read`, `POST /api/series-shares/read-all`, and `DELETE /api/series-shares/:shareId`

- `POST .../read`: Sets `read_at = COALESCE(read_at, NOW())` for caller's active share; returns `200 { status: 'read' }` or `404 seriesShares.notFound`.
- `POST .../read-all`: Marks all active unread shares for caller as read; returns `200 { updatedCount: number }`.
- `DELETE .../:shareId`: Sets `dismissed_at = NOW()` (and `read_at = COALESCE(read_at, NOW())`) for caller's active share; returns `204 No Content` or `404 seriesShares.notFound`.

---

## Integration points

- **Delivery 2 (`prd-user-friendships`):** `registerApiRouters.ts` registers `createSeriesShareCleanupHook()` in `FriendshipService`'s `cleanupHooks` so Unfriend and Block atomically delete all `series_shares` between both users in either direction.
- **Delivery 3 (`prd-friend-circles`):** `ShareSeriesModal` embeds `CircleFriendPicker` directly (snapshot semantics, zero circle metadata sent to backend or recipients).
- **Delivery 4 (`prd-shared-lists`):** `SharedWithMeView` + `SharedTabBar` host **Recommended Series** alongside **Lists** inside `/shared`.
- **Existing Series & Watchlist (`TvmazeClient`, `SeriesProfileView`, `watchlistService`):** `SeriesShareService` reuses `TvmazeClient` at write time only; inbox quick-add reuses existing `PUT /api/watchlist/:seriesId` (`want_to_watch`).

## Testing approach

Target coverage: **≥ 80%** across statements, branches, functions, and lines in both `backend/` and `frontend/`.

### Unit tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| UT-01 | `seriesShareValidation` validates positive `seriesId`, `1..50` deduplicated UUID recipients, optional `<= 280` note, and `shareId` | AC-01 | Accepts valid payloads; rejects 0 recipients, >50 recipients, malformed UUIDs, invalid seriesId, and notes >280 chars with localized keys. |
| UT-02 | `SeriesShareService` enforces friend-only recipients, server-side TVmaze snapshot capture, recipient-only `404` mutations, and cleanup hook contract | AC-01, AC-02, AC-04 | Rejects self/non-friend/pending/blocked recipients without partial writes; captures snapshot from `TvmazeClient`; returns `404` on foreign mark-read/dismiss. |
| UT-03 | `seriesShareApi` sends authenticated requests with locale and normalizes error envelopes | AC-01, AC-03, AC-04 | Calls summary, inbox, share, read, read-all, and dismiss endpoints with proper HTTP verbs and `lang`, propagating `ApiClientError`. |
| UT-04 | `SeriesShareSummaryContext` & `Header` display unread badge on login/navigation and refresh immediately without background polling | AC-03, AC-04, AC-06 | Displays accessible unread count on **Shared with Me**, hides when `0` or unauthenticated, updates on `refreshUnreadCount()`, and creates zero `setInterval` timers. |
| UT-05 | `ShareSeriesModal`, `RecommendedSeriesPanel`, and `SharedWithMeView` component tests | AC-01, AC-03, AC-04, AC-06 | Validates 0-friends empty state, embedded `CircleFriendPicker`, `0/280` note counter, `All`/`Unread`/friend/title filters, **+ Add to Watchlist** auto-mark-seen, **Mark all as seen**, **Dismiss**, and `en`/`pt-BR` copy. |

### Integration tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| IT-01 | Reversible migration `1765300000000_series-shares` constraints, partial unique index, and rollback | AC-01, AC-02 | Enforces `sender <> recipient`, `note <= 280`, partial unique index on active shares while allowing re-insert after `dismissed_at IS NOT NULL`; `down` drops table cleanly; re-`up` succeeds. |
| IT-02 | `POST /api/series-shares` validation, friend-only check, server snapshot capture, and active upsert deduplication | AC-01, AC-02 | Creates recommendations with cached series metadata; rejects non-friends (`400`) and anonymous (`401`); re-sharing same series to same friend updates note/timestamp and resets unread without duplicate rows. |
| IT-03 | Inbox read (0 TVmaze calls), unread summary, mark-read, read-all, dismiss, foreign `404`, and Unfriend/Block cleanup | AC-03, AC-04, AC-05 | Inbox reads directly from DB with live `viewerInWatchlist`; mark-read/read-all/dismiss decrement `unreadCount`; foreign mutations return `404`; Unfriend/Block deletes mutual `series_shares` atomically and clears unread badge. |

### E2E tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| E2E-01 | Share series from `/series/:id` via circle snapshot + note, and re-share deduplication | AC-01, AC-02 | User A shares series via `"English Class"` circle with note; User B & C receive card without circle leakage; re-sharing updates note in place without duplicates. |
| E2E-02 | Header unread badge, `/shared` Recommended Series filters, **Mark all as seen**, **+ Add to Watchlist**, and **Dismiss** | AC-03, AC-04 | User B sees badge `2`, filters by `Unread`/friend/title, clicks **+ Add to Watchlist** (series added + marked seen + badge decrements), clicks **Dismiss** (removed permanently), and clicks **Mark all as seen** (badge removed). |
| E2E-03 | Automatic cleanup of recommendations and unread badge on Unfriend/Block | AC-05 | Unfriending or blocking removes recommendations in both directions and resets unread badge immediately. |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) Share modal and `/shared` two-tab hub | AC-06 | Zero horizontal overflow and 100% localized UI across both viewports and locales. |

## Development sequencing

### Build order

1. **Database migration & test DB reset:** Create `1765300000000_series-shares.ts`, update `testDatabase.ts`, and verify `IT-01`.
2. **Backend types, i18n, and validation:** Create `types/seriesShare.ts`, `i18n/seriesShareMessages.ts` (+ `messageKey.ts`/`enMessages.ts`/`ptBrMessages.ts`), and `seriesShareValidation.ts` (`UT-01`).
3. **Backend repository, cleanup hook, service, and routes:** Create `seriesShareQueries.ts`, `seriesShareRowMapper.ts`, `seriesShareRepository.ts` (`createSeriesShareCleanupHook`), `seriesShareService.ts`, `seriesShareRoutes.ts`, wire in `registerApiRouters.ts`, and verify `UT-02`, `IT-02`, `IT-03`.
4. **Frontend types, API client, i18n, unread summary context, and hooks:** Create `types/seriesShare.ts`, `services/seriesShareApi.ts`, `i18n/seriesShareEn.ts` & `PtBR.ts`, `SeriesShareSummaryContext.tsx` + `useSeriesShareSummary.ts`, `useSeriesShareInbox.ts`, and update `Header.tsx` badge (`UT-03`, `UT-04`).
5. **Frontend UI (`ShareSeriesModal`, `RecommendedSeriesPanel`, `/series/:id` & `/shared` wiring):** Create `ShareSeriesModal`, `RecommendedSeriesCard`, `RecommendedSeriesPanel`, wire into `SeriesHeader`, `SeriesProfileView`, `SharedTabBar`, `SharedWithMeView`, and `App.tsx`, and verify `UT-05`, lint, typecheck, and build.
6. **Playwright E2E tests & full regression:** Create `e2e/user-series-sharing-inbox.spec.ts` (`E2E-01`–`E2E-04`) and run full backend, frontend, and Playwright suites.

### Technical dependencies

- Deliveries 1–4 implemented and migrated (`user_profiles`, `user_friendships`, `user_blocks`, `friend_circles`, `CircleFriendPicker`, `/shared` hub).
- Existing `TvmazeClient` and `watchlist_items` table.

## Monitoring and observability

- Reuse centralized JSON `logger` without logging personal `note` text or emails:
  - `logger.info('Series recommendations delivered', { senderId, seriesId, deliveredCount })`
  - `logger.info('Series recommendation dismissed', { recipientId, shareId })`
- `errorMiddleware` logs `4xx` as `warn` and `5xx` as `error`.

## Technical considerations

### Key decisions

- **Server-side series snapshot capture via `TvmazeClient`:** Prevents client spoofing of series titles/posters/URLs while keeping inbox queries 100% PostgreSQL-backed with zero external TVmaze fan-out on page load.
- **Partial unique index (`WHERE dismissed_at IS NULL`) with atomic upsert:** Eliminates inbox spam on repeated shares while allowing a fresh recommendation if the recipient previously dismissed it.
- **Navigation- and action-triggered unread badge (`SeriesShareSummaryContext`, no polling):** Matches Delivery 2's lightweight design with zero background `setInterval` timers.
- **One-click **+ Add to Watchlist** auto-marks seen:** Matches US4/AC-04 so acting on a recommendation keeps the inbox and unread badge tidy in one gesture.

### Known risks

- **TVmaze unavailable at share creation time:** Mitigated by `TvmazeClient` cache (already warm whenever the user just opened `/series/:id`); if truly uncached and upstream fails, returns clean localized `502`/`504` via existing `errorMiddleware`.
- **Concurrent unfriend during share submission:** Mitigated because `SeriesShareService` verifies live accepted friends right before upsert, and any subsequent unfriend/block immediately purges `series_shares` via `createSeriesShareCleanupHook()`.

### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`): ≤ 100 lines/file, ≤ 30 lines/function/component, ≤ 3 parameters, zero blank lines inside functions, zero unnecessary comments, zero `any`, unidirectional module layers, reversible migrations, and ≥ 80% test coverage.

### Skill compliance

- **`.agents/skills/react/SKILL.md`:** Applicable to all new/modified frontend files (`ShareSeriesModal`, `RecommendedSeriesCard`, `RecommendedSeriesPanel`, `SeriesShareSummaryContext`, `useSeriesShareInbox`, `SeriesHeader`, `SeriesProfileView`, `SharedTabBar`, `SharedWithMeView`, `Header`, `App`).

### Relevant and dependent files

#### Existing files modified
- `backend/src/data/testDatabase.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/components/series/SeriesHeader.tsx`
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/components/shared/SharedTabBar.tsx`
- `frontend/src/views/SharedWithMeView.tsx`
- `frontend/src/views/SharedWithMeView.test.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/layoutAndCommon.test.tsx`
- `frontend/src/App.tsx`

#### New files
- `backend/migrations/1765300000000_series-shares.ts`
- `backend/src/types/seriesShare.ts`
- `backend/src/i18n/seriesShareMessages.ts`
- `backend/src/data/seriesShareQueries.ts`
- `backend/src/data/seriesShareRowMapper.ts`
- `backend/src/data/seriesShareRepository.ts`
- `backend/src/data/migrationSeriesShares.test.ts`
- `backend/src/services/seriesShareValidation.ts`
- `backend/src/services/seriesShareValidation.test.ts`
- `backend/src/services/seriesShareService.ts`
- `backend/src/services/seriesShareService.test.ts`
- `backend/src/routes/seriesShareRoutes.ts`
- `backend/src/routes/seriesShareRoutes.test.ts`
- `frontend/src/types/seriesShare.ts`
- `frontend/src/services/seriesShareApi.ts`
- `frontend/src/services/seriesShareApi.test.ts`
- `frontend/src/i18n/seriesShareEn.ts`
- `frontend/src/i18n/seriesSharePtBR.ts`
- `frontend/src/hooks/seriesShareSummaryContextValue.ts`
- `frontend/src/hooks/SeriesShareSummaryContext.tsx`
- `frontend/src/hooks/useSeriesShareSummary.ts`
- `frontend/src/hooks/useSeriesShareInbox.ts`
- `frontend/src/components/series/ShareSeriesModal.tsx`
- `frontend/src/components/series/ShareSeriesModal.test.tsx`
- `frontend/src/components/shared/RecommendedSeriesCard.tsx`
- `frontend/src/components/shared/RecommendedSeriesPanel.tsx`
- `e2e/user-series-sharing-inbox.spec.ts`
