# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **User Friendships, Exact-Username Invites, and User Blocking** (**Delivery 2 of the User Profiles, Friendships & Sharing Roadmap**), derived from [prd.md](prd.md). It introduces three normalized PostgreSQL tables (`friend_requests`, `user_friendships`, and `user_blocks`) via a reversible `node-pg-migrate` migration with strict database-level invariants preventing self-referential rows, inverted duplicate friendships (`user_low_id < user_high_id`), and dual pending requests in opposite directions (`UNIQUE (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))`). Pending requests live in `friend_requests` only while active and are deleted atomically upon accept, decline, cancel, or block, keeping re-invites frictionless without stale rows. Unfriend and block transactions invoke an injectable `RelationshipCleanupHook` registry so Delivery 3 (`prd-friend-circles`) and Delivery 4 (`prd-shared-lists`) can purge circle memberships and direct list shares within the same atomic database transaction.

The backend plugs a database-backed `FriendshipRelationshipResolver` into Delivery 1's `UserProfileService`, activating live `friends`-only visibility on `GET /api/profiles/:username`, embedding a compact `relationship` summary directly in `PublicUserProfile` (allowing `blocked_by_me` to render a minimal null-fields notice + **Unblock** action in one round-trip while `blocked_by_target` returns indistinguishable `404 Not Found`), and exposing authenticated REST endpoints for exact-username lookup, friend requests, mutual friendships, blocking, and pending-request summary counts. On the frontend, a protected `/friends` hub (`FriendsView`), a profile relationship action bar in Delivery 1's reserved `ProfileHeaderCard` `actionSlot`, and a discreet **Friends** navigation badge backed by a navigation/action-triggered `FriendshipSummaryContext` (with zero background polling timers) deliver the bilingual (`en` / `pt-BR`), Cyber-Neon, WCAG 2.1 Level AA experience.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1765000000000_user-friendships.ts` (new):** Reversible migration creating `friend_requests`, `user_friendships`, and `user_blocks` with `ON DELETE CASCADE` FKs to `users(id)`, `CHECK` constraints, canonical pair uniqueness indexes, and lookup indexes.
- **`backend/src/data/testDatabase.ts` (modified):** Adds `friend_requests`, `user_friendships`, and `user_blocks` to `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- **`backend/src/types/friendship.ts` (new):** Defines `ProfileRelationshipStatus`, `ProfileRelationshipSummary`, `FriendUserPreview`, `FriendItem`, `FriendRequestItem`, `FriendRequestList`, `BlockedUserItem`, `UsernameLookupResult`, `FriendshipSummary`, `SendFriendRequestInput`, and `RelationshipCleanupHook`.
- **`backend/src/types/userProfile.ts` (modified):** Evolves `ViewerRelationshipKind` (`owner` | `friend` | `authenticated` | `blocked_by_me` | `blocked_by_target`), `ResolvedViewerRelationship`, and adds `relationship: ProfileRelationshipSummary` to `PublicUserProfile`.
- **`backend/src/i18n/friendshipMessages.ts` (new), `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `friendships.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/friendshipQueries.ts` (new) & `backend/src/data/friendshipRowMapper.ts` (new):** Parameterized SQL constants and pure mappers for relationship status resolution, privacy-filtered user previews, incoming/sent requests, accepted friends, blocked users, and summary counts.
- **`backend/src/data/friendshipRepository.ts` (new):** PostgreSQL repository implementing `FriendshipStore` including transactional `acceptRequest`, `unfriend`, and `blockUser` executing registered `RelationshipCleanupHook`s inside the same `BEGIN ... COMMIT` transaction.
- **`backend/src/services/friendshipValidation.ts` (new):** Pure validators for UUID identifiers (`targetUserId`, `requestId`), exact username lookup normalization (trim + strip single optional leading `@`, rejecting empty strings), and optional invite `message` (trimmed, max 200 chars; blank clears to `null`).
- **`backend/src/services/friendshipRelationshipResolver.ts` (new):** Implements `ViewerRelationshipResolver` backed by `FriendshipStore`, resolving `owner`, `blocked_by_target`, `blocked_by_me`, `friend`, or `authenticated` (+ pending request metadata) for `UserProfileService`.
- **`backend/src/services/userProfileVisibility.ts` (modified) & `backend/src/services/userProfileService.ts` (modified):** Updates `canViewField` and `buildPublicProfile` to support `blocked_by_me` (all optional fields `null`, zero stats/subscriptions queries) vs `blocked_by_target` (`404 profile.notFound`), and attaches `relationship` to `PublicUserProfile`.
- **`backend/src/services/friendshipService.ts` (new):** Domain service coordinating `getSummary`, `lookupByUsername`, `listFriends`, `unfriend`, `listRequests`, `sendRequest`, `acceptRequest`, `declineRequest`, `cancelRequest`, `listBlocked`, `blockUser`, and `unblockUser`, enforcing all state transitions, anti-enumeration `404`s, and non-PII audit logging.
- **`backend/src/routes/friendshipRoutes.ts` (new) & `backend/src/registerApiRouters.ts` (modified):** Mounts `requireAuth`-protected `/api/friendships/*`, `/api/friends/*`, `/api/friend-requests/*`, and `/api/blocks/*` routes and injects `FriendshipRelationshipResolver` into `UserProfileService`.

#### Frontend (`frontend/`)

- **`frontend/src/types/friendship.ts` (new) & `frontend/src/types/userProfile.ts` (modified):** Frontend DTO contracts mirroring backend friendship payloads and adding `relationship: ProfileRelationshipSummary` to `PublicUserProfile`.
- **`frontend/src/services/friendshipApi.ts` (new):** HTTP client encapsulating all friendship, request, lookup, summary, and block endpoints via `apiRequest`.
- **`frontend/src/i18n/friendshipEn.ts`, `frontend/src/i18n/friendshipPtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` localization for navigation badge, `/friends` tabs, lookup helper/errors, invite modal, confirmation dialogs, relationship badges, and `/u/:username` contextual actions.
- **`frontend/src/hooks/friendshipSummaryContextValue.ts` (new), `frontend/src/hooks/FriendshipSummaryContext.tsx` (new), `frontend/src/hooks/useFriendshipSummary.ts` (new):** Lightweight context and hook fetching `GET /api/friendships/summary` on login and route navigation (zero background polling intervals) and exposing `refreshSummary()` for immediate badge synchronization after accept/decline/cancel/block actions.
- **`frontend/src/hooks/useFriendsHub.ts` (new) & `frontend/src/hooks/useUsernameLookup.ts` (new):** Custom hooks coordinating `/friends` data loading (`friends`, `incoming`, `sent`, `blocked`), mutations with immediate state + badge refresh, local client-side friend filtering, and exact-username lookup state.
- **`frontend/src/components/friends/FriendInviteModal.tsx` (new):** Accessible modal dialog (focus trap, Escape dismissal, character counter `0/200`, localized validation alert) for sending a friend request with an optional message from either `/friends` or `/u/:username`.
- **`frontend/src/components/friends/ProfileRelationshipActions.tsx` (new):** Contextual relationship action bar rendered in `ProfileHeaderCard`'s `actionSlot` on `/u/:username` (`Add Friend`, `Request Sent` + `Cancel`, incoming invite banner + `Accept`/`Decline`, `Friends` badge + `Unfriend`, `Blocked` notice + `Unblock`, and secondary `Block` action with `ConfirmDialog`).
- **`frontend/src/components/friends/FriendsTabBar.tsx`, `MyFriendsPanel.tsx`, `FriendRequestsPanel.tsx`, `AddFriendPanel.tsx`, `BlockedUsersPanel.tsx` (new):** Modular Cyber-Neon tab panels for `/friends` with WCAG `tablist`/`tab`/`tabpanel` semantics, reusing `ProfileAvatar` and `ConfirmDialog`.
- **`frontend/src/views/FriendsView.tsx` (new), `frontend/src/views/UserProfileView.tsx` (modified), `frontend/src/components/layout/Header.tsx` (modified), `frontend/src/App.tsx` (modified):** Registers `<Route path="/friends" element={<ProtectedRoute><FriendsView /></ProtectedRoute>} />`, wraps `AppRoutes` with `FriendshipSummaryProvider`, adds the **Friends** navigation link with discreet pending count badge in `Header`, and wires `ProfileRelationshipActions` + blocked-by-me banner into `UserProfileView`.

#### E2E (`e2e/`)

- **`e2e/helpers/friendshipHelper.ts` (new) & `e2e/user-friendships.spec.ts` (new):** Playwright suite covering exact vs partial/inactive lookup, invite lifecycle (send/message/badge/cancel/decline), accept + live `friends`-only profile visibility activation, unfriend + visibility revocation, block + indistinguishable `404` isolation + unblock restoration, and bilingual responsive layout.

**High-level data flow:**

1. **Exact Lookup & Invite:** User A submits exact `@username` in `/friends` → `GET /api/friendships/lookup?username=...` → `FriendshipService.lookupByUsername` normalizes username, verifies active non-blocked-by-target user, applies Delivery 1 visibility rules to preview, returns `UsernameLookupResult` → User A submits `POST /api/friend-requests` with optional message → `friend_requests` row created → User B navigates/loads app → `GET /api/friendships/summary` increments header badge.
2. **Accept & Live Profile Privacy Activation:** User B clicks **Accept** → `POST /api/friend-requests/:requestId/accept` → transactional delete from `friend_requests` + insert canonical `(user_low_id, user_high_id)` into `user_friendships` → `FriendshipSummaryContext.refreshSummary()` decrements badge immediately → User A opens `/u/userB` → `GET /api/profiles/userB` resolves `kind: 'friend'` via `FriendshipRelationshipResolver` → `UserProfileService` queries and returns `public` + `friends` fields/sections alongside `relationship.status = 'friends'`.
3. **Unfriend / Block & Atomic Cleanup:** User A confirms **Unfriend** (`DELETE /api/friends/:userId`) or **Block** (`POST /api/blocks`) → single PostgreSQL transaction removes friendship (and for block, removes pending requests in either direction and inserts `user_blocks`), invokes all registered `RelationshipCleanupHook`s, and commits → User B immediately loses `friends` profile visibility (or receives indistinguishable `404` when blocked).

## Implementation design

### Primary interfaces

```ts
export type RelationshipCleanupHook = (
  client: QueryRunner,
  userAId: string,
  userBId: string,
) => Promise<void>;
```

```ts
export type ResolvedViewerRelationship = {
  kind: 'owner' | 'friend' | 'authenticated' | 'blocked_by_me' | 'blocked_by_target';
  relationship: ProfileRelationshipSummary | null;
};

export type ViewerRelationshipResolver = {
  resolve(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship>;
};
```

```ts
export type FriendshipStore = {
  getSummary(userId: string): Promise<FriendshipSummary>;
  resolveRelationship(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship>;
  findActiveUserPreviewByLowerUsername(lowerUsername: string): Promise<StoredLookupCandidate | null>;
  findActiveUserById(userId: string): Promise<StoredLookupCandidate | null>;
  listFriends(userId: string): Promise<StoredFriendRow[]>;
  listIncomingRequests(userId: string): Promise<StoredFriendRequestRow[]>;
  listSentRequests(userId: string): Promise<StoredFriendRequestRow[]>;
  listBlockedUsers(userId: string): Promise<BlockedUserItem[]>;
  createRequest(input: CreateFriendRequestRecord): Promise<FriendRequestItem>;
  acceptRequest(recipientId: string, requestId: string): Promise<AcceptRequestOutcome>;
  declineRequest(recipientId: string, requestId: string): Promise<boolean>;
  cancelRequest(senderId: string, requestId: string): Promise<boolean>;
  unfriend(userId: string, friendUserId: string, hooks: RelationshipCleanupHook[]): Promise<boolean>;
  blockUser(blockerId: string, blockedId: string, hooks: RelationshipCleanupHook[]): Promise<BlockedUserItem>;
  unblockUser(blockerId: string, blockedId: string): Promise<boolean>;
};
```

```ts
export class FriendshipService {
  getSummary(userId: string): Promise<FriendshipSummary>;
  lookupByUsername(viewerUserId: string, rawUsername: string): Promise<UsernameLookupResult>;
  listFriends(userId: string): Promise<FriendItem[]>;
  unfriend(userId: string, rawFriendUserId: string): Promise<void>;
  listRequests(userId: string): Promise<FriendRequestList>;
  sendRequest(senderId: string, input: SendFriendRequestInput): Promise<FriendRequestItem>;
  acceptRequest(recipientId: string, rawRequestId: string): Promise<void>;
  declineRequest(recipientId: string, rawRequestId: string): Promise<void>;
  cancelRequest(senderId: string, rawRequestId: string): Promise<void>;
  listBlocked(userId: string): Promise<BlockedUserItem[]>;
  blockUser(blockerId: string, rawTargetUserId: string): Promise<BlockedUserItem>;
  unblockUser(blockerId: string, rawTargetUserId: string): Promise<void>;
}
```

### Data models

All backend-to-UI JSON contracts use camelCase display-ready shapes. Optional or privacy-restricted fields are normalized to `null`. `email`, `role`, `passwordHash`, `clientSalt`, and `visibility` are never serialized on non-owner lookup, friends, requests, blocks, or public profile payloads.

#### PostgreSQL schema (`1765000000000_user-friendships.ts`)

| Table | Key columns & constraints | Description |
| ----- | ------------------------- | ----------- |
| `friend_requests` | `id uuid PK`, `sender_id uuid FK→users CASCADE`, `recipient_id uuid FK→users CASCADE`, `message text CHECK (<= 200)`, `created_at timestamptz`, `CHECK (sender_id <> recipient_id)`, `UNIQUE (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))` | Active pending friend invitations only (deleted on accept, decline, cancel, or block). |
| `user_friendships` | `user_low_id uuid FK→users CASCADE`, `user_high_id uuid FK→users CASCADE`, `created_at timestamptz`, `PK (user_low_id, user_high_id)`, `CHECK (user_low_id < user_high_id)` | Canonical symmetric mutual friendships preventing inverted duplicate pairs. |
| `user_blocks` | `blocker_id uuid FK→users CASCADE`, `blocked_id uuid FK→users CASCADE`, `created_at timestamptz`, `PK (blocker_id, blocked_id)`, `CHECK (blocker_id <> blocked_id)` | Directional block records isolating the blocker from the blocked user. |

```sql
CREATE TABLE friend_requests (
  id uuid PRIMARY KEY,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message text CHECK (message IS NULL OR char_length(message) <= 200),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  CHECK (sender_id <> recipient_id)
);
CREATE UNIQUE INDEX idx_friend_requests_pair
  ON friend_requests (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id));
CREATE INDEX idx_friend_requests_recipient_created ON friend_requests (recipient_id, created_at DESC);
CREATE INDEX idx_friend_requests_sender_created ON friend_requests (sender_id, created_at DESC);

CREATE TABLE user_friendships (
  user_low_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_high_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_low_id, user_high_id),
  CHECK (user_low_id < user_high_id)
);
CREATE INDEX idx_user_friendships_high ON user_friendships (user_high_id);

CREATE TABLE user_blocks (
  blocker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX idx_user_blocks_blocked ON user_blocks (blocked_id);
```

#### `ProfileRelationshipSummary` - viewer-to-target relationship embedded in `PublicUserProfile` and lookup results

| Field | Type | Required | Description |
| ----- | ---- | -------- | ----------- |
| `status` | `'none' \| 'pending_outgoing' \| 'pending_incoming' \| 'friends' \| 'blocked_by_me'` | yes | Current directional or mutual relationship status from the authenticated viewer's perspective. |
| `requestId` | `string \| null` | yes | Pending request UUID when `status` is `pending_outgoing` or `pending_incoming`; otherwise `null`. |
| `message` | `string \| null` | yes | Optional trimmed invite message when `status` is `pending_outgoing` or `pending_incoming`; otherwise `null`. |
| `createdAt` | `string \| null` | yes | ISO-8601 timestamp of the pending request, friendship, or block when applicable; `null` when `none`. |

```text
{
  "status": "pending_incoming",
  "requestId": "c1f8a2d0-44b1-49e2-90c4-112233445566",
  "message": "Hey, it's Lucas from English class!",
  "createdAt": "2026-12-11T21:10:00.000Z"
}
```

> **`PublicUserProfile` extension (`blocked_by_me` degradation):** Delivery 1's `PublicUserProfile` gains `relationship: ProfileRelationshipSummary`. When the authenticated viewer blocked the target (`blocked_by_me`), `GET /api/profiles/:username` returns `200` with all optional profile fields and sections set to `null` (`displayName`, `avatarColor`, `bio`, `country`, `memberSince`, `stats`, `subscriptions`) and `relationship.status = "blocked_by_me"` so `/u/:blockedUsername` renders the "You blocked this user" notice and **Unblock** action. When the target blocked the viewer (`blocked_by_target`), `GET /api/profiles/:username` returns `404 Not Found` (`profile.notFound`), byte-for-byte identical to nonexistent or inactive accounts.

```text
{
  "profile": {
    "userId": "5a9e1a00-1111-4222-8333-444455556666",
    "username": "bob",
    "isOwner": false,
    "displayName": null,
    "avatarColor": null,
    "bio": null,
    "country": null,
    "memberSince": null,
    "stats": null,
    "subscriptions": null,
    "relationship": {
      "status": "blocked_by_me",
      "requestId": null,
      "message": null,
      "createdAt": "2026-12-11T21:30:00.000Z"
    }
  }
}
```

#### `UsernameLookupResult` - privacy-filtered exact username lookup payload

| Field | Type | Required | Description |
| ----- | ---- | -------- | ----------- |
| `userId` | `string` | yes | Matched user's UUID. |
| `username` | `string` | yes | Exact account username. |
| `displayName` | `string \| null` | yes | Filtered according to target's `visibility_display_name` and viewer relationship (`null` if hidden or `blocked_by_me`). |
| `avatarColor` | `ProfileAvatarColor \| null` | yes | Filtered according to target's `visibility_avatar` and viewer relationship (`null` if hidden or `blocked_by_me`). |
| `isSelf` | `boolean` | yes | `true` when the searched username belongs to the authenticated caller (FR4). |
| `relationship` | `ProfileRelationshipSummary \| null` | yes | Relationship summary for non-self accounts; `null` when `isSelf` is `true`. |

```text
{
  "user": {
    "userId": "3f9a1b00-2222-4333-8444-555566667777",
    "username": "alice",
    "displayName": "Alice Silva",
    "avatarColor": "violet",
    "isSelf": false,
    "relationship": {
      "status": "none",
      "requestId": null,
      "message": null,
      "createdAt": null
    }
  }
}
```

#### `FriendItem`, `FriendRequestItem`, `BlockedUserItem`, and `FriendshipSummary`

| Contract | Fields | Description |
| -------- | ------ | ----------- |
| `FriendItem` | `userId`, `username`, `displayName` (`string \| null`), `avatarColor` (`ProfileAvatarColor \| null`), `friendsSince` (ISO-8601) | Accepted active friend with `friend`-level privacy filtering on `displayName` and `avatarColor`. |
| `FriendRequestItem` | `id`, `direction` (`'incoming' \| 'sent'`), `user: { userId, username, displayName, avatarColor }`, `message` (`string \| null`), `createdAt` | Pending request with `authenticated`-level (`public` only) privacy filtering on the counterparty preview. |
| `BlockedUserItem` | `userId`, `username`, `blockedAt` (ISO-8601) | Private blocked-user entry omitting all profile fields (`displayName`, `avatarColor`, `email`). |
| `FriendshipSummary` | `pendingIncomingCount` (`number`), `friendsCount` (`number`) | Lightweight counts for header badge and Friends hub indicators. |

```text
{
  "pendingIncomingCount": 2,
  "friendsCount": 5
}
```

#### `ApiErrorResponse` - friendship error codes

| Code | HTTP | MessageKey | Meaning |
| ---- | ---- | ---------- | ------- |
| `UNAUTHORIZED` | `401` | `auth.unauthorized` | Missing, invalid, or expired session cookie. |
| `NOT_FOUND` | `404` | `friendships.userNotFound` | Username/user does not exist, target is inactive, or target blocked caller (identical message for all three). |
| `NOT_FOUND` | `404` | `friendships.requestNotFound` | Pending friend request does not exist or caller is not authorized to act on it. |
| `NOT_FOUND` | `404` | `friendships.notFriends` | Target user is not currently an accepted friend. |
| `NOT_FOUND` | `404` | `friendships.blockNotFound` | Target user is not currently blocked by caller. |
| `VALIDATION_ERROR` | `400` | `friendships.invalidUsernameLookup` | Lookup query parameter `username` is missing or empty after normalization. |
| `VALIDATION_ERROR` | `400` | `friendships.invalidUserId` | Target user ID is not a valid UUID. |
| `VALIDATION_ERROR` | `400` | `friendships.invalidRequestId` | Request ID is not a valid UUID. |
| `VALIDATION_ERROR` | `400` | `friendships.messageTooLong` | Optional invite message is non-string or exceeds 200 characters. |
| `VALIDATION_ERROR` | `400` | `friendships.cannotTargetSelf` | Caller attempted to send a friend request to or block themselves. |
| `CONFLICT` | `409` | `friendships.alreadyFriends` | Users are already accepted friends. |
| `CONFLICT` | `409` | `friendships.requestAlreadySent` | Caller already has a pending outgoing invite to this user. |
| `CONFLICT` | `409` | `friendships.incomingRequestExists` | Target already sent a pending invite to caller (prompting caller to accept it instead). |
| `CONFLICT` | `409` | `friendships.userBlockedByMe` | Caller currently has target blocked and must unblock before inviting. |

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "This user has already sent you a friend request. Accept their incoming request instead."
  }
}
```

### API endpoints

#### Overview

| Method | Route | Description |
| ------ | ----- | ----------- |
| `GET` | `/api/friendships/summary` | Retrieve pending incoming request count and accepted friends count for the authenticated user. |
| `GET` | `/api/friendships/lookup` | Exact case-insensitive `@username` lookup returning a privacy-filtered preview and relationship status. |
| `GET` | `/api/friends` | List accepted active friends for the authenticated user. |
| `DELETE` | `/api/friends/:userId` | Unfriend an accepted friend atomically (invoking cleanup hooks). |
| `GET` | `/api/friend-requests` | List pending incoming and sent friend requests for the authenticated user. |
| `POST` | `/api/friend-requests` | Send a pending friend request with an optional message (`<= 200` chars). |
| `POST` | `/api/friend-requests/:requestId/accept` | Accept a pending incoming friend request atomically. |
| `POST` | `/api/friend-requests/:requestId/decline` | Decline and remove a pending incoming friend request. |
| `DELETE` | `/api/friend-requests/:requestId` | Cancel and remove a pending outgoing friend request. |
| `GET` | `/api/blocks` | List users blocked by the authenticated user. |
| `POST` | `/api/blocks` | Block an active user, atomically removing friendships, pending invites, and downstream links. |
| `DELETE` | `/api/blocks/:userId` | Unblock a previously blocked user (restoring relationship to `none`). |

> All endpoints require `requireAuth` (`401 UNAUTHORIZED` when unauthenticated) and support `?lang=en` / `?lang=pt-BR` (or `Accept-Language`) for localized error messages.

---

#### `GET /api/friendships/summary`

Returns lightweight counts for the authenticated user's header navigation badge and Friends hub.

**Query parameters**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `lang` | `string` | `en` | Optional locale override (`en` or `pt-BR`). |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `FriendshipSummary` | Authenticated user session. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |

**Example - success**

```http
GET /api/friendships/summary?lang=en
```

Returns `{ "pendingIncomingCount": 2, "friendsCount": 5 }` (matches `FriendshipSummary` under Data models).

---

#### `GET /api/friendships/lookup`

Performs an exact case-insensitive lookup against `LOWER(users.username)` after trimming whitespace and stripping a single optional leading `@`. Never performs prefix, substring, or wildcard matching.

**Query parameters**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `username` | `string` | `-` | Required. Non-empty after trim and optional single leading `@` strip. |
| `lang` | `string` | `en` | Optional locale override (`en` or `pt-BR`). |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ user: UsernameLookupResult }` | Exact active user matched (including self with `isSelf: true`, or `blocked_by_me` with null profile fields). |
| `400` | `ApiErrorResponse` | Missing or blank `username`. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Username does not exist, belongs to an inactive user, or belongs to a user who blocked the caller. |

**Example - success**

```http
GET /api/friendships/lookup?username=@Alice&lang=en
```

Returns `{ "user": { ... } }` matching `UsernameLookupResult` under Data models.

**Example - not found / partial / inactive / blocked by target**

```http
GET /api/friendships/lookup?username=ali&lang=en
```

```text
{
  "error": {
    "code": "NOT_FOUND",
    "message": "User not found."
  }
}
```

> Partial usernames (like `ali`), unknown usernames, inactive accounts, and accounts that blocked the caller all return this exact `404` envelope.

---

#### `GET /api/friends` and `DELETE /api/friends/:userId`

`GET /api/friends` lists the authenticated user's accepted active friends ordered alphabetically by visible display name / username. `DELETE /api/friends/:userId` atomically removes the mutual friendship and runs registered `RelationshipCleanupHook`s.

**Path parameters (`DELETE`)**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `userId` | `string` | `-` | Required. Valid UUID of an existing accepted friend. |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ friends: FriendItem[] }` | `GET` succeeds (empty array `[]` when user has no friends). |
| `204` | *(empty)* | `DELETE` succeeds and revokes friendship. |
| `400` | `ApiErrorResponse` | `userId` is not a valid UUID. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Target is not currently an accepted friend (`friendships.notFriends`). |

**Example - empty list**

```http
GET /api/friends
```

```text
{
  "friends": []
}
```

---

#### `GET /api/friend-requests`

Returns both pending `incoming` and `sent` friend requests for the authenticated user, ordered newest-first (`created_at DESC`) and filtering out deactivated counterparties.

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ incoming: FriendRequestItem[], sent: FriendRequestItem[] }` | Authenticated caller. |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |

**Example - success**

```http
GET /api/friend-requests
```

```text
{
  "incoming": [
    {
      "id": "c1f8a2d0-44b1-49e2-90c4-112233445566",
      "direction": "incoming",
      "user": { "userId": "3f9a1b00-2222-4333-8444-555566667777", "username": "alice", "displayName": "Alice Silva", "avatarColor": "violet" },
      "message": "Hey, it's Alice from English class!",
      "createdAt": "2026-12-11T21:10:00.000Z"
    }
  ],
  "sent": []
}
```

---

#### `POST /api/friend-requests`

Creates a pending outgoing friend request from the authenticated user to an active non-blocked target user.

**Body**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `targetUserId` | `string` | `-` | Required. Valid UUID of another active user. |
| `message` | `string \| null` | `null` | Optional. Trimmed, max 200 characters; empty string clears to `null`. |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `201` | `{ request: FriendRequestItem }` | Pending invite created. |
| `400` | `ApiErrorResponse` | Invalid UUID, self-invite (`friendships.cannotTargetSelf`), or message > 200 chars (`friendships.messageTooLong`). |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Target user does not exist, is inactive, or has blocked the caller (`friendships.userNotFound`). |
| `409` | `ApiErrorResponse` | Already friends, duplicate outgoing invite, incoming invite already pending, or caller blocked target. |

**Example - validation error**

```http
POST /api/friend-requests?lang=pt-BR
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A mensagem do convite deve ter no máximo 200 caracteres."
  }
}
```

---

#### `POST /api/friend-requests/:requestId/accept`, `POST /api/friend-requests/:requestId/decline`, and `DELETE /api/friend-requests/:requestId`

- `POST .../accept`: Recipient atomically deletes the pending request row and inserts the canonical mutual row in `user_friendships`.
- `POST .../decline`: Recipient deletes the pending incoming request row.
- `DELETE /api/friend-requests/:requestId`: Sender deletes the pending outgoing request row.

**Path parameters**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `requestId` | `string` | `-` | Required. Valid UUID of a pending request owned by the caller in the corresponding role (`recipient` for accept/decline; `sender` for cancel). |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ status: 'accepted' }` or `{ status: 'declined' }` | Accept or decline succeeds. |
| `204` | *(empty)* | Cancel (`DELETE`) succeeds. |
| `400` | `ApiErrorResponse` | Invalid UUID (`friendships.invalidRequestId`). |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Request does not exist, already resolved, or caller is not the authorized sender/recipient (`friendships.requestNotFound`). |

---

#### `GET /api/blocks`, `POST /api/blocks`, and `DELETE /api/blocks/:userId`

- `GET /api/blocks`: Lists users currently blocked by the authenticated caller ordered newest-first.
- `POST /api/blocks`: Atomically inserts `(blocker_id, blocked_id)` (idempotent if already blocked), removes any mutual friendship, deletes any pending friend requests in either direction, and runs registered `RelationshipCleanupHook`s.
- `DELETE /api/blocks/:userId`: Removes the block record, restoring relationship state to `none` without recreating any prior friendship.

**Body (`POST /api/blocks`)**

| Parameter | Type | Default | Rules |
| --------- | ---- | ------- | ----- |
| `targetUserId` | `string` | `-` | Required. Valid UUID of another active user (`!== auth.user.id`). |

**Responses**

| Status | Body | When |
| ------ | ---- | ---- |
| `200` | `{ blocks: BlockedUserItem[] }` | `GET /api/blocks` succeeds. |
| `201` | `{ block: BlockedUserItem }` | `POST /api/blocks` succeeds. |
| `204` | *(empty)* | `DELETE /api/blocks/:userId` succeeds. |
| `400` | `ApiErrorResponse` | Invalid UUID or self-block (`friendships.cannotTargetSelf`). |
| `401` | `ApiErrorResponse` | Unauthenticated caller. |
| `404` | `ApiErrorResponse` | Target user does not exist or is inactive on `POST` (`friendships.userNotFound`), or block record absent on `DELETE` (`friendships.blockNotFound`). |

---

## Integration points

- **Delivery 1 (`prd-user-profile-privacy`):**
  - `registerApiRouters.ts` passes `new FriendshipRelationshipResolver(friendshipRepo)` into `UserProfileService`, activating live `friends` visibility and block isolation without changing `UserProfileRoutes`.
  - `UserProfileView` passes `ProfileRelationshipActions` into `ProfileHeaderCard`'s reserved `actionSlot`, and renders a clean blocked-by-me notice + **Unblock** action when `profile.relationship.status === 'blocked_by_me'`.
- **Existing Auth & Common UI (`requireAuth`, `ProtectedRoute`, `ConfirmDialog`, `ProfileAvatar`, `Header`):**
  - All new endpoints use `requireAuth`; `/friends` uses `ProtectedRoute`.
  - Unfriend and Block confirmations reuse `ConfirmDialog`; avatars reuse `ProfileAvatar`.
- **Forward Compatibility Hooks (Deliveries 3, 4, and 5):**
  - `FriendshipService` accepts an optional `cleanupHooks: RelationshipCleanupHook[]` array invoked inside `unfriend` and `blockUser` transactions so Delivery 3 (`prd-friend-circles`), Delivery 4 (`prd-shared-lists`), and Delivery 5 (`prd-series-sharing-inbox`) can atomically purge circle memberships, direct list shares, and pending inbox recommendations on friendship termination.
- **External APIs:** None. Friendship operations never call TVmaze.

## Testing approach

Target coverage: **≥ 80%** across statements, branches, functions, and lines in both `backend/` and `frontend/` (enforced by Vitest thresholds per `AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| UT-01 | `friendshipValidation` validates exact username lookup, UUIDs, and optional 200-char message | AC-01, AC-02 | Normalizes `@Username` cleanly, rejects blank lookup, rejects non-UUIDs, trims optional message (clearing blank to `null`), and rejects messages > 200 chars with `friendships.messageTooLong`. |
| UT-02 | `FriendshipService` enforces lookup rules, invite state transitions, unfriend, block/unblock, and cleanup hooks | AC-01, AC-02, AC-03, AC-04, AC-05 | Rejects self-invite, duplicate invite, incoming-request conflict, already-friends conflict, and self-block; returns identical `404` for unknown/inactive/blocked-by-target; forwards `cleanupHooks` on unfriend and block. |
| UT-03 | `userProfileVisibility` & `UserProfileService` with `FriendshipRelationshipResolver` enforce `friends`, `blocked_by_me`, and `blocked_by_target` | AC-03, AC-04, AC-05 | Reveals `friends` fields only for `friend`; returns null-fields `PublicUserProfile` + `blocked_by_me` without querying stats/subscriptions when viewer blocked target; throws `404 profile.notFound` when target blocked viewer. |
| UT-04 | `friendshipApi` sends authenticated requests with locale and normalizes error envelopes | AC-01, AC-02, AC-05 | Calls all friendship/request/lookup/block/summary endpoints with proper HTTP methods, encoded query/path params, and `lang`, propagating `ApiClientError`. |
| UT-05 | `FriendshipSummaryContext` & `Header` render discreet pending badge on login/navigation and update on refresh without background polling | AC-06, AC-07 | Displays badge with accessible label when `pendingIncomingCount > 0`, hides badge when `0` or unauthenticated, and refreshes immediately on `refreshSummary()` without creating `setInterval`. |
| UT-06 | `FriendsView` tabs, `FriendInviteModal`, and `ProfileRelationshipActions` component tests | AC-01, AC-02, AC-03, AC-04, AC-05, AC-07 | Validates exact lookup feedback, invite message validation (0/200 counter), accept/decline/cancel/unfriend/block/unblock actions, confirmation dialogs, `blocked_by_me` profile notice, and `en`/`pt-BR` copy. |

Unit tests use in-memory fake `FriendshipStore` and mocked API clients (zero database/network I/O), following FIRST principles and AAA structure.

### Integration tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| IT-01 | Reversible migration `1765000000000_user-friendships` schema, constraints, and rollback | AC-02, AC-05 | `up` creates all 3 tables; PostgreSQL rejects self-referential rows, `user_low_id >= user_high_id`, dual opposite-direction requests, and >200-char messages (`23514`/`23505`); `down` drops all 3 tables cleanly; re-running `up` succeeds. |
| IT-02 | Exact username lookup (`GET /api/friendships/lookup`) and anti-enumeration `404` | AC-01, AC-05 | Exact case-insensitive match (with/without `@`) returns privacy-filtered preview; self returns `isSelf: true`; partial username, unknown username, inactive account, and blocked-by-target return identical `404` body. |
| IT-03 | Full invite lifecycle (`POST/GET/accept/decline/cancel`) & `GET /api/friendships/summary` badge counts | AC-02, AC-03, AC-06 | Sending invite increments recipient's `pendingIncomingCount`; conflict checks reject duplicates/reverse invites/already-friends; cancelling or declining deletes row and decrements count; accepting creates mutual friendship atomically and activates `friends` visibility on `GET /api/profiles/:username`. |
| IT-04 | Unfriend, transactional block/unblock, profile isolation, and `RelationshipCleanupHook` invocation | AC-04, AC-05 | Unfriend removes mutual row, invokes cleanup hooks, and hides `friends` profile sections; block atomically removes friendship + pending requests in both directions, hides blocker with `404` on lookup/profile/invite, shows `blocked_by_me` minimal profile to blocker, and unblock restores status `none` without re-friending. |

Integration tests run against the isolated PostgreSQL `TEST_DATABASE_URL` (`next_binge_watch_test`) via Supertest + `openTestDatabase()`.

### E2E tests

| ID | Test case name | Acceptance criteria | Expected result |
| -- | -------------- | ------------------- | --------------- |
| E2E-01 | Exact username lookup (vs partial/inactive) and friend invite with optional message + cancel/decline + header badge | AC-01, AC-02, AC-06 | User A finds User B only by exact username, sends invite with note, sees it in **Sent**; User B sees badge `1` on **Friends**, declines (badge disappears); User A re-invites and cancels cleanly. |
| E2E-02 | Accept friend request activates live `friends`-only profile sections; unfriend revokes access | AC-03, AC-04, AC-06 | User A sees User B's `friends`-only `bio`/`stats`/`subscriptions` hidden before accept, immediately visible after User B accepts, and immediately hidden again after User A confirms **Unfriend**. |
| E2E-03 | Block removes friendship/requests, enforces `404` isolation on blocked user, and unblock restores `none` | AC-05 | Blocking removes friendship and moves user to **Blocked**; blocked user gets `User not found` (`404`) on lookup and `/u/:blocker`; blocker sees blocked notice on `/u/:blocked` and clicks **Unblock** restoring `none`. |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375px` mobile & `1280px+` desktop) `/friends` hub and `/u/:username` actions | AC-07 | Switching locale updates all tabs, badges, modals, and errors cleanly with zero horizontal overflow across viewports. |

E2E tests run via Playwright (`cd e2e && npx playwright test user-friendships.spec.ts`) against the built backend and frontend using `TEST_DATABASE_URL`.

## Development sequencing

### Build order

1. **Database migration & test DB reset:** Create `1765000000000_user-friendships.ts`, update `testDatabase.ts`, and verify schema/constraints/rollback (`IT-01`).
2. **Backend domain types, i18n, validation & profile visibility evolution:** Implement `types/friendship.ts`, evolve `types/userProfile.ts` + `userProfileVisibility.ts` + `userProfileService.ts`, add `i18n/friendshipMessages.ts` (+ `messageKey.ts`/`enMessages.ts`/`ptBrMessages.ts`), and implement `friendshipValidation.ts` with unit tests (`UT-01`, `UT-03`).
3. **Backend repository, resolver, service & HTTP routes:** Implement `friendshipQueries.ts`, `friendshipRowMapper.ts`, `friendshipRepository.ts`, `friendshipRelationshipResolver.ts`, `friendshipService.ts`, `friendshipRoutes.ts`, wire into `registerApiRouters.ts`, and verify `UT-02`, `IT-02`, `IT-03`, `IT-04`.
4. **Frontend types, API client, i18n, summary context & hooks:** Implement `types/friendship.ts`, update `types/userProfile.ts`, create `services/friendshipApi.ts`, `i18n/friendshipEn.ts` & `friendshipPtBR.ts` (+ `en.ts`/`ptBR.ts`), `FriendshipSummaryContext.tsx` + `useFriendshipSummary.ts`, `useFriendsHub.ts`, and `useUsernameLookup.ts` with unit tests (`UT-04`, `UT-05`).
5. **Frontend UI (`/friends`, header badge & `/u/:username` relationship bar):** Implement `FriendInviteModal`, `ProfileRelationshipActions`, `FriendsTabBar`, `MyFriendsPanel`, `FriendRequestsPanel`, `AddFriendPanel`, `BlockedUsersPanel`, `FriendsView`, update `Header.tsx`, `UserProfileView.tsx`, and `App.tsx`, and verify `UT-06`, lint, typecheck, and build.
6. **Playwright E2E tests & full regression:** Implement `e2e/helpers/friendshipHelper.ts` and `e2e/user-friendships.spec.ts` (`E2E-01`–`E2E-04`) and run full backend, frontend, and Playwright suites.

### Technical dependencies

- Local PostgreSQL 18.7 (`backend/compose.yaml`) running with Delivery 1 (`1764900000000_user-profiles.ts`) applied.
- Delivery 1's `user_profiles` table, `UserProfileService`, `ProfileHeaderCard` (`actionSlot`), `ProfileAvatar`, and `ConfirmDialog`.
- No external API or third-party dependencies.

## Monitoring and observability

- Reuse the existing centralized JSON `logger` (`backend/src/config/logger.ts`) and `GET /health`.
- Log structured audit events without logging PII (`message` text, `email`, or session tokens):
  - `logger.info('Friend request sent', { senderId, recipientId, requestId })`
  - `logger.info('Friend request accepted', { recipientId, senderId, requestId })`
  - `logger.info('Friend request declined', { recipientId, requestId })`
  - `logger.info('Friend request cancelled', { senderId, requestId })`
  - `logger.info('Friendship removed', { userId, friendUserId })`
  - `logger.info('User blocked', { blockerId, blockedId })`
  - `logger.info('User unblocked', { blockerId, blockedId })`
- `400` / `401` / `404` / `409` responses are logged as `warn` and `5xx` as `error` automatically by `errorMiddleware`.

## Technical considerations

### Key decisions

- **Embedding `relationship` in `PublicUserProfile`:** Eliminates a second round-trip on `/u/:username`, guarantees atomic consistency between relationship status and visibility-filtered fields, and cleanly represents `blocked_by_me` (all profile fields `null` + `Unblock` action) while keeping `blocked_by_target` as an indistinguishable `404`.
- **Active-only `friend_requests` table (delete on accept/decline/cancel/block):** Keeps pending invite uniqueness enforceable by a simple pair index `UNIQUE (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))`, avoids stale history bloat, and makes re-inviting after decline/cancel effortless.
- **Canonical friendship ordering (`user_low_id < user_high_id`):** Guarantees at most one row per mutual friendship at the database level without triggers or duplicate mirrored rows.
- **Navigation- and action-triggered badge sync (no periodic polling):** Avoids unnecessary background HTTP timers while keeping the header **Friends** badge accurate on sign-in, route transitions, and immediate mutation completions via `FriendshipSummaryContext`.
- **Transactional `RelationshipCleanupHook[]` extension point:** Allows Delivery 3 (`prd-friend-circles`), Delivery 4 (`prd-shared-lists`), and Delivery 5 (`prd-series-sharing-inbox`) to register atomic cleanup callbacks without coupling Delivery 2's repository to future tables.

### Known risks

- **Concurrent dual friend requests (User A invites User B at the exact same millisecond User B invites User A):** Mitigated by `UNIQUE (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))` in PostgreSQL; the repository maps PostgreSQL `23505` unique violation cleanly to `409 CONFLICT`.
- **Race between request acceptance and blocking/cancelling:** Mitigated by executing `acceptRequest` inside a transaction that performs `DELETE FROM friend_requests WHERE id = $1 AND recipient_id = $2 RETURNING sender_id` first; if 0 rows return, it throws `404 friendships.requestNotFound` cleanly without creating an orphaned friendship.
- **File and component size limits (≤ 100 lines/file, ≤ 30 lines/function):** Mitigated by splitting `/friends` tabs into dedicated panel components, separating query constants/row mappers/validators, and encapsulating hook state cleanly from the outset.

### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/`:

- **`.agents/rules/code-standards.md`:** Zero unnecessary comments; every `.ts`/`.tsx` file strictly ≤ 100 lines and every function/method/component ≤ 30 lines; ≤ 3 parameters per function; guard clauses (max 3 nesting levels); zero blank lines inside functions; named constants for limits (`200`), statuses, and patterns; no secrets in code.
- **`.agents/rules/javascript-typescript.md`:** `const` by default, strict `===`/`!==`, zero `any`, explicit types and `Promise<T>` return types, simple ternaries only, immutable updates, `unknown` error handling, ESLint + typecheck + build verification.
- **`.agents/rules/node.md`:** Exclusively `async/await` non-blocking PostgreSQL I/O, centralized `logger` without PII, unidirectional imports (`routes → services → data`, shared `types/`), zero circular dependencies, separate lockfiles preserved.
- **`.agents/rules/folder-structure.md`:** Strict `frontend/`, `backend/`, and `e2e/` separation; backend `routes → services → data`; frontend `views → components/hooks → services`; unit/integration tests co-located under `src/` and E2E specs under `e2e/`.
- **`.agents/rules/tests.md`:** Mandatory ≥ 80% coverage across Vitest suites (unit + integration) plus Playwright E2E tests following FIRST principles, AAA structure, and the testing pyramid.

### Skill compliance

- **`.agents/skills/react/SKILL.md`:** Applicable to all new and modified frontend files (`FriendsView`, `components/friends/*`, `UserProfileView`, `Header`, `FriendshipSummaryContext`, `useFriendsHub`, `useUsernameLookup`). All components stay ≤ 30 lines with explicit props, semantic HTML, WCAG 2.1 Level AA ARIA (`tablist`/`tab`/`tabpanel`, focus-trapped modals, accessible badge labels), zero unnecessary `useEffect`/memoization, and Cyber-Neon Tailwind tokens.

### Relevant and dependent files

#### Existing files modified
- `backend/src/data/testDatabase.ts`
- `backend/src/types/userProfile.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/userProfileVisibility.ts`
- `backend/src/services/userProfileVisibility.test.ts`
- `backend/src/services/userProfileService.ts`
- `backend/src/services/userProfileService.test.ts`
- `backend/src/routes/userProfileRoutes.test.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/types/userProfile.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/layoutAndCommon.test.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/views/UserProfileView.test.tsx`
- `frontend/src/App.tsx`

#### New files
- `backend/migrations/1765000000000_user-friendships.ts`
- `backend/src/types/friendship.ts`
- `backend/src/i18n/friendshipMessages.ts`
- `backend/src/data/friendshipQueries.ts`
- `backend/src/data/friendshipRowMapper.ts`
- `backend/src/data/friendshipRepository.ts`
- `backend/src/data/migrationFriendships.test.ts`
- `backend/src/services/friendshipValidation.ts`
- `backend/src/services/friendshipValidation.test.ts`
- `backend/src/services/friendshipRelationshipResolver.ts`
- `backend/src/services/friendshipService.ts`
- `backend/src/services/friendshipService.test.ts`
- `backend/src/routes/friendshipRoutes.ts`
- `backend/src/routes/friendshipRoutes.test.ts`
- `frontend/src/types/friendship.ts`
- `frontend/src/services/friendshipApi.ts`
- `frontend/src/services/friendshipApi.test.ts`
- `frontend/src/i18n/friendshipEn.ts`
- `frontend/src/i18n/friendshipPtBR.ts`
- `frontend/src/hooks/friendshipSummaryContextValue.ts`
- `frontend/src/hooks/FriendshipSummaryContext.tsx`
- `frontend/src/hooks/useFriendshipSummary.ts`
- `frontend/src/hooks/useFriendsHub.ts`
- `frontend/src/hooks/useUsernameLookup.ts`
- `frontend/src/components/friends/FriendInviteModal.tsx`
- `frontend/src/components/friends/ProfileRelationshipActions.tsx`
- `frontend/src/components/friends/FriendsTabBar.tsx`
- `frontend/src/components/friends/MyFriendsPanel.tsx`
- `frontend/src/components/friends/FriendRequestsPanel.tsx`
- `frontend/src/components/friends/AddFriendPanel.tsx`
- `frontend/src/components/friends/BlockedUsersPanel.tsx`
- `frontend/src/views/FriendsView.tsx`
- `frontend/src/views/FriendsView.test.tsx`
- `e2e/helpers/friendshipHelper.ts`
- `e2e/user-friendships.spec.ts`
