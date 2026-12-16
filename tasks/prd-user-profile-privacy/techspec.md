# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **User Profile & Granular Privacy Controls** (**Delivery 1 of the User Profiles, Friendships & Sharing Roadmap**), derived from [prd.md](prd.md). It introduces a PostgreSQL `user_profiles` table via a reversible `node-pg-migrate` migration (one-to-one with `users(id)` via `ON DELETE CASCADE`, backfilling all existing accounts) with privacy-first column defaults (`display_name` and `avatar` default to `'public'`; `bio`, `country`, `member_since`, `stats`, and `subscriptions` default to `'private'`). Newly created accounts and the seeded initial admin automatically initialize their profile record transactionally alongside primary lists.

The backend exposes authenticated-only endpoints at `GET /api/profile`, `PATCH /api/profile`, and `GET /api/profiles/:username` (avoiding any collision with a user named `me`), enforcing server-side visibility filtering before JSON serialization through an injectable `ViewerRelationshipResolver` (`owner` | `friend` | `authenticated` | `blocked`) so Delivery 2 (`prd-user-friendships`) can plug in live friendship and block lookups without modifying profile filtering logic. Unauthorized or hidden fields and sections are strictly omitted (`null`) and never queried unnecessarily (`stats` and `subscriptions` queries execute only when permitted for the viewer), while `email`, `role`, and the raw `visibility` map are never serialized in non-owner responses. On the frontend, a protected `/u/:username` route (`UserProfileView`) and an accessible **Edit Profile & Privacy** modal deliver the Cyber-Neon bilingual (`en` / `pt-BR`) experience with navigation access from `AccountMenu`.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1764900000000_user-profiles.ts` (new):** Reversible migration creating `user_profiles` with `user_id` PK/FK (`ON DELETE CASCADE`), length/regex/enum `CHECK` constraints, privacy-first defaults, and an idempotent backfill for existing `users`.
- **`backend/src/data/userProfileSeed.ts` (new), `backend/src/data/initialAdminSeed.ts` (modified), `backend/src/data/userRepository.ts` (modified), `backend/src/data/testDatabase.ts` (modified):** Adds `ensureUserProfileForUser(runner, userId)` called inside `seedInitialAdmin` and `UserRepository.createWithPrimaryLists`, and includes `user_profiles` in `resetTestDatabase` `TRUNCATE TABLE ... CASCADE`.
- **`backend/src/types/userProfile.ts` (new):** Defines `ProfileVisibility`, `ProfileAvatarColor`, `ProfileVisibilityKey`, `ProfileVisibilitySettings`, `UserProfileStats`, `ProfileSubscriptionItem`, `StoredUserProfile`, `OwnerUserProfile`, `PublicUserProfile`, `UserProfile`, `UpdateUserProfileInput`, `ViewerRelationship`, `ViewerRelationshipResolver`, and response envelopes.
- **`backend/src/i18n/userProfileMessages.ts` (new), `backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `profile.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/userProfileQueries.ts` (new) & `backend/src/data/userProfileRowMapper.ts` (new):** SQL query constants and pure row mappers for profile records, watching stats aggregation (`watchlist_items` + `watched_episodes`), and active streaming subscriptions (`user_streaming_subscriptions` JOIN `streaming_services`, omitting private billing fields).
- **`backend/src/data/userProfileRepository.ts` (new):** PostgreSQL repository implementing `UserProfileStore` (`findByUserId`, `findByLowerUsername`, `updateForUser`, `getWatchingStats`, `listActiveSubscriptions`).
- **`backend/src/services/userProfileValidation.ts` (new):** Pure validators enforcing `displayName <= 60`, `bio <= 280`, curated 8-color `avatarColor`, uppercase ISO 3166-1 alpha-2 `country` (`^[A-Z]{2}$`), strict visibility enum keys/values, non-empty patch checks, and username normalization (trimming + stripping optional single leading `@`).
- **`backend/src/services/userProfileVisibility.ts` (new):** Pure helper module exporting `DEFAULT_VIEWER_RELATIONSHIP_RESOLVER`, `canViewField(visibility, relationship)`, and `buildPublicProfile(record, extras, relationship)` to guarantee zero leakage of hidden fields, `email`, or raw visibility maps.
- **`backend/src/services/userProfileService.ts` (new):** Domain service coordinating `getOwnProfile`, `getProfileByUsername`, and `updateOwnProfile`, conditional lazy loading of `stats` and `subscriptions` only when permitted, indistinguishable `404` for unknown/inactive/blocked accounts, and structured audit logging.
- **`backend/src/routes/userProfileRoutes.ts` (new) & `backend/src/registerApiRouters.ts` (modified):** Mounts `requireAuth`-protected `GET /api/profile`, `PATCH /api/profile`, and `GET /api/profiles/:username` and wires `UserProfileService` into Express.

#### Frontend (`frontend/`)

