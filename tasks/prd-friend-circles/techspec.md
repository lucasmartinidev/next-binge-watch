# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **Private Contact Circles** (**Delivery 3 of the User Profiles, Friendships & Sharing Roadmap**), derived from [prd.md](prd.md). It introduces two normalized PostgreSQL tables (`friend_circles` and `friend_circle_members`) via a reversible `node-pg-migrate` migration enforcing per-owner case-insensitive circle name uniqueness (`UNIQUE (user_id, LOWER(name))`), valid 8-color Cyber-Neon palette tokens, non-self membership (`CHECK`), and `ON DELETE CASCADE` foreign keys. All circle endpoints require authentication (`401`) and strict owner-only scoping (`user_id = req.auth.user.id`), returning `404 Not Found` for any foreign circle UUID so circle names, colors, and memberships remain **100% private** to the owner.

To keep circle memberships synchronized with friendship state, Delivery 3 registers a transactional `RelationshipCleanupHook` (`deleteMutualCircleMemberships`) into Delivery 2's `FriendshipService` so unfriending or blocking atomically removes mutual circle memberships in both directions within the same database transaction. On the frontend, Delivery 3 adds the **Circles** (`Círculos`) tab and circle filter chips + quick circle-assignment modal inside `/friends`, and builds the reusable **`CircleFriendPicker`** component with explicit **snapshot semantics** (filtering by circle and expanding a circle's current members into individual deduplicated `friendUserId[]` selections) ready for consumption by Delivery 4 (`prd-shared-lists`) and Delivery 5 (`prd-series-sharing-inbox`).

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1765100000000_friend-circles.ts` (new):** Reversible migration creating `friend_circles` (`id`, `user_id`, `name`, `color`, `description`, timestamps, per-owner case-insensitive unique index on `(user_id, LOWER(name))`) and `friend_circle_members` (`circle_id`, `friend_user_id`, `added_at`, composite PK `(circle_id, friend_user_id)`, index on `friend_user_id`).
- **`backend/src/data/testDatabase.ts` (modified):** Adds `friend_circle_members` and `friend_circles` to `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- **`backend/src/types/friendCircle.ts` (new):** Defines `FriendCircleColor`, `FriendCircleMemberPreview`, `FriendCircleSummary`, `CreateFriendCircleInput`, `UpdateFriendCircleInput`, `SetCircleMembersInput`, `SetFriendCirclesInput`, and response envelopes.
- **`backend/src/i18n/friendCircleMessages.ts` (new), `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `circles.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/friendCircleQueries.ts` (new) & `backend/src/data/friendCircleRowMapper.ts` (new):** Parameterized SQL constants and pure mappers for owner-scoped circle queries, member previews (filtering `displayName`/`avatarColor` via Delivery 1's `canViewField(..., 'friend')`), and mutual cleanup SQL.
- **`backend/src/data/friendCircleRepository.ts` (new):** PostgreSQL repository implementing `FriendCircleStore` (`listByOwner`, `findByIdForOwner`, `findByLowerName`, `create`, `update`, `delete`, `replaceCircleMembers`, `replaceFriendCircles`) plus exported `createCircleCleanupHook(): RelationshipCleanupHook` that executes mutual membership deletion on the active transaction client.
- **`backend/src/services/friendCircleValidation.ts` (new):** Pure validators enforcing circle `name` (trimmed, 1–50 chars), `color` (8 curated `ListColorId` tokens, defaulting to `'cyan'`), optional `description` (trimmed, max 140 chars; blank clears to `null`), UUID validation, and deduplicated UUID arrays for bulk membership updates.
- **`backend/src/services/friendCircleService.ts` (new):** Domain service orchestrating CRUD and bulk membership assignment (`listCircles`, `createCircle`, `updateCircle`, `deleteCircle`, `setCircleMembers`, `setFriendCircles`), validating via `FriendshipStore` that every assigned member is currently an active accepted friend, enforcing strict owner scoping (`404` on foreign IDs), and logging non-PII audit events.
- **`backend/src/routes/friendCircleRoutes.ts` (new) & `backend/src/registerApiRouters.ts` (modified):** Mounts `requireAuth`-protected `/api/circles/*` and `PUT /api/friends/:friendUserId/circles`, and registers `createCircleCleanupHook()` in `FriendshipService`'s `cleanupHooks` array.

#### Frontend (`frontend/`)

- **`frontend/src/types/friendCircle.ts` (new):** Frontend DTO contracts mirroring backend circle and membership payloads.
- **`frontend/src/services/friendCircleApi.ts` (new):** HTTP client encapsulating `listCircles`, `createCircle`, `updateCircle`, `deleteCircle`, `setCircleMembers`, and `setFriendCircles` via `apiRequest`.
- **`frontend/src/i18n/friendCircleEn.ts`, `frontend/src/i18n/friendCirclePtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` localization for the **Circles** tab, example circle ideas, privacy reassurance copy, filter chips (`All` / `Uncategorized`), modals, `CircleFriendPicker`, and validation messages.
- **`frontend/src/hooks/useFriendCircles.ts` (new):** Custom hook managing owner's circle list (`circles`, `loading`, `error`, `saving`) and CRUD + membership mutations with immediate state sync.
- **`frontend/src/components/friends/CircleFormModal.tsx` (new):** Accessible create/edit circle modal (name `1–50`, 8-color swatch picker reusing `LIST_COLOR_IDS`/`LIST_COLOR_STYLES`, optional description `0/140`).
- **`frontend/src/components/friends/CircleMembersModal.tsx` (new):** Accessible bulk member editor modal for a circle (searchable checkbox list of accepted friends, Select all / Clear, live member count).
- **`frontend/src/components/friends/FriendCirclesAssignModal.tsx` (new):** Compact modal launched from a friend card in **My Friends** to toggle which circles that friend belongs to.
- **`frontend/src/components/friends/CircleFilterBar.tsx` (new):** Accessible filter chip group (`All`, each owner circle with color dot + count, and `Uncategorized`) with `aria-pressed` semantics used inside **My Friends**.
- **`frontend/src/components/friends/CirclesPanel.tsx` (new):** Dedicated **Circles** tab panel in `/friends` with privacy reassurance note, empty-state examples (*Family*, *School*, *English Class*, *Coworkers*, *Childhood Friends*), circle cards (with avatar stack preview up to 4 members), and Manage Members / Edit / Delete (`ConfirmDialog`) actions.
- **`frontend/src/components/friends/CircleFriendPicker.tsx` (new):** Reusable snapshot-semantics friend recipient picker (for Delivery 4 list sharing and Delivery 5 series sharing) accepting `friends`, `circles`, `selectedUserIds`, and `onChangeSelectedUserIds(ids: string[])`, supporting optional circle filter pills, one-click **Select circle** / **Deselect circle**, search by `@username`/`displayName`, and selected recipient chips with individual remove (`×`).
- **`frontend/src/components/friends/FriendsTabBar.tsx`, `MyFriendsPanel.tsx`, `frontend/src/views/FriendsView.tsx` (modified):** Adds the **Circles** tab to `/friends`, adds `CircleFilterBar` + private circle chips + quick **Circles** button to **My Friends**, and reloads circles cleanly after Unfriend/Block mutations.

#### E2E (`e2e/`)

- **`e2e/user-friend-circles.spec.ts` (new):** Playwright suite covering circle CRUD & case-insensitive uniqueness, many-to-many assignment from both **Circles** and **My Friends**, circle delete preserving friendships, **My Friends** circle + text filtering, strict privacy isolation (`404` on foreign circle UUID + zero leakage in API), atomic membership cleanup on Unfriend/Block, and bilingual responsive layout.

**High-level data flow:**

1. **Circle CRUD & Membership Assignment:** Owner creates/edits circles or assigns accepted friends via `POST/PATCH/DELETE /api/circles`, `PUT /api/circles/:circleId/members`, or `PUT /api/friends/:friendUserId/circles` → `FriendCircleService` verifies ownership and checks every `friendUserId` against `FriendshipStore.listFriends(ownerId)` → persists atomically in PostgreSQL → updates `/friends` UI immediately.
2. **Automatic Cleanup on Unfriend/Block:** User A unfriends or blocks User B → `FriendshipRepository` executes `deleteMutualCircleMemberships(client, userAId, userBId)` inside the same `BEGIN ... COMMIT` transaction → purges User B from all of User A's circles and User A from all of User B's circles atomically.
3. **Snapshot Recipient Picking (Deliveries 4 & 5):** User opens a sharing modal rendering `CircleFriendPicker` → optionally filters by circle `"Coworkers"` and clicks **Select circle** → `CircleFriendPicker` merges that circle's current `memberUserIds` into the deduplicated `selectedUserIds` array → caller persists only individual `userId`s (never circle IDs).

## Implementation design

### Primary interfaces

```ts
export type FriendCircleStore = {
  listByOwner(ownerUserId: string): Promise<StoredFriendCircleRow[]>;
  findByIdForOwner(ownerUserId: string, circleId: string): Promise<StoredFriendCircleRow | null>;
  findByLowerName(ownerUserId: string, lowerName: string, excludeCircleId?: string): Promise<boolean>;
  create(input: CreateStoredCircleInput): Promise<StoredFriendCircleRow>;
  update(ownerUserId: string, circleId: string, patch: UpdateStoredCirclePatch): Promise<StoredFriendCircleRow | null>;
  delete(ownerUserId: string, circleId: string): Promise<boolean>;
  replaceCircleMembers(ownerUserId: string, circleId: string, friendUserIds: string[]): Promise<StoredFriendCircleRow | null>;
  replaceFriendCircles(ownerUserId: string, friendUserId: string, circleIds: string[]): Promise<void>;
};
```

```ts
export class FriendCircleService {
  listCircles(ownerUserId: string): Promise<FriendCircleSummary[]>;
  createCircle(ownerUserId: string, input: CreateFriendCircleInput): Promise<FriendCircleSummary>;
  updateCircle(ownerUserId: string, circleId: string, input: UpdateFriendCircleInput): Promise<FriendCircleSummary>;
  deleteCircle(ownerUserId: string, circleId: string): Promise<void>;
  setCircleMembers(ownerUserId: string, circleId: string, rawFriendIds: unknown): Promise<FriendCircleSummary>;
  setFriendCircles(ownerUserId: string, friendUserId: string, rawCircleIds: unknown): Promise<FriendCircleSummary[]>;
}
```

```ts
export type CircleFriendPickerProps = {
  friends: FriendItem[];
  circles: FriendCircleSummary[];
  selectedUserIds: string[];
  onChangeSelectedUserIds: (nextUserIds: string[]) => void;
  disabled?: boolean;
};
```

### Data models

All backend-to-UI JSON contracts use camelCase display-ready shapes. Circle data is returned exclusively on owner-authenticated `/api/circles*` and `/api/friends/:friendUserId/circles` endpoints—never on `/api/profiles/*`, `/api/friends`, `/api/friend-requests`, or downstream sharing payloads.

#### PostgreSQL schema (`1765100000000_friend-circles.ts`)

| Table | Key columns & constraints | Description |
| ----- | ------------------------- | ----------- |
| `friend_circles` | `id uuid PK`, `user_id uuid FK→users CASCADE`, `name text CHECK (1..50)`, `color text DEFAULT 'cyan' CHECK (8 palette tokens)`, `description text CHECK (<= 140)`, `created_at`, `updated_at`, `UNIQUE (user_id, LOWER(name))` | Owner-scoped private contact circles. |
| `friend_circle_members` | `circle_id uuid FK→friend_circles CASCADE`, `friend_user_id uuid FK→users CASCADE`, `added_at timestamptz`, `PK (circle_id, friend_user_id)`, index `(friend_user_id)` | Many-to-many link between an owner's circle and an accepted friend. |

```sql
CREATE TABLE friend_circles (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 50),
  color text NOT NULL DEFAULT 'cyan' CHECK (color IN ('cyan','violet','pink','amber','emerald','orange','sky','yellow')),
  description text CHECK (description IS NULL OR char_length(description) <= 140),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX idx_friend_circles_owner_lower_name ON friend_circles (user_id, LOWER(name));
CREATE INDEX idx_friend_circles_owner ON friend_circles (user_id);

CREATE TABLE friend_circle_members (
  circle_id uuid NOT NULL REFERENCES friend_circles(id) ON DELETE CASCADE,
  friend_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (circle_id, friend_user_id)
);
CREATE INDEX idx_friend_circle_members_friend ON friend_circle_members (friend_user_id);
```

#### `FriendCircleSummary` - owner-private circle payload

| Field | Type | Required | Description |
| ----- | ---- | -------- | ----------- |
| `id` | `string` | yes | Circle UUID. |
| `name` | `string` | yes | Trimmed circle name (1–50 chars). |
| `color` | `ListColorId` | yes | Curated palette token (`cyan`, `violet`, `pink`, `amber`, `emerald`, `orange`, `sky`, `yellow`). |
| `description` | `string \| null` | yes | Optional trimmed description (max 140 chars). |
| `memberCount` | `number` | yes | Count of active accepted friends currently in this circle. |
| `memberUserIds` | `string[]` | yes | Ordered list of active member user UUIDs (powers fast client filtering and snapshot picker expansion). |
| `members` | `FriendCircleMemberPreview[]` | yes | Privacy-filtered member previews (`userId`, `username`, `displayName`, `avatarColor`) for avatar stacks. |
| `createdAt` | `string` | yes | ISO-8601 timestamp. |
| `updatedAt` | `string` | yes | ISO-8601 timestamp. |

```text
{
  "id": "a2b3c4d5-1111-4222-8333-444455556666",
  "name": "English Class",
  "color": "violet",
  "description": "Tuesday & Thursday conversation group",
  "memberCount": 2,
  "memberUserIds": ["u-alice", "u-bob"],
  "members": [
    { "userId": "u-alice", "username": "alice", "displayName": "Alice Silva", "avatarColor": "pink" },
    { "userId": "u-bob", "username": "bob", "displayName": null, "avatarColor": "cyan" }
  ],
  "createdAt": "2026-12-12T18:00:00.000Z",
  "updatedAt": "2026-12-12T18:05:00.000Z"
}
```

#### `ApiErrorResponse` - circle error codes

| Code | HTTP | MessageKey | Meaning |
| ---- | ---- | ---------- | ------- |
| `UNAUTHORIZED` | `401` | `auth.unauthorized` | Unauthenticated caller. |
| `NOT_FOUND` | `404` | `circles.notFound` | Circle does not exist or belongs to another user (zero cross-user leakage). |
| `VALIDATION_ERROR` | `400` | `circles.invalidId` | Circle ID is not a valid UUID. |
| `VALIDATION_ERROR` | `400` | `circles.invalidName` | Name is missing, blank, or exceeds 50 characters. |
| `VALIDATION_ERROR` | `400` | `circles.invalidColor` | Color is not in the curated 8-color palette. |
| `VALIDATION_ERROR` | `400` | `circles.descriptionTooLong` | Description is non-string or exceeds 140 characters. |
| `VALIDATION_ERROR` | `400` | `circles.invalidUpdate` | Empty patch body with no valid updatable fields. |
| `VALIDATION_ERROR` | `400` | `circles.invalidMemberIds` | `friendUserIds` is not an array of valid UUIDs. |
| `VALIDATION_ERROR` | `400` | `circles.invalidCircleIds` | `circleIds` is not an array of valid UUIDs. |
| `VALIDATION_ERROR` | `400` | `circles.memberMustBeFriend` | One or more provided user IDs are self, inactive, blocked, pending, or not accepted friends. |
| `CONFLICT` | `409` | `circles.nameTaken` | Caller already owns a circle with the same name (case-insensitive). |

### API endpoints

#### Overview

| Method | Route | Description |
| ------ | ----- | ----------- |
| `GET` | `/api/circles` | List authenticated owner's private circles ordered alphabetically with member previews and counts. |
| `POST` | `/api/circles` | Create a new private contact circle. |
| `PATCH` | `/api/circles/:circleId` | Update a circle's `name`, `color`, and/or `description`. |
| `DELETE` | `/api/circles/:circleId` | Delete a circle and its membership links (never unfriending members). |
| `PUT` | `/api/circles/:circleId/members` | Replace the full set of accepted friends assigned to a circle. |
| `PUT` | `/api/friends/:friendUserId/circles` | Replace the full set of owner circles assigned to a specific accepted friend. |

> All endpoints require `requireAuth` (`401`) and strictly scope every lookup and mutation to `req.auth.user.id`. Foreign circle IDs always return `404 circles.notFound`.

---

#### `GET /api/circles` and `POST /api/circles`

`GET /api/circles` returns `{ circles: FriendCircleSummary[] }` ordered by `LOWER(name) ASC`. `POST /api/circles` creates a circle with `memberCount: 0`.

**Body (`POST`)**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `name` | `string` | `-` | Required. Trimmed, 1–50 chars, unique per owner (case-insensitive). |
| `color` | `ListColorId` | `'cyan'` | Optional. One of the 8 curated palette colors. |
| `description` | `string \| null` | `null` | Optional. Trimmed, max 140 chars; blank clears to `null`. |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ circles: FriendCircleSummary[] }` | `GET` succeeds (returns `{ "circles": [] }` when none exist). |
| `201` | `{ circle: FriendCircleSummary }` | `POST` creates circle. |
| `400` | `ApiErrorResponse` | Invalid name, color, or description. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `409` | `ApiErrorResponse` | Duplicate name for same owner (`circles.nameTaken`). |

---

#### `PATCH /api/circles/:circleId` and `DELETE /api/circles/:circleId`

`PATCH` updates any combination of `name`, `color`, and `description`. `DELETE` deletes only the circle row (`ON DELETE CASCADE` removes `friend_circle_members`) without touching `user_friendships`.

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ circle: FriendCircleSummary }` | `PATCH` succeeds. |
| `204` | *(empty)* | `DELETE` succeeds. |
| `400` | `ApiErrorResponse` | Invalid UUID, empty patch, or invalid field values. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Circle not found or owned by another user (`circles.notFound`). |
| `409` | `ApiErrorResponse` | Updated name collides with another circle owned by caller (`circles.nameTaken`). |

---

#### `PUT /api/circles/:circleId/members` and `PUT /api/friends/:friendUserId/circles`

- `PUT /api/circles/:circleId/members`: Body `{ friendUserIds: string[] }` (deduplicated). Verifies every ID is an active accepted friend of the caller, atomically replaces circle memberships, and returns `200 { circle: FriendCircleSummary }`.
- `PUT /api/friends/:friendUserId/circles`: Body `{ circleIds: string[] }` (deduplicated). Verifies `friendUserId` is an active accepted friend and every `circleId` belongs to the caller (otherwise `404 circles.notFound`), atomically updates that friend's assignments across all owner circles, and returns `200 { circles: FriendCircleSummary[] }`.

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ circle }` or `{ circles }` | Membership replacement succeeds. |
| `400` | `ApiErrorResponse` | Non-array/invalid UUIDs or any user ID is not an accepted friend (`circles.memberMustBeFriend`). |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Circle ID does not exist or is owned by another user (`circles.notFound`). |

---

## Integration points

- **Delivery 2 (`prd-user-friendships`):**
  - `registerApiRouters.ts` registers `createCircleCleanupHook()` into `FriendshipService`'s `cleanupHooks` so `unfriend` and `blockUser` atomically delete mutual `friend_circle_members` rows in the same PostgreSQL transaction.
  - `FriendCircleService` queries `FriendshipStore.listFriends(ownerUserId)` to guarantee only active accepted friends can be added to circles.
- **Delivery 1 (`prd-user-profile-privacy`):**
  - Member previews reuse `canViewField(..., 'friend')` and `ProfileAvatar` + `LIST_COLOR_STYLES`.
- **Forward Compatibility for Deliveries 4 & 5:**
  - `CircleFriendPicker` exposes a pure snapshot contract (`selectedUserIds: string[]`, `onChangeSelectedUserIds(ids: string[])`) consumed directly by Delivery 4's List Share modal and Delivery 5's Share Series modal.
- **External APIs:** None.

## Testing approach

Target coverage: **≥ 80%** across statements, branches, functions, and lines in both `backend/` and `frontend/`.

### Unit tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| UT-01 | `friendCircleValidation` validates circle name (1–50), color palette, optional description (<=140), and deduplicated UUID arrays | AC-01, AC-02 | Trims valid inputs, defaults color to `'cyan'`, clears blank description to `null`, deduplicates IDs, and rejects blank/>50 names, >140 descriptions, invalid colors, and non-UUIDs. |
| UT-02 | `FriendCircleService` enforces per-owner uniqueness, friend-only membership, owner-only `404` isolation, and zero-collateral deletion | AC-01, AC-02, AC-03, AC-05 | Rejects duplicate case-insensitive names for same owner, rejects non-friends/self/pending users with `circles.memberMustBeFriend`, returns `404` on foreign circle IDs, and deletes circle cleanly. |
| UT-03 | `friendCircleApi` sends authenticated requests with locale and normalizes error envelopes | AC-01, AC-02, AC-05 | Calls all `/api/circles*` and `/api/friends/:id/circles` endpoints with proper HTTP methods and `lang`, propagating `ApiClientError`. |
| UT-04 | `CircleFriendPicker` filters by circle, bulk-selects/deselects circle members into deduplicated individual IDs, and preserves snapshot semantics | AC-07 | Clicking **Select circle** adds all current circle members without duplicates, supports individual chip removal (`×`) and search filtering, and emits explicit `string[]` user IDs. |
| UT-05 | `CirclesPanel`, `CircleFilterBar`, modals, and `FriendsView` integration component tests | AC-01, AC-02, AC-03, AC-04, AC-08 | Validates create/edit/delete circle flows, empty-state examples, **My Friends** circle + `Uncategorized` + text filtering, quick friend-card circle editor, and `en`/`pt-BR` copy. |

### Integration tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| IT-01 | Reversible migration `1765100000000_friend-circles` constraints and rollback | AC-01 | `up` creates `friend_circles` & `friend_circle_members`, enforces case-insensitive per-owner name uniqueness and `CHECK` constraints (`23505`/`23514`), `down` drops both tables cleanly, re-`up` succeeds. |
| IT-02 | Circle CRUD, many-to-many assignment, cross-owner `404` privacy isolation, and zero-collateral delete | AC-01, AC-02, AC-03, AC-05 | Owner creates/renames/deletes circles (same name allowed across distinct owners); assigns friend to multiple circles via both endpoints; rejects non-friend/self (`400`); foreign user gets `404` and sees zero circle data anywhere; deleting circle preserves friendships. |
| IT-03 | Transactional circle cleanup on Unfriend and Block | AC-06 | Unfriending or blocking removes mutual circle memberships in both directions atomically inside the same transaction. |

### E2E tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| E2E-01 | Circle CRUD, duplicate validation, many-to-many assignment, and zero-collateral delete | AC-01, AC-02, AC-03 | User creates `"College"` & `"Coworkers"`, assigns friends from both tabs, deletes `"Coworkers"` after confirmation, and verifies friends remain accepted and `"College"` remains intact. |
| E2E-02 | My Friends circle filtering (`All`, circle chip, `Uncategorized`) combined with text search | AC-04 | Selecting a circle chip or `Uncategorized` filters **My Friends** accurately together with name/username search. |
| E2E-03 | Strict owner-only privacy isolation and automatic cleanup on Unfriend/Block | AC-05, AC-06 | Friend sees zero circle metadata in UI or raw API (`404` on direct circle UUID); unfriending/blocking immediately clears circle memberships in both directions. |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375px` & `1280px+`) Circles tab and modals | AC-08 | All circle tabs, filter chips, modals, and errors render cleanly in both locales with zero horizontal overflow. |

## Development sequencing

### Build order

1. **Database migration & test DB reset:** Create `1765100000000_friend-circles.ts`, update `testDatabase.ts`, and verify `IT-01`.
2. **Backend types, i18n, and validation:** Create `types/friendCircle.ts`, `i18n/friendCircleMessages.ts` (+ `messageKey.ts`/`enMessages.ts`/`ptBrMessages.ts`), and `friendCircleValidation.ts` (`UT-01`).
3. **Backend repository, cleanup hook, service, and routes:** Create `friendCircleQueries.ts`, `friendCircleRowMapper.ts`, `friendCircleRepository.ts` (including `createCircleCleanupHook`), `friendCircleService.ts`, `friendCircleRoutes.ts`, wire in `registerApiRouters.ts`, and verify `UT-02`, `IT-02`, `IT-03`.
4. **Frontend types, API client, i18n, hook & reusable `CircleFriendPicker`:** Create `types/friendCircle.ts`, `services/friendCircleApi.ts`, `i18n/friendCircleEn.ts` & `PtBR.ts`, `hooks/useFriendCircles.ts`, and `components/friends/CircleFriendPicker.tsx` (`UT-03`, `UT-04`).
5. **Frontend `/friends` Circles tab & My Friends filter integration:** Create `CircleFormModal`, `CircleMembersModal`, `FriendCirclesAssignModal`, `CircleFilterBar`, `CirclesPanel`, integrate into `FriendsTabBar`, `MyFriendsPanel`, and `FriendsView`, and verify `UT-05`, lint, typecheck, and build.
6. **Playwright E2E tests & full regression:** Create `e2e/user-friend-circles.spec.ts` (`E2E-01`–`E2E-04`) and run full backend, frontend, and E2E suites.

### Technical dependencies

- Delivery 2 (`prd-user-friendships`) implemented and migrated (`user_friendships`, `FriendshipStore`, `FriendshipService` with `cleanupHooks`, and `/friends` tabbed view).
- Local PostgreSQL 18.7 running.

## Monitoring and observability

- Reuse centralized JSON `logger` without logging circle descriptions or user emails:
  - `logger.info('Friend circle created', { userId, circleId })`
  - `logger.info('Friend circle updated', { userId, circleId })`
  - `logger.info('Friend circle deleted', { userId, circleId })`
  - `logger.info('Friend circle members updated', { userId, circleId, memberCount })`
- `errorMiddleware` logs `4xx` as `warn` and `5xx` as `error`.

## Technical considerations

### Key decisions

- **Owner-scoped `PUT` replacement endpoints for memberships (`PUT /api/circles/:id/members` and `PUT /api/friends/:id/circles`):** Enables atomic single-request saving from both bulk modal flows without partial-state drift.
- **Transactional `RelationshipCleanupHook` wired into Delivery 2:** Guarantees zero orphaned memberships when a friendship ends or a block is created, without circular module imports between `friendshipRepository` and `friendCircleRepository`.
- **Snapshot-only `CircleFriendPicker` contract (`string[]` user IDs):** Guarantees circles remain a pure selection shortcut and never couple downstream list/series permissions to mutable circle membership.

### Known risks

- **Stale member ID in modal if friend unfriends concurrently:** Mitigated by server-side validation against live `FriendshipStore.listFriends` rejecting non-friends with localized `circles.memberMustBeFriend`, prompting a clean UI refresh.
- **Horizontal overflow of many circle filter chips on `375px` mobile:** Mitigated with `flex-wrap` / horizontal scroll container and `max-w-full truncate` chip pills.

### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`): ≤ 100 lines/file, ≤ 30 lines/function/component, ≤ 3 parameters, zero blank lines inside functions, zero unnecessary comments, zero `any`, unidirectional module layers, reversible migrations, and ≥ 80% test coverage.

### Skill compliance

- **`.agents/skills/react/SKILL.md`:** Applicable to all new/modified frontend files (`CircleFriendPicker`, `CirclesPanel`, `CircleFilterBar`, circle modals, `useFriendCircles`, `FriendsView`, `MyFriendsPanel`).

### Relevant and dependent files

#### Existing files modified
- `backend/src/data/testDatabase.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/components/friends/FriendsTabBar.tsx`
- `frontend/src/components/friends/MyFriendsPanel.tsx`
- `frontend/src/views/FriendsView.tsx`
- `frontend/src/views/FriendsView.test.tsx`

#### New files
- `backend/migrations/1765100000000_friend-circles.ts`
- `backend/src/types/friendCircle.ts`
- `backend/src/i18n/friendCircleMessages.ts`
- `backend/src/data/friendCircleQueries.ts`
- `backend/src/data/friendCircleRowMapper.ts`
- `backend/src/data/friendCircleRepository.ts`
- `backend/src/data/migrationFriendCircles.test.ts`
- `backend/src/services/friendCircleValidation.ts`
- `backend/src/services/friendCircleValidation.test.ts`
- `backend/src/services/friendCircleService.ts`
- `backend/src/services/friendCircleService.test.ts`
- `backend/src/routes/friendCircleRoutes.ts`
- `backend/src/routes/friendCircleRoutes.test.ts`
- `frontend/src/types/friendCircle.ts`
- `frontend/src/services/friendCircleApi.ts`
- `frontend/src/services/friendCircleApi.test.ts`
- `frontend/src/i18n/friendCircleEn.ts`
- `frontend/src/i18n/friendCirclePtBR.ts`
- `frontend/src/hooks/useFriendCircles.ts`
- `frontend/src/components/friends/CircleFriendPicker.tsx`
- `frontend/src/components/friends/CircleFriendPicker.test.tsx`
- `frontend/src/components/friends/CircleFilterBar.tsx`
- `frontend/src/components/friends/CircleFormModal.tsx`
- `frontend/src/components/friends/CircleMembersModal.tsx`
- `frontend/src/components/friends/FriendCirclesAssignModal.tsx`
- `frontend/src/components/friends/CirclesPanel.tsx`
- `e2e/user-friend-circles.spec.ts`
