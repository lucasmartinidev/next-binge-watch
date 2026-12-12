# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **Per-List Visibility Controls and Read-Only List Sharing** (**Delivery 4 of the User Profiles, Friendships & Sharing Roadmap**), derived from [prd.md](prd.md). It extends `user_lists` via a reversible `node-pg-migrate` migration with a `visibility` column (`'private' | 'selected' | 'friends' | 'public'`, defaulting to `'private'` for all existing and newly created primary and custom lists) and introduces a `list_shares` table storing explicit `(list_id, shared_with_user_id)` direct-share recipients for `'selected'` lists. Switching a list away from `'selected'` atomically deletes its `list_shares` rows, and Delivery 4 registers a transactional `RelationshipCleanupHook` (`deleteMutualListShares`) into Delivery 2's `FriendshipService` so unfriending or blocking atomically revokes direct shares in both directions within the same database transaction.

Non-owner list access requires an authenticated active session (`401` anonymous) and returns `404 Not Found` for all denied, inactive, nonexistent, or blocked cases to prevent list UUID probing. Shared series list views use a dedicated read-only projection (`SharedSeriesListItem`) that pairs catalog metadata with the owner's watch status and episode progress (reusing cached TVmaze episode counts with graceful `ownerTotalEpisodes: null` degradation when TVmaze is unavailable) and the viewer's own watchlist state—strictly omitting the owner's other lists and personal `watchStreamings`. On `/u/:username`, a dedicated `GET /api/profiles/:username/lists` endpoint populates the **Lists** section cleanly without coupling `UserProfileService` to list queries, while the new protected **Shared with Me** (`/shared`) hub introduces its **Lists** tab (structured cleanly for Delivery 5's **Recommended Series** tab), and owners configure sharing via Delivery 3's reusable **`CircleFriendPicker`** with snapshot semantics.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1765200000000_shared-lists.ts` (new):** Reversible migration adding `visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','selected','friends','public'))` to `user_lists` and creating `list_shares` (`list_id uuid FK→user_lists CASCADE`, `shared_with_user_id uuid FK→users CASCADE`, `shared_at timestamptz`, composite PK `(list_id, shared_with_user_id)`, index on `(shared_with_user_id, shared_at DESC)`).
- **`backend/src/data/testDatabase.ts` (modified):** Adds `list_shares` to `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- **`backend/src/types/list.ts` (modified) & `backend/src/types/sharedList.ts` (new):** Adds `ListVisibility` (`'private' | 'selected' | 'friends' | 'public'`), `visibility` and `sharedWithCount` to `UserListSummary`, and defines `SharedListRecipient`, `ListSharingConfig`, `UpdateListSharingInput`, `ProfileVisibleListItem`, `SharedWithMeListItem`, `SharedSeriesListItem`, `SharedPersonListItem`, and `SharedListDetailResponse`.
- **`backend/src/i18n/sharedListMessages.ts` (new), `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `sharedLists.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/userListMapper.ts` & `backend/src/data/userListRepository.ts` (modified):** Maps `visibility` and `shared_with_count` in `LIST_WITH_COUNTS_SELECT` and `StoredUserList`.
- **`backend/src/data/listShareQueries.ts` (new), `backend/src/data/listShareRowMapper.ts` (new), & `backend/src/data/listShareRepository.ts` (new):** Parameterized SQL queries, pure mappers, and PostgreSQL repository implementing `ListShareStore` (`getSharingConfig`, `updateSharingTransactional`, `listAuthorizedForProfile`, `listDirectlySharedWithUser`, `findAuthorizedListByOwnerAndId`, `leaveDirectShare`, `loadSharedSeriesBaseRows`, `loadSharedPeopleBaseRows`) plus exported `createListShareCleanupHook(): RelationshipCleanupHook`.
- **`backend/src/services/sharedListValidation.ts` (new):** Pure validators for `visibility` enum, deduplicated UUID `recipientUserIds` array, and UUID/listId params.
- **`backend/src/services/sharedListProjection.ts` (new):** Dedicated non-owner projection builder combining owner series/person rows, owner `watched_episodes` counts, cached TVmaze episode counts (gracefully catching TVmaze failures and yielding `ownerTotalEpisodes: null`, `ownerProgressPercent: null`), and viewer's own `watchlist_items` / `custom_list_people` status—explicitly omitting owner `lists` and `watchStreamings`.
- **`backend/src/services/sharedListService.ts` (new):** Domain service orchestrating `getListSharing`, `updateListSharing` (validating accepted friends via `FriendshipStore` when `visibility === 'selected'`, clearing `list_shares` when switching away from `'selected'`), `listProfileVisibleLists`, `getSharedListDetail`, `listSharedWithMe`, and `leaveSharedList`.
- **`backend/src/routes/sharedListRoutes.ts` (new) & `backend/src/registerApiRouters.ts` (modified):** Mounts `requireAuth`-protected `/api/lists/:listId/sharing`, `/api/profiles/:username/lists`, `/api/profiles/:username/lists/:listId`, `/api/shared/lists`, and `DELETE /api/shared/lists/:listId`, and registers `createListShareCleanupHook()` into `FriendshipService`'s `cleanupHooks`.

#### Frontend (`frontend/`)

- **`frontend/src/types/list.ts` (modified) & `frontend/src/types/sharedList.ts` (new):** Mirrors backend `visibility`, `sharedWithCount`, and shared list DTOs.
- **`frontend/src/services/sharedListApi.ts` (new):** HTTP client encapsulating all list-sharing, profile-lists, shared-list detail, and `/api/shared/lists` calls via `apiRequest`.
- **`frontend/src/i18n/sharedListEn.ts`, `frontend/src/i18n/sharedListPtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` localization for visibility modes, share modal, copy-link confirmation, profile lists section, read-only banner, owner progress pills, quick-add actions, and `/shared` hub.
- **`frontend/src/hooks/useListSharing.ts`, `frontend/src/hooks/useProfileLists.ts`, `frontend/src/hooks/useSharedListDetail.ts`, `frontend/src/hooks/useSharedWithMeLists.ts` (new):** Custom hooks encapsulating share-config loading/saving, profile visible lists fetch, read-only detail + quick-add watchlist sync, and `/shared` Lists filtering + leave-share mutation.
- **`frontend/src/components/lists/ListVisibilityBadge.tsx` (new) & `frontend/src/components/lists/ListShareModal.tsx` (new):** Compact visibility badge (`Private` / `Selected (N)` / `Friends` / `Public`) and accessible Share & Visibility modal embedding Delivery 3's **`CircleFriendPicker`** when `Selected friends` is active, plus a **Copy link** button (`/u/:username/lists/:listId`) with `aria-live="polite"` feedback.
- **`frontend/src/components/profile/ProfileListsSection.tsx` (new):** Renders authorized lists on `/u/:username` (with visibility badges + quick **Manage Sharing** button for owner, or clickable read-only cards linking to `/u/:username/lists/:listId` for non-owners).
- **`frontend/src/components/shared/SharedTabBar.tsx` (new) & `frontend/src/components/shared/SharedListsPanel.tsx` (new):** Tab shell for `/shared` (starting with **Lists** tab, architected for Delivery 5's **Recommended Series** tab) with **Filter by friend** dropdown, name search, owner preview, and **Leave share** confirmation (`ConfirmDialog`).
- **`frontend/src/components/shared/SharedSeriesCard.tsx` (new) & `frontend/src/components/shared/SharedPersonCard.tsx` (new):** Read-only list item cards displaying catalog metadata, owner watch status & progress pill (gracefully handling `ownerTotalEpisodes: null`), and quick **+ Add to Watchlist** / **Save to My Lists** actions for the viewer.
- **`frontend/src/views/SharedWithMeView.tsx` (new), `frontend/src/views/SharedListDetailView.tsx` (new), `frontend/src/views/WatchlistView.tsx`, `frontend/src/views/ListDetailView.tsx`, `frontend/src/views/UserProfileView.tsx`, `frontend/src/components/layout/Header.tsx`, `frontend/src/App.tsx` (modified):** Registers protected `/shared` and `/u/:username/lists/:listId` routes, adds **Shared with Me** nav link in `Header`, mounts `ListVisibilityBadge` + **Share & Visibility** triggers on `/watchlist`, `/watchlist/:listId`, and own `/u/:username`, and mounts `ProfileListsSection` in `UserProfileView`.

#### E2E (`e2e/`)

- **`e2e/user-shared-lists.spec.ts` (new):** Playwright suite verifying privacy-first defaults on primary/custom lists, `Selected friends` with circle snapshot semantics, cross-user visibility filtering on `/u/:username` (`401`/`404` checks), read-only `/u/:username/lists/:listId` with owner progress + zero `watchStreamings`/other-lists leakage + quick-add, `/shared` Lists filtering & leave-share, automatic revocation on Unfriend/Block, and bilingual responsive layout.

**High-level data flow:**

1. **Configure Visibility & Selected Recipients:** Owner opens `ListShareModal` → chooses `selected`, picks friends via `CircleFriendPicker` (snapshot expansion) → `PUT /api/lists/:listId/sharing` → `SharedListService` validates all recipients are active accepted friends → transactionally updates `user_lists.visibility` and replaces `list_shares`.
2. **Browse Profile Lists & Read-Only Detail:** Authenticated viewer visits `/u/:username` → `GET /api/profiles/:username/lists` returns only lists authorized under FR7 → viewer clicks a list → `/u/:username/lists/:listId` calls `GET /api/profiles/:username/lists/:listId` → backend validates authorization (or returns `404`), builds minimal `SharedSeriesListItem` / `SharedPersonListItem` projection (with graceful TVmaze fallback), omitting owner's other lists and `watchStreamings`.
3. **Shared with Me & Revocation:** Recipient visits `/shared` (**Lists** tab) → `GET /api/shared/lists` returns directly shared active lists from accepted friends → recipient can filter, open read-only, or **Leave share** (`DELETE /api/shared/lists/:listId`); if either party unfriends or blocks, `deleteMutualListShares` deletes `list_shares` in the same transaction.

## Implementation design

### Primary interfaces

```ts
export type ListShareStore = {
  getSharingConfig(ownerUserId: string, listId: string): Promise<StoredListSharingConfig | null>;
  updateSharingTransactional(input: UpdateListSharingRecord): Promise<StoredListSharingConfig | null>;
  listAuthorizedForProfile(input: ProfileListsQuery): Promise<StoredProfileVisibleList[]>;
  findAuthorizedList(input: AuthorizedListQuery): Promise<StoredAuthorizedList | null>;
  listDirectlySharedWithUser(viewerUserId: string): Promise<StoredSharedWithMeRow[]>;
  leaveDirectShare(viewerUserId: string, listId: string): Promise<boolean>;
  loadSharedSeriesRows(ownerUserId: string, list: StoredAuthorizedList, viewerUserId: string): Promise<StoredSharedSeriesRow[]>;
  loadSharedPeopleRows(ownerUserId: string, listId: string, viewerUserId: string): Promise<StoredSharedPersonRow[]>;
};
```

```ts
export class SharedListService {
  getListSharing(ownerUserId: string, listId: string): Promise<ListSharingConfig>;
  updateListSharing(ownerUserId: string, listId: string, input: UpdateListSharingInput): Promise<ListSharingConfig>;
  listProfileVisibleLists(input: { viewerUserId: string; username: string; locale: Locale }): Promise<ProfileVisibleListItem[]>;
  getSharedListDetail(input: { viewerUserId: string; username: string; listId: string; locale: Locale }): Promise<SharedListDetailResponse>;
  listSharedWithMe(viewerUserId: string, locale: Locale): Promise<SharedWithMeListItem[]>;
  leaveSharedList(viewerUserId: string, listId: string): Promise<void>;
}
```

### Data models

#### PostgreSQL schema (`1765200000000_shared-lists.ts`)

| Table / Change | Key columns & constraints | Description |
| -------------- | ------------------------- | ----------- |
| `user_lists` (altered) | `visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','selected','friends','public'))` | Per-list visibility mode for all primary and custom lists. |
| `list_shares` (new) | `list_id uuid FK→user_lists CASCADE`, `shared_with_user_id uuid FK→users CASCADE`, `shared_at timestamptz`, `PK (list_id, shared_with_user_id)`, index `(shared_with_user_id, shared_at DESC)` | Explicit direct friend recipients for `'selected'` lists. |