- **`frontend/src/types/userProfile.ts` (new):** Frontend DTO contracts mirroring the backend JSON shapes (`OwnerUserProfile`, `PublicUserProfile`, `UserProfile`, `UpdateUserProfileInput`).
- **`frontend/src/services/userProfileApi.ts` (new):** HTTP client encapsulating `GET /api/profile`, `PATCH /api/profile`, and `GET /api/profiles/:username` via `apiRequest`.
- **`frontend/src/i18n/userProfileEn.ts`, `frontend/src/i18n/userProfilePtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` localization for profile labels, visibility options/badges, stats tiles, empty/private/not-found states, edit form controls, and validation feedback.
- **`frontend/src/components/profile/userProfileUtils.ts` (new):** Pure helpers computing avatar initials (from visible `displayName` or `username`), formatting `memberSince` by locale, detecting whether a non-owner profile has any visible details beyond `@username`, and validating edit form fields client-side.
- **`frontend/src/hooks/useUserProfile.ts` (new):** Custom hook managing profile fetch by route `:username`, `loading`, `notFound`, `error`, `saving`, and `updateProfile` persistence with immediate state sync.
- **`frontend/src/components/profile/ProfileAvatar.tsx` (new):** Displays initials circle styled with `LIST_COLOR_STYLES` when `avatarColor !== null`, or a neutral generic silhouette icon when `avatarColor === null`.
- **`frontend/src/components/profile/ProfileVisibilityBadge.tsx` (new):** Compact owner-only visibility indicator pill (`Private` / `Friends` / `Public`) with Lucide icons (`Lock`, `Users`, `Globe`).
- **`frontend/src/components/profile/ProfileHeaderCard.tsx` (new):** Renders identity card (avatar, display name, `@username`, country badge, member-since date, bio, owner visibility badges, **Edit Profile & Privacy** trigger, and a reserved action slot for Delivery 2 friendship actions).
- **`frontend/src/components/profile/ProfileStatsCard.tsx` (new) & `ProfileSubscriptionsCard.tsx` (new):** Renders watching statistics tiles and active streaming subscription cards (reusing `StreamingServiceLogo` and safe `rel="noopener noreferrer"` links), each with owner visibility badges when `isOwner` is true.
- **`frontend/src/components/profile/ProfileEditModal.tsx` (new) & `ProfilePrivacyFields.tsx` (new):** Accessible modal dialog (focus trap, Escape close, focus restoration) grouping **Identity Details** (each paired with its 3-option visibility selector) and **Account Sections Privacy** (`memberSince`, `stats`, `subscriptions`, plus read-only notice that e-mail is always private).
- **`frontend/src/views/UserProfileView.tsx` (new), `frontend/src/components/layout/AccountMenu.tsx` (modified), `frontend/src/App.tsx` (modified):** Registers `<Route path="/u/:username" element={<ProtectedRoute><UserProfileView /></ProtectedRoute>} />`, updates `AccountMenu` with a **My Profile** (`Meu Perfil`) link to `/u/${user.username}`, and coordinates loading, `404` user-not-found, all-private viewer notice, and owner editing.

#### E2E (`e2e/`)

- **`e2e/helpers/userProfileHelper.ts` (new) & `e2e/user-profile-privacy.spec.ts` (new):** Playwright suite validating unauthenticated redirect to `/login`, privacy-first defaults on own profile, editing fields and granular visibility, cross-user viewing with `public` / `friends` / `private` filtering (including raw API payload check for zero leaked fields), all-private profile fallback, inactive/unknown `404` handling, and bilingual responsive layout.

**High-level data flow:**

1. **Profile View Load (`/u/:username`):** Authenticated user visits `/u/:username` → `ProtectedRoute` verifies session → `useUserProfile` calls `GET /api/profiles/:username` → `requireAuth` authenticates caller → `UserProfileService.getProfileByUsername` loads user+profile by `LOWER(username)`, resolves `ViewerRelationship` (`owner` | `friend` | `authenticated` | `blocked`), rejects inactive/missing/blocked with `404`, conditionally queries `stats` and `subscriptions` only if allowed, and returns `OwnerUserProfile` or privacy-filtered `PublicUserProfile`.
2. **Owner Edit & Privacy Update:** Owner opens `ProfileEditModal` → submits changes via `userProfileApi.updateOwnProfile` → `PATCH /api/profile` (`requireAuth`) → `userProfileValidation` validates fields & visibility map → `UserProfileRepository.updateForUser` persists to `user_profiles` → returns refreshed `OwnerUserProfile` updating the view immediately.

## Implementation design

### Primary interfaces

```ts
export type ViewerRelationship = 'owner' | 'friend' | 'authenticated' | 'blocked';

export type ViewerRelationshipResolver = {
  resolve(viewerUserId: string, targetUserId: string): Promise<ViewerRelationship>;
};
```

```ts
export type UserProfileStore = {
  findByUserId(userId: string): Promise<StoredUserProfileRecord | null>;
  findByLowerUsername(lowerUsername: string): Promise<StoredUserProfileRecord | null>;
  updateForUser(userId: string, patch: StoredUserProfilePatch): Promise<StoredUserProfileRecord | null>;
  getWatchingStats(userId: string): Promise<UserProfileStats>;
  listActiveSubscriptions(userId: string): Promise<ProfileSubscriptionItem[]>;
};
```

```ts
export class UserProfileService {
  getOwnProfile(userId: string): Promise<OwnerUserProfile>;
  getProfileByUsername(input: GetProfileByUsernameInput): Promise<UserProfile>;
  updateOwnProfile(userId: string, input: UpdateUserProfileInput): Promise<OwnerUserProfile>;
}
```

```ts
export function getOwnProfile(locale: Locale): Promise<OwnerUserProfile>;
export function getUserProfile(username: string, locale: Locale): Promise<UserProfile>;
export function updateOwnProfile(input: UpdateUserProfileInput, locale: Locale): Promise<OwnerUserProfile>;
```

### Data models

All backend-to-UI JSON contracts use camelCase display-ready shapes. Optional or viewer-restricted fields are normalized to `null` (never returning hidden strings or empty placeholder objects when a section is hidden). `email`, `role`, `passwordHash`, `clientSalt`, and `visibility` are never present on `PublicUserProfile`.

#### `user_profiles` (PostgreSQL table)