```sql
ALTER TABLE user_lists
  ADD COLUMN visibility text NOT NULL DEFAULT 'private'
  CHECK (visibility IN ('private', 'selected', 'friends', 'public'));

CREATE TABLE list_shares (
  list_id uuid NOT NULL REFERENCES user_lists(id) ON DELETE CASCADE,
  shared_with_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shared_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (list_id, shared_with_user_id)
);
CREATE INDEX idx_list_shares_recipient ON list_shares (shared_with_user_id, shared_at DESC);
```

#### `SharedSeriesListItem` - dedicated non-owner read-only series item projection

| Field | Type | Required | Description |
| ----- | ---- | -------- | ----------- |
| `seriesId` | `number` | yes | TVmaze series ID. |
| `name` | `string` | yes | Original series title. |
| `localizedName` | `string \| null` | yes | Localized title when available in cache; otherwise `null`. |
| `imageUrl` | `string \| null` | yes | Cover poster URL. |
| `genres` | `string[]` | yes | Series genres. |
| `rating` | `number \| null` | yes | Catalog rating. |
| `tvmazeUrl` | `string` | yes | Official TVmaze link. |
| `ownerStatus` | `WatchStatus` | yes | Owner's watch status (`want_to_watch` \| `watching` \| `watched`). |
| `ownerWatchedEpisodes` | `number` | yes | Count of episodes marked watched by the owner. |
| `ownerTotalEpisodes` | `number \| null` | yes | Total episodes from TVmaze cache; `null` on graceful degradation when TVmaze is unavailable. |
| `ownerProgressPercent` | `number \| null` | yes | Rounded `0..100` progress percentage; `null` when `ownerTotalEpisodes` is `null` or `0`. |
| `viewerInWatchlist` | `boolean` | yes | Whether this series is already in the viewing user's own watchlist. |
| `viewerStatus` | `WatchStatus \| null` | yes | Viewer's own watch status (`null` if not tracked). |