| Column                     | Type          | Required | Description                                                                            |
| -------------------------- | ------------- | -------- | -------------------------------------------------------------------------------------- |
| `user_id`                  | `uuid`        | yes      | Primary key and FK referencing `users(id) ON DELETE CASCADE`.                          |
| `display_name`             | `text`        | no       | Optional trimmed display name (`CHECK char_length(display_name) <= 60`).               |
| `bio`                      | `text`        | no       | Optional short bio (`CHECK char_length(bio) <= 280`).                                  |
| `avatar_color`             | `text`        | yes      | Palette token (`cyan`, `violet`, `pink`, `amber`, `emerald`, `orange`, `sky`, `yellow`), default `'cyan'`. |
| `country`                  | `text`        | no       | Optional ISO 3166-1 alpha-2 uppercase code (`CHECK country ~ '^[A-Z]{2}$'`).           |
| `visibility_display_name`  | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'public'`.                                |
| `visibility_avatar`        | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'public'`.                                |
| `visibility_bio`           | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'private'`.                               |
| `visibility_country`       | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'private'`.                               |
| `visibility_member_since`  | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'private'`.                               |
| `visibility_stats`         | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'private'`.                               |
| `visibility_subscriptions` | `text`        | yes      | `'private' | 'friends' | 'public'`, default `'private'`.                               |
| `created_at`               | `timestamptz` | yes      | Record creation timestamp (`DEFAULT NOW()`).                                           |
| `updated_at`               | `timestamptz` | yes      | Last update timestamp (`DEFAULT NOW()`).                                               |

```sql
CREATE TABLE user_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(display_name) <= 60),
  bio text CHECK (bio IS NULL OR char_length(bio) <= 280),
  avatar_color text NOT NULL DEFAULT 'cyan' CHECK (avatar_color IN ('cyan','violet','pink','amber','emerald','orange','sky','yellow')),
  country text CHECK (country IS NULL OR country ~ '^[A-Z]{2}$'),
  visibility_display_name text NOT NULL DEFAULT 'public' CHECK (visibility_display_name IN ('private','friends','public')),
  visibility_avatar text NOT NULL DEFAULT 'public' CHECK (visibility_avatar IN ('private','friends','public')),
  visibility_bio text NOT NULL DEFAULT 'private' CHECK (visibility_bio IN ('private','friends','public')),
  visibility_country text NOT NULL DEFAULT 'private' CHECK (visibility_country IN ('private','friends','public')),
  visibility_member_since text NOT NULL DEFAULT 'private' CHECK (visibility_member_since IN ('private','friends','public')),
  visibility_stats text NOT NULL DEFAULT 'private' CHECK (visibility_stats IN ('private','friends','public')),
  visibility_subscriptions text NOT NULL DEFAULT 'private' CHECK (visibility_subscriptions IN ('private','friends','public')),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
```

#### `ProfileVisibilitySettings` - per-field and per-section privacy configuration

| Field           | Type                | Required | Description                                                          |
| --------------- | ------------------- | -------- | -------------------------------------------------------------------- |
| `displayName`   | `ProfileVisibility` | yes      | Visibility of `displayName` (`private` | `friends` | `public`).      |
| `avatar`        | `ProfileVisibility` | yes      | Visibility of customized `avatarColor` (`private` | `friends` | `public`). |
| `bio`           | `ProfileVisibility` | yes      | Visibility of `bio`.                                                 |
| `country`       | `ProfileVisibility` | yes      | Visibility of `country`.                                             |
| `memberSince`   | `ProfileVisibility` | yes      | Visibility of account creation date (`memberSince`).                 |
| `stats`         | `ProfileVisibility` | yes      | Visibility of `stats` section.                                       |
| `subscriptions` | `ProfileVisibility` | yes      | Visibility of active `subscriptions` section.                        |

```text
{
  "displayName": "public",
  "avatar": "public",
  "bio": "private",
  "country": "private",
  "memberSince": "private",
  "stats": "private",
  "subscriptions": "private"
}
```

#### `UserProfileStats` - live watching summary metrics

| Field             | Type     | Required | Description                                     |
| ----------------- | -------- | -------- | ----------------------------------------------- |
| `totalSeries`     | `number` | yes      | Total series in the owner's watchlist.          |
| `wantToWatch`     | `number` | yes      | Count of series with status `want_to_watch`.    |
| `watching`        | `number` | yes      | Count of series with status `watching`.         |
| `watched`         | `number` | yes      | Count of series with status `watched`.          |
| `watchedEpisodes` | `number` | yes      | Total marked watched episodes across all shows. |

```text
{
  "totalSeries": 18,
  "wantToWatch": 6,
  "watching": 4,
  "watched": 8,
  "watchedEpisodes": 243
}
```

#### `ProfileSubscriptionItem` - non-billing active streaming subscription badge

| Field                             | Type             | Required | Description                                                |
| --------------------------------- | ---------------- | -------- | ---------------------------------------------------------- |
| `id`                              | `string`         | yes      | Subscription UUID.                                         |
| `streamingService.id`             | `string`         | yes      | Streaming service UUID.                                    |
| `streamingService.name`           | `string`         | yes      | Streaming service display name.                            |
| `streamingService.websiteUrl`     | `string`         | yes      | Official HTTP(S) website link.                             |
| `streamingService.logoUrl`        | `string \| null` | yes      | Optional HTTP(S) logo URL (`null` renders monogram).       |
| `streamingService.isActive`       | `boolean`        | yes      | Whether catalog service is currently active.               |

```text
{
  "id": "b6d902a1-2e6b-4fd0-a910-63b4fd3f2210",
  "streamingService": {
    "id": "9f634878-7e65-4e0e-bd8a-3b98a6f68c32",
    "name": "Netflix",
    "websiteUrl": "https://www.netflix.com",
    "logoUrl": null,
    "isActive": true
  }
}
```

#### `OwnerUserProfile` - full profile payload returned to the authenticated owner

| Field           | Type                         | Required | Description                                                  |
| --------------- | ---------------------------- | -------- | ------------------------------------------------------------ |
| `userId`        | `string`                     | yes      | User UUID.                                                   |
| `username`      | `string`                     | yes      | Unique account username.                                     |
| `isOwner`       | `true`                       | yes      | Discriminator confirming owner context.                      |
| `email`         | `string`                     | yes      | Owner's private e-mail address (owner context only).         |
| `displayName`   | `string \| null`             | yes      | Optional display name.                                       |
| `avatarColor`   | `ProfileAvatarColor`         | yes      | Selected palette token.                                      |
| `bio`           | `string \| null`             | yes      | Optional short bio.                                          |
| `country`       | `string \| null`             | yes      | Optional ISO-2 country code.                                 |
| `memberSince`   | `string`                     | yes      | Account `createdAt` ISO-8601 timestamp.                      |
| `stats`         | `UserProfileStats`           | yes      | Live watching summary metrics.                               |
| `subscriptions` | `ProfileSubscriptionItem[]`  | yes      | Active streaming subscriptions ordered alphabetically.       |
| `visibility`    | `ProfileVisibilitySettings`  | yes      | Current per-field and per-section visibility map.            |
| `updatedAt`     | `string`                     | yes      | Profile `updatedAt` ISO-8601 timestamp.                      |

```text
{
  "profile": {
    "userId": "2d3d4a2d-5e4d-4d2d-9f4e-5c2d9a1c1122",
    "username": "lucas",
    "isOwner": true,
    "email": "lucas@example.com",
    "displayName": "Lucas Martini",
    "avatarColor": "violet",
    "bio": "Sci-fi and mystery binge watcher.",
    "country": "BR",
    "memberSince": "2026-01-10T14:20:00.000Z",
    "stats": {
      "totalSeries": 18,
      "wantToWatch": 6,
      "watching": 4,
      "watched": 8,
      "watchedEpisodes": 243
    },
    "subscriptions": [
      {
        "id": "b6d902a1-2e6b-4fd0-a910-63b4fd3f2210",
        "streamingService": {
          "id": "9f634878-7e65-4e0e-bd8a-3b98a6f68c32",
          "name": "Netflix",
          "websiteUrl": "https://www.netflix.com",
          "logoUrl": null,
          "isActive": true
        }
      }
    ],
    "visibility": {
      "displayName": "public",
      "avatar": "public",
      "bio": "public",
      "country": "friends",
      "memberSince": "private",
      "stats": "public",
      "subscriptions": "friends"
    },
    "updatedAt": "2026-12-11T20:15:00.000Z"
  }
}
```

#### `PublicUserProfile` - privacy-filtered profile payload returned to non-owner authenticated viewers

| Field           | Type                               | Required | Description                                                                          |
| --------------- | ---------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `userId`        | `string`                           | yes      | User UUID.                                                                           |
| `username`      | `string`                           | yes      | Always visible account username.                                                     |
| `isOwner`       | `false`                            | yes      | Discriminator confirming non-owner viewer context.                                   |
| `displayName`   | `string \| null`                   | yes      | Populated only if visible to viewer and set; otherwise `null`.                       |
| `avatarColor`   | `ProfileAvatarColor \| null`       | yes      | Populated only if `avatar` is visible to viewer; `null` triggers neutral silhouette. |
| `bio`           | `string \| null`                   | yes      | Populated only if `bio` is visible to viewer and set; otherwise `null`.              |
| `country`       | `string \| null`                   | yes      | Populated only if `country` is visible to viewer and set; otherwise `null`.          |
| `memberSince`   | `string \| null`                   | yes      | Populated only if `memberSince` is visible to viewer; otherwise `null`.              |
| `stats`         | `UserProfileStats \| null`         | yes      | Populated only if `stats` is visible to viewer; otherwise `null`.                    |
| `subscriptions` | `ProfileSubscriptionItem[] \| null`| yes      | Populated only if `subscriptions` is visible to viewer; otherwise `null`.            |

> **All-private profile degradation:** When a non-owner views a user who restricted all 7 controllable items to `private` (or `friends` when not a friend), all optional fields and sections return `null`, and `email` / `visibility` / `updatedAt` are completely absent from the JSON object.

```text
{
  "profile": {
    "userId": "2d3d4a2d-5e4d-4d2d-9f4e-5c2d9a1c1122",
    "username": "lucas",
    "isOwner": false,
    "displayName": null,
    "avatarColor": null,
    "bio": null,
    "country": null,
    "memberSince": null,
    "stats": null,
    "subscriptions": null
  }
}
```

#### `UpdateUserProfileInput` - owner patch payload

| Field         | Type                                | Required | Description                                                                    |
| ------------- | ----------------------------------- | -------- | ------------------------------------------------------------------------------ |
| `displayName` | `string \| null`                    | no       | Trimmed, max 60 chars; empty string or `null` clears value.                    |
| `bio`         | `string \| null`                    | no       | Trimmed, max 280 chars; empty string or `null` clears value.                   |
| `avatarColor` | `ProfileAvatarColor`                | no       | One of the 8 curated palette color IDs.                                        |
| `country`     | `string \| null`                    | no       | Trimmed uppercase ISO-2 code (`^[A-Z]{2}$`); empty string or `null` clears.    |
| `visibility`  | `Partial<ProfileVisibilitySettings>`| no       | Partial or full visibility updates; each value in `private|friends|public`.    |

```text
{
  "displayName": "Lucas Martini",
  "bio": "Sci-fi and mystery binge watcher.",
  "avatarColor": "violet",
  "country": "BR",
  "visibility": {
    "bio": "public",
    "stats": "public",
    "subscriptions": "friends"
  }
}
```

#### `ApiErrorResponse` - error envelope