> **Zero leakage & graceful TVmaze degradation:** Owner's `lists` and `watchStreamings` are **never** queried or serialized on `SharedSeriesListItem`. When TVmaze is unreachable or times out, `ownerTotalEpisodes` and `ownerProgressPercent` degrade cleanly to `null` while returning `ownerStatus` and `ownerWatchedEpisodes` so the list still renders with HTTP `200`.

```text
{
  "seriesId": 169,
  "name": "Breaking Bad",
  "localizedName": null,
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/0/2400.jpg",
  "genres": ["Drama", "Crime", "Thriller"],
  "rating": 9.2,
  "tvmazeUrl": "https://www.tvmaze.com/shows/169/breaking-bad",
  "ownerStatus": "watching",
  "ownerWatchedEpisodes": 37,
  "ownerTotalEpisodes": 62,
  "ownerProgressPercent": 60,
  "viewerInWatchlist": false,
  "viewerStatus": null
}
```

#### `SharedPersonListItem`, `ListSharingConfig`, `ProfileVisibleListItem`, and `SharedWithMeListItem`

| Contract | Fields | Description |
| -------- | ------ | ----------- |
| `SharedPersonListItem` | `personId`, `name`, `imageUrl`, `country`, `tvmazeUrl`, `viewerInCustomLists` (`boolean`) | Read-only person list item omitting owner's other person lists. |
| `ListSharingConfig` | `listId`, `visibility`, `recipients: FriendUserPreview[]` | Current visibility mode and direct friend recipients (owner-only). |
| `ProfileVisibleListItem` | `id`, `isSystem`, `systemKey`, `entityType`, `name`, `description`, `icon`, `color`, `tags`, `itemCount`, `visibility` *(owner only)*, `sharedWithCount` *(owner only)*, `updatedAt` | List card summary rendered on `/u/:username`. Non-owner responses omit `visibility` and `sharedWithCount`. |
| `SharedWithMeListItem` | `listId`, `isSystem`, `systemKey`, `entityType`, `name`, `description`, `icon`, `color`, `itemCount`, `sharedAt`, `owner: FriendUserPreview` | Direct-share card rendered in `/shared` (**Lists** tab). |