| Code               | HTTP  | MessageKey                   | Meaning                                                        |
| ------------------ | ----- | ---------------------------- | -------------------------------------------------------------- |
| `UNAUTHORIZED`     | `401` | `auth.unauthorized`          | Missing, invalid, or expired session cookie.                   |
| `NOT_FOUND`        | `404` | `profile.notFound`           | Username does not exist, target is inactive, or viewer blocked.|
| `VALIDATION_ERROR` | `400` | `profile.invalidUpdate`      | Empty patch body with no valid updatable properties.           |
| `VALIDATION_ERROR` | `400` | `profile.invalidDisplayName` | `displayName` is non-string or exceeds 60 characters.          |
| `VALIDATION_ERROR` | `400` | `profile.invalidBio`         | `bio` is non-string or exceeds 280 characters.                 |
| `VALIDATION_ERROR` | `400` | `profile.invalidAvatarColor` | `avatarColor` is not in the curated 8-color palette.           |
| `VALIDATION_ERROR` | `400` | `profile.invalidCountry`     | `country` is not a valid 2-letter ISO 3166-1 alpha-2 code.     |
| `VALIDATION_ERROR` | `400` | `profile.invalidVisibility`  | `visibility` is not an object, has unknown keys, or bad enum.  |

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Bio must be at most 280 characters."
  }
}
```

### API endpoints

#### Overview

| Method  | Route                     | Description                                                        |
| ------- | ------------------------- | ------------------------------------------------------------------ |
| `GET`   | `/api/profile`            | Retrieve the authenticated user's own full profile and privacy map.|
| `PATCH` | `/api/profile`            | Update the authenticated user's profile attributes and privacy.    |
| `GET`   | `/api/profiles/:username` | Retrieve an active user's profile filtered by viewer relationship. |

---

#### `GET /api/profile`

Returns the authenticated user's own complete profile (`OwnerUserProfile`), including private `email`, all editable fields, full `visibility` settings, live watching statistics, and active streaming subscriptions.

**Query parameters**

| Parameter | Type     | Default | Rules                                          |
| --------- | -------- | ------- | ---------------------------------------------- |
| `lang`    | `string` | `en`    | Optional locale override (`en` or `pt-BR`).    |

**Responses**

| Status | Body                       | When                                    |
| ------ | -------------------------- | --------------------------------------- |
| `200`  | `OwnerUserProfileResponse` | Authenticated active user session.      |
| `401`  | `ApiErrorResponse`         | Caller is unauthenticated.              |

**Example - success**

```http
GET /api/profile?lang=en
```

Returns `{ "profile": { ... } }` matching the `OwnerUserProfile` example documented under Data models.

**Example - unauthenticated**

```http
GET /api/profile
```

```text
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required."
  }
}
```

---

#### `PATCH /api/profile`

Partially or fully updates the authenticated user's own profile attributes and/or granular visibility settings. Only the authenticated owner can mutate their own profile (no target user ID parameter exists).

**Body**

| Parameter     | Type                                 | Default | Rules                                                               |
| ------------- | ------------------------------------ | ------- | ------------------------------------------------------------------- |
| `displayName` | `string \| null`                     | `-`     | Optional. Trimmed; max 60 chars; `""` or `null` clears.             |
| `bio`         | `string \| null`                     | `-`     | Optional. Trimmed; max 280 chars; `""` or `null` clears.            |
| `avatarColor` | `ProfileAvatarColor`                 | `-`     | Optional. One of `cyan`, `violet`, `pink`, `amber`, `emerald`, `orange`, `sky`, `yellow`. |
| `country`     | `string \| null`                     | `-`     | Optional. Trimmed uppercase `^[A-Z]{2}$`; `""` or `null` clears.    |
| `visibility`  | `Partial<ProfileVisibilitySettings>` | `-`     | Optional. Object with valid keys and values in `private|friends|public`. |

> At least one of `displayName`, `bio`, `avatarColor`, `country`, or a non-empty `visibility` object must be present. Unknown keys inside `visibility` are rejected with `400 VALIDATION_ERROR`.

**Responses**

| Status | Body                       | When                                              |
| ------ | -------------------------- | ------------------------------------------------- |
| `200`  | `OwnerUserProfileResponse` | Profile updated successfully.                     |
| `400`  | `ApiErrorResponse`         | Invalid field length, country, color, or privacy. |
| `401`  | `ApiErrorResponse`         | Caller is unauthenticated.                        |

**Example - success**

```http
PATCH /api/profile?lang=en
```

Request body matches `UpdateUserProfileInput`; response matches `OwnerUserProfile`.

**Example - validation error**

```http
PATCH /api/profile?lang=pt-BR
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "O país deve ser um código ISO de 2 letras (ex.: BR, US)."
  }
}
```

---

#### `GET /api/profiles/:username`

Looks up an active user by exact case-insensitive `:username` (stripping an optional single leading `@`). When `:username` resolves to the authenticated caller, returns `OwnerUserProfile` (`isOwner: true`); otherwise evaluates `ViewerRelationshipResolver` and returns a strictly filtered `PublicUserProfile` (`isOwner: false`).

**Path parameters**

| Parameter  | Type     | Default | Rules                                                                |
| ---------- | -------- | ------- | -------------------------------------------------------------------- |
| `username` | `string` | `-`     | Required. Case-insensitive match against `LOWER(users.username)`.    |

**Responses**

| Status | Body                  | When                                                                  |
| ------ | --------------------- | --------------------------------------------------------------------- |
| `200`  | `UserProfileResponse` | Active user found (`OwnerUserProfile` for self, `PublicUserProfile` otherwise). |
| `401`  | `ApiErrorResponse`    | Caller is unauthenticated.                                            |
| `404`  | `ApiErrorResponse`    | Username does not exist, target is inactive (`isActive = false`), or viewer is blocked. |

**Example - success (non-owner authenticated viewer)**

```http
GET /api/profiles/LUCAS?lang=en
```

```text
{
  "profile": {
    "userId": "2d3d4a2d-5e4d-4d2d-9f4e-5c2d9a1c1122",
    "username": "lucas",
    "isOwner": false,
    "displayName": "Lucas Martini",
    "avatarColor": "violet",
    "bio": "Sci-fi and mystery binge watcher.",
    "country": null,
    "memberSince": null,
    "stats": {
      "totalSeries": 18,
      "wantToWatch": 6,
      "watching": 4,
      "watched": 8,
      "watchedEpisodes": 243
    },
    "subscriptions": null
  }
}
```

> Note: In the example above, `country` and `subscriptions` were configured as `friends` and `memberSince` as `private`, so all three return `null` for a non-friend authenticated viewer, while `email` and `visibility` are omitted completely.

**Example - nonexistent or inactive user**

```http
GET /api/profiles/unknown-user?lang=en
```

```text
{
  "error": {
    "code": "NOT_FOUND",
    "message": "User profile not found."
  }
}
```

---

## Integration points

- **Existing Authentication & Session Middleware (`requireAuth`, `ProtectedRoute`, `AuthContext`):** All profile API routes use `requireAuth` (`401` on missing/expired sessions); `/u/:username` uses `ProtectedRoute` to redirect anonymous visitors to `/login`.
- **Existing User Lifecycle (`UserRepository.createWithPrimaryLists`, `seedInitialAdmin`):** Automatically inserts a default `user_profiles` row for every new user and seeded initial admin.
- **Existing Domain Tables (`watchlist_items`, `watched_episodes`, `user_streaming_subscriptions`, `streaming_services`):** Read-only aggregation queries compute live `stats` and active `subscriptions` when authorized.
- **Forward Compatibility Hook (`ViewerRelationshipResolver`):** Delivery 2 (`prd-user-friendships`) replaces `DEFAULT_VIEWER_RELATIONSHIP_RESOLVER` with a database-backed friendship/block resolver in `registerApiRouters.ts` without changing `UserProfileService` contracts; `ProfileHeaderCard` reserves a clean slot for Delivery 2 friendship buttons and `UserProfileView` reserves a section below subscriptions for Delivery 4 visible lists.
- **External APIs:** None. Profile operations never call TVmaze.

## Testing approach

Target coverage: **≥ 80%** across statements, branches, functions, and lines in both `backend/` and `frontend/` (enforced by Vitest thresholds per `AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                 | Acceptance criteria | Expected result                                                                                     |
| ----- | ------------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `userProfileValidation` validates displayName, bio, avatarColor, country, and visibility patch rules | AC-03               | Trims/normalizes valid inputs (including uppercase ISO-2 country and clearing via `""`/`null`); rejects >60 displayName, >280 bio, bad color, bad country (`"BRA"`), unknown visibility key, invalid enum, and empty patch with expected `profile.*` keys. |
| UT-02 | `userProfileVisibility` enforces `private`, `friends`, and `public` across `owner`, `friend`, `authenticated`, and `blocked` relationships | AC-04, AC-05        | Returns only permitted fields/sections, omits `email`/`visibility`/`updatedAt` from `PublicUserProfile`, sets hidden `avatarColor` to `null`, and evaluates `friends` visibility as allowed for `friend` and hidden for `authenticated`. |
| UT-03 | `UserProfileService` orchestrates own profile, cross-user filtering, lazy stats/subscriptions loading, and inactive/blocked `404` | AC-02, AC-04, AC-05, AC-06 | Skips `getWatchingStats` and `listActiveSubscriptions` when hidden from viewer; returns `404 profile.notFound` identically for unknown, inactive, and blocked targets; returns full `OwnerUserProfile` on self-lookup. |
| UT-04 | `userProfileApi` sends authenticated requests with locale and normalizes error envelopes | AC-01, AC-03        | Calls `GET /api/profile`, `PATCH /api/profile`, and `GET /api/profiles/:username` (URL-encoded) with `lang` parameter and propagates `ApiClientError`. |
| UT-05 | `userProfileUtils` derives initials, formats dates, validates form inputs, and detects all-private profiles | AC-03, AC-05, AC-07 | Derives 1–2 character initials cleanly, validates length/ISO-2 rules client-side, and returns `hasVisibleDetails = false` when all optional fields/sections are `null`. |
| UT-06 | `useUserProfile` & `UserProfileView` + `ProfileEditModal` component tests      | AC-02, AC-03, AC-04, AC-05, AC-06, AC-07 | Renders owner badges and edit modal with save persistence and validation alerts; renders non-owner filtered view, all-private notice, neutral avatar fallback, 404 state, and `en`/`pt-BR` copy cleanly. |
| UT-07 | `AccountMenu` renders **My Profile** link pointing to `/u/:username`           | AC-07               | Authenticated user sees accessible link to `/u/${user.username}`; unauthenticated visitor does not. |

Unit tests use in-memory fake stores for `UserProfileStore` and `ViewerRelationshipResolver` (zero database/network I/O), following FIRST principles and AAA structure.

### Integration tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                     |
| ----- | --------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| IT-01 | Reversible migration `1764900000000_user-profiles` backfill and rollback          | AC-02               | `up` creates `user_profiles` and backfills existing users with privacy-first defaults; `down` cleanly drops the table; re-running `up` succeeds. |
| IT-02 | Automatic profile creation on `UserManagementService.createUser` and `seedInitialAdmin` | AC-02               | Creating a new user via admin API or resetting test DB immediately creates a default `user_profiles` row. |
| IT-03 | `GET /api/profile` & `PATCH /api/profile` authentication, persistence, and validation | AC-01, AC-02, AC-03 | Returns `401` unauthenticated; persists valid edits and partial visibility updates; rejects invalid payloads (`400`) in `en` and `pt-BR` without partial writes. |
| IT-04 | `GET /api/profiles/:username` case-insensitive lookup, live stats/subscriptions, privacy filtering, and anti-leakage | AC-01, AC-04, AC-05, AC-06 | Case-insensitive lookup returns owner view for self, strictly omits hidden fields/sections and `email`/`visibility` for non-owners, accurately aggregates live watchlist/episodes/active subscriptions (excluding inactive subscriptions and billing fields), and returns identical `404` for unknown and inactive accounts. |