#### `ApiErrorResponse` - shared list error codes

| Code | HTTP | MessageKey | Meaning |
| ---- | ---- | ---------- | ------- |
| `UNAUTHORIZED` | `401` | `auth.unauthorized` | Unauthenticated caller. |
| `NOT_FOUND` | `404` | `sharedLists.notFound` | List does not exist, owner is inactive/blocked, or caller lacks access (indistinguishable to prevent probing). |
| `NOT_FOUND` | `404` | `sharedLists.shareNotFound` | Direct share does not exist for caller on `DELETE /api/shared/lists/:listId`. |
| `VALIDATION_ERROR` | `400` | `sharedLists.invalidVisibility` | `visibility` is not `private`, `selected`, `friends`, or `public`. |
| `VALIDATION_ERROR` | `400` | `sharedLists.invalidRecipients` | `recipientUserIds` is not an array of valid UUIDs. |
| `VALIDATION_ERROR` | `400` | `sharedLists.recipientMustBeFriend` | One or more recipients are self, inactive, blocked, pending, or not accepted friends. |

### API endpoints

#### Overview

| Method | Route | Description |
| ------ | ----- | ----------- |
| `GET` | `/api/lists/:listId/sharing` | Retrieve current visibility mode and direct recipients for a list owned by caller. |
| `PUT` | `/api/lists/:listId/sharing` | Update a list's visibility mode and (when `selected`) its explicit friend recipients atomically. |
| `GET` | `/api/profiles/:username/lists` | List all primary and custom lists belonging to `:username` that the authenticated caller is authorized to see. |
| `GET` | `/api/profiles/:username/lists/:listId` | Read-only shared list detail (list header, owner preview, and minimized items with viewer tracking flags). |
| `GET` | `/api/shared/lists` | List all lists currently shared directly (`selected`) with the authenticated user by active accepted friends. |
| `DELETE` | `/api/shared/lists/:listId` | Recipient leaves/hides a directly shared list (deletes only caller's `list_shares` row). |

> All endpoints require `requireAuth` (`401`). Unauthorized or blocked reads on `/api/profiles/:username/lists*` return `404`.

---

#### `GET /api/lists/:listId/sharing` and `PUT /api/lists/:listId/sharing`

Owner-only endpoints managing visibility and direct share recipients for both primary (`want_to_watch`, `watching`, `watched` or UUID) and custom lists.

**Body (`PUT`)**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `visibility` | `'private' \| 'selected' \| 'friends' \| 'public'` | `-` | Required. Valid visibility mode. |
| `recipientUserIds` | `string[]` | `[]` | Required when `visibility === 'selected'` (may be `[]`); ignored and cleared atomically when switching away from `selected`. Every ID must be an active accepted friend. |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ sharing: ListSharingConfig }` | Read or update succeeds. |
| `400` | `ApiErrorResponse` | Invalid visibility, invalid UUID array, or non-friend recipient (`sharedLists.recipientMustBeFriend`). |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | List does not exist or belongs to another user (`lists.notFound`). |

---

#### `GET /api/profiles/:username/lists` and `GET /api/profiles/:username/lists/:listId`

- `GET /api/profiles/:username/lists`: Resolves active target user and viewer relationship; rejects inactive or `blocked_by_target` with `404` (`profile.notFound`), returns `{ lists: [] }` for `blocked_by_me`, returns all lists (with `visibility` and `sharedWithCount`) for `owner`, or returns strictly authorized lists (`public` + `friends` if friend + `selected` if directly shared friend) omitting `visibility`/`sharedWithCount` for non-owners.
- `GET /api/profiles/:username/lists/:listId`: Enforces FR7 authorization (returning `404 sharedLists.notFound` on any denial), returning `{ owner, list, items }` where `items` are strictly `SharedSeriesListItem[]` or `SharedPersonListItem[]`.

---

#### `GET /api/shared/lists` and `DELETE /api/shared/lists/:listId`

- `GET /api/shared/lists`: Returns `{ lists: SharedWithMeListItem[] }` ordered by `shared_at DESC` for all active `selected` lists shared directly with the caller by active accepted friends.
- `DELETE /api/shared/lists/:listId`: Deletes only `(list_id, req.auth.user.id)` from `list_shares` and returns `204 No Content` (or `404 sharedLists.shareNotFound`).

---

## Integration points

- **Delivery 1 (`prd-user-profile-privacy`):** `UserProfileView` mounts `ProfileListsSection` powered by `GET /api/profiles/:username/lists`.
- **Delivery 2 (`prd-user-friendships`):** `registerApiRouters.ts` registers `createListShareCleanupHook()` in `FriendshipService`'s `cleanupHooks` so Unfriend and Block atomically delete `list_shares` between both users; `SharedListService` uses `FriendshipRelationshipResolver` and `FriendshipStore` for authorization.
- **Delivery 3 (`prd-friend-circles`):** `ListShareModal` embeds `CircleFriendPicker` directly when `visibility === 'selected'`, persisting only individual `recipientUserIds` (snapshot semantics).
- **Delivery 5 (`prd-series-sharing-inbox`):** `SharedWithMeView` + `SharedTabBar` establish `/shared` with the **Lists** tab ready for Delivery 5 to add the **Recommended Series** tab and unread badge.
- **TVmaze Cache:** `sharedListProjection` reads cached episode counts from `TvmazeClient` with graceful fallback (`ownerTotalEpisodes: null`) if TVmaze is unavailable.

## Testing approach

Target coverage: **≥ 80%** across statements, branches, functions, and lines in both `backend/` and `frontend/`.

### Unit tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| UT-01 | `sharedListValidation` validates visibility modes and deduplicated recipient UUID arrays | AC-01, AC-02 | Accepts valid modes/UUIDs and rejects invalid visibility values or malformed recipient arrays. |
| UT-02 | `SharedListService` & `sharedListProjection` enforce FR7 authorization, friend-only recipients, `selected` clear on mode switch, zero leakage (`lists`/`watchStreamings` omitted), and TVmaze graceful fallback | AC-01, AC-02, AC-03, AC-04 | Rejects non-friends on `PUT /sharing`; clears `list_shares` when switching from `selected`; denies unauthorized/blocked reads with `404`; omits owner `lists` and `watchStreamings`; returns `ownerTotalEpisodes: null` when TVmaze throws. |
| UT-03 | `sharedListApi` sends authenticated requests with locale and normalizes error envelopes | AC-01, AC-03, AC-05 | Calls all sharing, profile-lists, shared detail, and `/api/shared/lists` endpoints with `lang` and propagates `ApiClientError`. |
| UT-04 | `ListShareModal`, `ProfileListsSection`, `SharedListDetailView`, and `SharedWithMeView` component tests | AC-01, AC-02, AC-04, AC-05, AC-07 | Validates 4 visibility modes, embedded `CircleFriendPicker` snapshot selection, copy-link live region, read-only banner + owner progress pill + quick-add button, `/shared` friend/name filtering + leave-share dialog, and `en`/`pt-BR` copy. |

### Integration tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| IT-01 | Reversible migration `1765200000000_shared-lists` defaults, constraints, and rollback | AC-01 | Existing and new lists default to `visibility = 'private'`; `CHECK` rejects invalid visibility (`23514`); `down` drops `list_shares` and `visibility` cleanly without losing lists; re-`up` succeeds. |
| IT-02 | Owner `GET/PUT /api/lists/:listId/sharing` on primary & custom lists, friend validation, and mode-switch cleanup | AC-01, AC-02 | Persists visibility and `list_shares`; rejects non-friend recipients (`400`); switching `selected -> private` clears `list_shares`; non-owner mutation rejected (`404`). |
| IT-03 | Cross-user `/api/profiles/:username/lists*` authorization matrix and anti-leakage projection | AC-03, AC-04 | Friend sees `selected`+`friends`+`public`; non-friend sees only `public`; anonymous gets `401`; unauthorized/blocked gets `404`; response JSON strictly lacks owner `lists` and `watchStreamings` while exposing `ownerStatus`/`ownerWatchedEpisodes` and `viewerInWatchlist`. |
| IT-04 | `/api/shared/lists`, recipient leave-share, and transactional cleanup on Unfriend/Block | AC-05, AC-06 | Lists directly shared with viewer appear in `/api/shared/lists`; `DELETE /api/shared/lists/:listId` removes only viewer's row; Unfriend/Block deletes mutual `list_shares` atomically and immediately returns `404` on shared detail. |

### E2E tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| E2E-01 | List visibility defaults, `Selected friends` via circle snapshot, and cross-user profile visibility | AC-01, AC-02, AC-03 | Primary/custom lists default `Private`; sharing via `"Family"` circle persists individual recipients unaffected by later circle edits; friend vs non-friend see exact authorized lists on `/u/:username`. |
| E2E-02 | Read-only shared list view, owner progress, quick-add to watchlist, and zero leakage payload check | AC-04 | Viewer opens `/u/:username/lists/:listId`, sees owner status/progress, adds series to own watchlist, sees no edit controls, and raw JSON omits owner `lists` and `watchStreamings`. |
| E2E-03 | `/shared` Lists tab filtering, leave-share, and automatic revocation on Unfriend/Block | AC-05, AC-06 | Recipient filters by friend/name, leaves one share cleanly, and loses access immediately after Unfriend/Block (`404`). |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) sharing modal, shared detail, and `/shared` hub | AC-07 | Zero horizontal overflow and 100% localized UI across both viewports and locales. |

## Development sequencing

### Build order

1. **Database migration & `userListRepository` visibility support:** Create `1765200000000_shared-lists.ts`, update `testDatabase.ts`, `userListMapper.ts`, `userListRepository.ts`, and verify `IT-01`.
2. **Backend shared-list types, i18n, and validation:** Create `types/sharedList.ts`, update `types/list.ts`, add `i18n/sharedListMessages.ts`, and create `sharedListValidation.ts` (`UT-01`).
3. **Backend repository, projection, cleanup hook, service, and routes:** Create `listShareQueries.ts`, `listShareRowMapper.ts`, `listShareRepository.ts` (`createListShareCleanupHook`), `sharedListProjection.ts`, `sharedListService.ts`, `sharedListRoutes.ts`, wire in `registerApiRouters.ts`, and verify `UT-02`, `IT-02`, `IT-03`, `IT-04`.
4. **Frontend types, API client, i18n, and hooks:** Create `types/sharedList.ts`, update `types/list.ts`, create `services/sharedListApi.ts`, `i18n/sharedListEn.ts` & `PtBR.ts`, and hooks (`useListSharing`, `useProfileLists`, `useSharedListDetail`, `useSharedWithMeLists`) (`UT-03`).
5. **Frontend UI (`ListShareModal`, `ProfileListsSection`, `SharedListDetailView`, `SharedWithMeView`):** Build components/views, wire `/shared` and `/u/:username/lists/:listId` in `App.tsx`, add **Shared with Me** link in `Header.tsx`, integrate share controls in `WatchlistView`, `ListDetailView`, and `UserProfileView`, and verify `UT-04`, lint, typecheck, and build.
6. **Playwright E2E tests & full regression:** Create `e2e/user-shared-lists.spec.ts` (`E2E-01`–`E2E-04`) and run full backend, frontend, and Playwright suites.

### Technical dependencies

- Deliveries 1–3 implemented and migrated (`user_profiles`, `user_friendships`, `user_blocks`, `friend_circles`, `CircleFriendPicker`).
- Existing `user_lists`, `watchlist_items`, `watched_episodes`, `custom_list_series`, `custom_list_people` tables.

## Monitoring and observability

- Reuse centralized JSON `logger` without logging private list descriptions or user emails:
  - `logger.info('List sharing updated', { userId, listId, visibility, recipientCount })`
  - `logger.info('Recipient left shared list', { userId, listId })`
- `errorMiddleware` logs `4xx` as `warn` and `5xx` as `error`.

## Technical considerations

### Key decisions

- **Dedicated `GET /api/profiles/:username/lists` endpoint:** Keeps `UserProfileService` cleanly decoupled from list queries while reusing `FriendshipRelationshipResolver` consistently.
- **Dedicated `SharedSeriesListItem` backend projection:** Eliminates any risk of leaking owner `lists` or `watchStreamings` by never selecting or serializing them for non-owners.
- **Graceful TVmaze episode-count degradation (`ownerTotalEpisodes: null`):** Guarantees shared list pages stay fast and resilient even during upstream TVmaze outages.
- **Atomic `list_shares` clearing on visibility switch away from `'selected'`:** Prevents stale direct-share cards from lingering in `/shared`.

### Known risks

- **Owner edits a custom list's visibility while a recipient already has `/u/:username/lists/:listId` open:** Mitigated because every subsequent refresh or API call re-evaluates FR7 server-side and returns `404`.
- **Episode count hydration latency on large shared series lists:** Mitigated by reusing `TvmazeClient`'s in-memory TTL cache with bounded concurrency and graceful `null` fallback.

### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`): ≤ 100 lines/file, ≤ 30 lines/function/component, ≤ 3 parameters, zero blank lines inside functions, zero unnecessary comments, zero `any`, unidirectional module layers, reversible migrations, and ≥ 80% test coverage.