Integration tests run against the isolated PostgreSQL `TEST_DATABASE_URL` (`next_binge_watch_test`) via Supertest + `openTestDatabase()`.

### E2E tests

| ID     | Test case name                                                                    | Acceptance criteria | Expected result                                                                                     |
| ------ | --------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| E2E-01 | Anonymous redirect & owner default profile with navigation from header            | AC-01, AC-02, AC-07 | Anonymous visit to `/u/:username` redirects to `/login`; signed-in user clicks **My Profile**, sees default visibility badges, live stats, and active subscriptions. |
| E2E-02 | Owner edits profile details & granular visibility; second user observes exact filtered profile & payload | AC-03, AC-04        | User A updates displayName/bio/avatarColor/country and sets mixed `public`/`friends`/`private` visibilities; User B visits `/u/USERA`, sees only `public` items, and raw API response contains zero private/`friends` fields or `email`. |
| E2E-03 | All-private profile fallback & unknown/inactive user 404                          | AC-05, AC-06        | User A sets all 7 settings to `private` → User B sees neutral avatar + private notice; visiting `/u/does-not-exist` or an inactive user's profile renders localized "User not found" state. |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375px` mobile & `1280px+` desktop) profile & edit modal | AC-07               | Switching locale updates all profile labels, badges, stats, and edit controls cleanly with zero horizontal overflow. |

E2E tests run via Playwright (`cd e2e && npx playwright test user-profile-privacy.spec.ts`) against the built backend and frontend using `TEST_DATABASE_URL`.

## Development sequencing

### Build order

1. **Database migration & user-creation wiring:** Create `1764900000000_user-profiles.ts`, `userProfileSeed.ts`, update `initialAdminSeed.ts`, `userRepository.ts`, and `testDatabase.ts`, and verify migration `IT-01` & `IT-02`.
2. **Backend domain types, i18n, validation & visibility helpers:** Implement `types/userProfile.ts`, `i18n/userProfileMessages.ts` (+ `messageKey.ts`/`enMessages.ts`/`ptBrMessages.ts`), `userProfileValidation.ts`, and `userProfileVisibility.ts` with unit tests (`UT-01`, `UT-02`).
3. **Backend repository, service & routes:** Implement `userProfileQueries.ts`, `userProfileRowMapper.ts`, `userProfileRepository.ts`, `userProfileService.ts`, `userProfileRoutes.ts`, wire in `registerApiRouters.ts`, and verify `UT-03`, `IT-03`, `IT-04`.
4. **Frontend types, API client, i18n, utils & hook:** Implement `types/userProfile.ts`, `services/userProfileApi.ts`, `i18n/userProfileEn.ts` & `userProfilePtBR.ts` (+ `en.ts`/`ptBR.ts`), `userProfileUtils.ts`, and `useUserProfile.ts` with unit tests (`UT-04`, `UT-05`).
5. **Frontend UI components, view & navigation:** Implement `ProfileAvatar`, `ProfileVisibilityBadge`, `ProfileHeaderCard`, `ProfileStatsCard`, `ProfileSubscriptionsCard`, `ProfileEditModal`, `ProfilePrivacyFields`, `UserProfileView`, wire `/u/:username` in `App.tsx` and **My Profile** in `AccountMenu.tsx`, and verify `UT-06`, `UT-07`, lint, typecheck, and build.
6. **E2E tests & full regression:** Implement `e2e/helpers/userProfileHelper.ts` and `e2e/user-profile-privacy.spec.ts` (`E2E-01`–`E2E-04`) and run full backend, frontend, and Playwright suites.

### Technical dependencies

- Local PostgreSQL 18.7 (`backend/compose.yaml`) running for `migrate:up`, `migrate:test:up`, backend integration tests, and Playwright E2E tests.
- Existing `users`, `watchlist_items`, `watched_episodes`, `user_streaming_subscriptions`, and `streaming_services` tables from prior migrations.
- No external API or third-party service dependencies.

## Monitoring and observability

- Reuse the existing centralized JSON `logger` (`backend/src/config/logger.ts`) and `GET /health` endpoint.
- Log structured audit events without sensitive PII (never logging `email`, `bio`, or session tokens):
  - `logger.info('User updated profile', { userId, updatedFields })` on `PATCH /api/profile`.
  - `logger.warn` automatically via `errorMiddleware` for `400` / `401` / `404` profile responses (with `route`, `code`, `statusCode`).
  - `logger.error` automatically via `errorMiddleware` for unexpected `5xx` failures.

## Technical considerations

### Key decisions

- **Dedicated `GET /api/profile` & `PATCH /api/profile` alongside `GET /api/profiles/:username`:** Chosen over `GET /api/profiles/me` to eliminate any route ambiguity if a user registers the valid username `me`.
- **Explicit `CHECK`-constrained visibility columns in `user_profiles` instead of JSONB:** Guarantees database-level enum integrity, simplifies typed SQL updates, and prevents malformed JSON drift while staying trivial to migrate.
- **Server-side conditional querying (`stats`, `subscriptions`) and distinct `PublicUserProfile` DTO:** Avoids unnecessary SQL queries for hidden sections and eliminates any possibility of accidentally leaking `email`, `visibility`, or private stats/subscriptions in JSON.
- **Minimal `ProfileSubscriptionItem` projection (no billing fields):** Exposes only the streaming service identity (`name`, `logoUrl`, `websiteUrl`, `isActive`) on profiles—never leaking the owner's subscription price, renewal period, start/end dates, or personal notes.
- **Injectable `ViewerRelationshipResolver`:** Keeps Delivery 1 simple and self-contained while making Delivery 2 (`prd-user-friendships`) a single dependency swap in `registerApiRouters.ts`.
- **Reusing existing 8-color `LIST_COLOR_STYLES` palette:** Keeps avatar colors visually consistent with the Cyber-Neon design system and WCAG AA contrast ratios without inventing parallel palettes.