### Skill compliance

- **`.agents/skills/react/SKILL.md`:** Applicable to all new/modified frontend files (`ListShareModal`, `ListVisibilityBadge`, `ProfileListsSection`, `SharedTabBar`, `SharedListsPanel`, `SharedSeriesCard`, `SharedPersonCard`, `SharedWithMeView`, `SharedListDetailView`, `WatchlistView`, `ListDetailView`, `UserProfileView`, `Header`).

### Relevant and dependent files

#### Existing files modified
- `backend/src/data/testDatabase.ts`
- `backend/src/types/list.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/data/userListMapper.ts`
- `backend/src/data/userListRepository.ts`
- `backend/src/services/listResponseMapper.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/types/list.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/views/WatchlistView.tsx`
- `frontend/src/views/ListDetailView.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/App.tsx`

#### New files
- `backend/migrations/1765200000000_shared-lists.ts`
- `backend/src/types/sharedList.ts`
- `backend/src/i18n/sharedListMessages.ts`
- `backend/src/data/listShareQueries.ts`
- `backend/src/data/listShareRowMapper.ts`
- `backend/src/data/listShareRepository.ts`
- `backend/src/data/migrationSharedLists.test.ts`
- `backend/src/services/sharedListValidation.ts`
- `backend/src/services/sharedListValidation.test.ts`
- `backend/src/services/sharedListProjection.ts`
- `backend/src/services/sharedListService.ts`
- `backend/src/services/sharedListService.test.ts`
- `backend/src/routes/sharedListRoutes.ts`
- `backend/src/routes/sharedListRoutes.test.ts`
- `frontend/src/types/sharedList.ts`
- `frontend/src/services/sharedListApi.ts`
- `frontend/src/services/sharedListApi.test.ts`
- `frontend/src/i18n/sharedListEn.ts`
- `frontend/src/i18n/sharedListPtBR.ts`
- `frontend/src/hooks/useListSharing.ts`
- `frontend/src/hooks/useProfileLists.ts`
- `frontend/src/hooks/useSharedListDetail.ts`
- `frontend/src/hooks/useSharedWithMeLists.ts`
- `frontend/src/components/lists/ListVisibilityBadge.tsx`
- `frontend/src/components/lists/ListShareModal.tsx`
- `frontend/src/components/profile/ProfileListsSection.tsx`
- `frontend/src/components/shared/SharedTabBar.tsx`
- `frontend/src/components/shared/SharedListsPanel.tsx`
- `frontend/src/components/shared/SharedSeriesCard.tsx`
- `frontend/src/components/shared/SharedPersonCard.tsx`
- `frontend/src/views/SharedWithMeView.tsx`
- `frontend/src/views/SharedListDetailView.tsx`
- `frontend/src/views/SharedListDetailView.test.tsx`
- `frontend/src/views/SharedWithMeView.test.tsx`
- `e2e/user-shared-lists.spec.ts`