### Known risks

- **Missing profile row for legacy or direct-SQL seeded users:** Mitigated by migration backfill (`INSERT ... SELECT ... ON CONFLICT DO NOTHING`), wiring `ensureUserProfileForUser` into both `UserRepository.createWithPrimaryLists` and `seedInitialAdmin`, and ensuring tests run through standard creation/seed helpers.
- **`friends` option confusion before Delivery 2 ships:** Users can already select `Friends only` in Delivery 1, where it safely hides fields from other users until Delivery 2 launches friendships. Mitigated with concise localized helper text in `ProfileEditModal` clarifying that `Friends only` limits visibility to accepted friends.
- **File/function size limits under `code-standards.md` (≤ 100 lines/file, ≤ 30 lines/function):** Mitigated by cleanly splitting SQL queries, row mappers, validators, visibility filtering, and modal subcomponents from the start.

### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/`:

- **`.agents/rules/code-standards.md`:** Zero unnecessary comments; all `.ts`/`.tsx` files strictly ≤ 100 lines and functions/methods ≤ 30 lines; ≤ 3 parameters per function (using named input objects); guard clauses with max 3 nesting levels; no blank lines inside functions; extracted named constants for lengths (`60`, `280`), HTTP statuses, and patterns; no secrets in source code.
- **`.agents/rules/javascript-typescript.md`:** `const` by default, strict `===`/`!==`, zero `any`, explicit types and `Promise<T>` return types, simple ternaries only, immutable updates, `Error` handling with `unknown`, `npm run lint` + `typecheck` + `build` verification.
- **`.agents/rules/node.md`:** Exclusively `async/await` non-blocking PostgreSQL I/O, centralized `logger` without PII, unidirectional module imports (`routes → services → data`, shared `types/`), zero circular dependencies, no new lockfile conflicts.
- **`.agents/rules/folder-structure.md`:** Strict `frontend/`, `backend/`, and `e2e/` separation (no root `package.json`); backend follows `routes → services → data`; frontend follows `views → components/hooks → services`; unit/integration tests co-located under `src/`, E2E tests under `e2e/`.
- **`.agents/rules/tests.md`:** Mandatory ≥ 80% coverage across Vitest suites (unit + integration) plus Playwright E2E tests following FIRST principles, AAA/Given-When-Then structure, and the testing pyramid.

### Skill compliance

- **`.agents/skills/react/SKILL.md`:** Applicable to all new/modified frontend files (`UserProfileView`, `Profile*` components, `useUserProfile`, `AccountMenu`). Components must stay small and semantic, avoid unnecessary `useEffect`/memoization, encapsulate HTTP access in `services/userProfileApi.ts`, use Tailwind Cyber-Neon tokens, and meet WCAG 2.1 Level AA keyboard/ARIA/contrast standards.

### Relevant and dependent files

#### Existing files modified
- `backend/src/data/initialAdminSeed.ts`
- `backend/src/data/userRepository.ts`
- `backend/src/data/testDatabase.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/App.tsx`
- `frontend/src/components/layout/AccountMenu.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`

#### New files
- `backend/migrations/1764900000000_user-profiles.ts`
- `backend/src/data/userProfileSeed.ts`
- `backend/src/data/userProfileQueries.ts`
- `backend/src/data/userProfileRowMapper.ts`
- `backend/src/data/userProfileRepository.ts`
- `backend/src/types/userProfile.ts`
- `backend/src/i18n/userProfileMessages.ts`
- `backend/src/services/userProfileValidation.ts`
- `backend/src/services/userProfileVisibility.ts`
- `backend/src/services/userProfileService.ts`
- `backend/src/routes/userProfileRoutes.ts`
- `backend/src/data/migrationUserProfiles.test.ts`
- `backend/src/services/userProfileValidation.test.ts`
- `backend/src/services/userProfileVisibility.test.ts`
- `backend/src/services/userProfileService.test.ts`
- `backend/src/routes/userProfileRoutes.test.ts`
- `frontend/src/types/userProfile.ts`
- `frontend/src/services/userProfileApi.ts`
- `frontend/src/services/userProfileApi.test.ts`
- `frontend/src/i18n/userProfileEn.ts`
- `frontend/src/i18n/userProfilePtBR.ts`
- `frontend/src/components/profile/userProfileUtils.ts`
- `frontend/src/components/profile/userProfileUtils.test.ts`
- `frontend/src/hooks/useUserProfile.ts`
- `frontend/src/hooks/useUserProfile.test.tsx`
- `frontend/src/components/profile/ProfileAvatar.tsx`
- `frontend/src/components/profile/ProfileVisibilityBadge.tsx`
- `frontend/src/components/profile/ProfileHeaderCard.tsx`
- `frontend/src/components/profile/ProfileStatsCard.tsx`
- `frontend/src/components/profile/ProfileSubscriptionsCard.tsx`
- `frontend/src/components/profile/ProfilePrivacyFields.tsx`
- `frontend/src/components/profile/ProfileEditModal.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/views/UserProfileView.test.tsx`
- `e2e/helpers/userProfileHelper.ts`
- `e2e/user-profile-privacy.spec.ts`
