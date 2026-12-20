# Technical Specification

## Summary

This specification defines the implementation of **Delivery 2 (`prd-audio-subtitle-preferences-and-availability`)**: adding structured 5-level audio/subtitle viewing preferences, optional preferred language, and two independent privacy controls (`audioPreference` and `watchingProgress`, both defaulting to `friends`) to the User Profile domain; and extending Series Streaming Availability entries with optional `dubbedLanguages`, `subtitleLanguages`, and `subtitledOnly` metadata.

The solution introduces a shared curated language catalog (`pt-BR`, `en`, `es`, `ja`, `ko`, `fr`, `de`, `it`, `zh`, `pt-PT`) validated consistently on both user profiles and availability entries, a single reversible PostgreSQL migration with automatic `friends` defaults and consistency constraints, server-side visibility enforcement on `GET /api/profiles/:username`, automatic Layer 2 series profile cache invalidation via existing hooks, and bilingual (`en` / `pt-BR`) accessible UI controls across the User Profile and Series Profile pages.

## System architecture

### Component overview

- **Database migration (`backend/migrations/1765700000000_audio-preferences-and-availability-languages.ts`) [new]:** Extends `user_profiles` with `audio_preference`, `preferred_audio_language`, `visibility_audio_preference` (default `friends`), and `visibility_watching_progress` (default `friends`); extends `series_streaming_availability` with `dubbed_languages`, `subtitle_languages`, `subtitled_only`, and check constraint preventing `subtitled_only = true` with non-empty `dubbed_languages`.
- **Shared language & preference contracts (`backend/src/types/audioPreference.ts`, `frontend/src/types/audioPreference.ts`) [new]:** Defines `AudioPreference`, `AudioLanguageCode`, `AUDIO_PREFERENCE_VALUES`, and `SUPPORTED_AUDIO_LANGUAGES`.
- **Shared backend validation helper (`backend/src/services/audioPreferenceValidation.ts`) [new]:** Validates `audioPreference`, `preferredAudioLanguage`, deduplicated language arrays, and `subtitledOnly` vs `dubbedLanguages` consistency.
- **User Profile backend (`backend/src/types/userProfile.ts`, `data/userProfileQueries.ts`, `data/userProfileRowMapper.ts`, `data/userProfileRepository.ts`, `services/userProfileValidation.ts`, `services/userProfileVisibility.ts`) [modified]:** Persists and validates the new preference and visibility fields, enforcing `visibility.audioPreference` server-side on public profile reads.
- **Series Availability backend (`backend/src/types/seriesAvailability.ts`, `data/seriesAvailabilityQueries.ts`, `data/seriesAvailabilityRowMapper.ts`, `data/seriesAvailabilityRepository.ts`, `services/seriesAvailabilityValidation.ts`, `services/seriesAvailabilityUpdateHelper.ts`, `services/seriesAvailabilityOrdering.ts`) [modified]:** Persists, validates (including partial-update consistency), and returns language metadata; existing `SeriesAvailabilityService` already invokes `cacheInvalidator.onSeriesAvailabilityChanged`.
- **Error catalog (`backend/src/types/error.ts`, `backend/src/i18n/errorMessages.ts`) [modified]:** Adds localized error messages (`en` and `pt-BR`) for invalid audio preferences, unsupported languages, and `subtitledOnly` conflicts.
- **User Profile frontend (`frontend/src/types/userProfile.ts`, `hooks/useProfileEditForm.ts`, `components/profile/userProfileUtils.ts`, `ProfileAudioPreferenceCard.tsx` [new], `ProfileAudioPreferenceFields.tsx` [new], `ProfileEditModal.tsx`, `ProfilePrivacyFields.tsx`, `views/UserProfileView.tsx`) [modified]:** Displays and edits audio/subtitle preferences plus `audioPreference` and `watchingProgress` visibility settings.
- **Series Availability frontend (`frontend/src/types/seriesAvailability.ts`, `components/series/AvailabilityLanguageFields.tsx` [new], `AvailabilityLanguageBadges.tsx` [new], `SeriesAvailabilityFormFields.tsx`, `SeriesAvailabilityModal.tsx`, `SeriesAvailabilityRow.tsx`, `seriesAvailabilityUtils.ts`) [modified]:** Adds accessible toggle chips and "Subtitled only" checkbox in the modal (auto-clearing/disabling dubbed chips) and renders concise language badges on availability rows.
- **Frontend localization (`frontend/src/i18n/en.ts`, `frontend/src/i18n/pt-BR.ts`) [modified]:** Adds localized labels for preference modes, language names, privacy controls, availability badges, and helpers.

## Implementation design

### Primary interfaces

```ts
// backend/src/services/audioPreferenceValidation.ts
validateAudioPreference(raw: unknown) -> AudioPreference | null | undefined
validatePreferredAudioLanguage(raw: unknown) -> AudioLanguageCode | null | undefined
validateLanguageCodeList(raw: unknown, errorKey: MessageKey) -> AudioLanguageCode[] | undefined
validateSubtitledOnlyConsistency(subtitledOnly: boolean, dubbedLanguages: AudioLanguageCode[]) -> void

// backend/src/services/userProfileVisibility.ts
canViewField(visibility: ProfileVisibility, relationship: ViewerRelationshipKind) -> boolean
buildOwnerProfile(record, extras) -> OwnerUserProfile
buildPublicProfile(record, extras, resolved) -> PublicUserProfile
```

### Data models

JSON contracts normalize missing optional preference attributes to `null` and unset language lists to `[]`.

#### `AudioPreference` & `AudioLanguageCode` - curated enums

| Type                | Allowed Values                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `AudioPreference`   | `'dubbed_only' \| 'prefer_dubbed' \| 'no_preference' \| 'prefer_subtitled' \| 'subtitled_only'`   |
| `AudioLanguageCode` | `'pt-BR' \| 'en' \| 'es' \| 'ja' \| 'ko' \| 'fr' \| 'de' \| 'it' \| 'zh' \| 'pt-PT'`              |

#### `OwnerUserProfile` / `PublicUserProfile` - profile contract additions

| Field                    | Type                         | Required | Description                                                                                 |
| ------------------------ | ---------------------------- | -------- | ------------------------------------------------------------------------------------------- |
| `audioPreference`        | `AudioPreference \| null`    | yes      | Structured 5-level preference; `null` when unset or hidden from non-owner viewer            |
| `preferredAudioLanguage` | `AudioLanguageCode \| null`  | yes      | Optional preferred language; `null` when unset or hidden from non-owner viewer              |
| `visibility.audioPreference` | `ProfileVisibility`      | owner    | `'private' \| 'friends' \| 'public'` (default `'friends'`); returned only on owner profile  |
| `visibility.watchingProgress` | `ProfileVisibility`     | owner    | `'private' \| 'friends' \| 'public'` (default `'friends'`); returned only on owner profile  |

```text
{
  "userId": "usr-1",
  "username": "lucas",
  "isOwner": true,
  "audioPreference": "dubbed_only",
  "preferredAudioLanguage": "pt-BR",
  "visibility": {
    "displayName": "public",
    "avatar": "public",
    "bio": "private",
    "country": "private",
    "memberSince": "private",
    "stats": "private",
    "subscriptions": "friends",
    "audioPreference": "friends",
    "watchingProgress": "friends"
  }
}
```

> **Non-owner visibility redaction:** When `visibility.audioPreference` is `'private'`, or `'friends'` for a non-friend viewer, `PublicUserProfile` returns `"audioPreference": null` and `"preferredAudioLanguage": null`. Raw `visibility` settings are never returned on `PublicUserProfile`.

#### `SeriesStreamingAvailability` - availability contract additions

| Field               | Type                  | Required | Description                                                                  |
| ------------------- | --------------------- | -------- | ---------------------------------------------------------------------------- |
| `dubbedLanguages`   | `AudioLanguageCode[]` | yes      | Deduplicated list of dubbed audio languages (`[]` when unset or subtitled-only) |
| `subtitleLanguages` | `AudioLanguageCode[]` | yes      | Deduplicated list of subtitle languages (`[]` when unset)                    |
| `subtitledOnly`     | `boolean`             | yes      | `true` confirms original audio + subtitles only with no dubbing (default `false`) |

```text
{
  "id": "avail-uuid-1",
  "seriesId": 42000,
  "streamingServiceId": "viki-uuid",
  "countryCode": "BR",
  "availabilityStatus": "current",
  "dubbedLanguages": [],
  "subtitleLanguages": ["pt-BR", "en"],
  "subtitledOnly": true
}
```

#### Error envelope additions

| Code               | HTTP  | Message Key                              | Meaning                                                                  |
| ------------------ | ----- | ---------------------------------------- | ------------------------------------------------------------------------ |
| `VALIDATION_ERROR` | `400` | `profile.invalidAudioPreference`         | `audioPreference` is not one of the 5 allowed values or `null`           |
| `VALIDATION_ERROR` | `400` | `profile.invalidPreferredAudioLanguage`  | `preferredAudioLanguage` is not in the supported language catalog        |
| `VALIDATION_ERROR` | `400` | `seriesAvailability.invalidLanguageList` | `dubbedLanguages` or `subtitleLanguages` contains non-array/invalid code |
| `VALIDATION_ERROR` | `400` | `seriesAvailability.subtitledOnlyConflict` | `subtitledOnly: true` combined with non-empty `dubbedLanguages`        |

#### Database schema delta - `user_profiles` & `series_streaming_availability`

| Table                           | Column                         | Type      | Default            | Constraint                                                           |
| ------------------------------- | ------------------------------ | --------- | ------------------ | -------------------------------------------------------------------- |
| `user_profiles`                 | `audio_preference`             | `text`    | `NULL`             | `NULL` or in 5 `AudioPreference` values                              |
| `user_profiles`                 | `preferred_audio_language`     | `text`    | `NULL`             | `NULL` or in 10 `AudioLanguageCode` values                           |
| `user_profiles`                 | `visibility_audio_preference`  | `text`    | `'friends'`        | `NOT NULL`, in `('private','friends','public')`                      |
| `user_profiles`                 | `visibility_watching_progress` | `text`    | `'friends'`        | `NOT NULL`, in `('private','friends','public')`                      |
| `series_streaming_availability` | `dubbed_languages`             | `text[]`  | `'{}'::text[]`     | `NOT NULL`                                                           |
| `series_streaming_availability` | `subtitle_languages`           | `text[]`  | `'{}'::text[]`     | `NOT NULL`                                                           |
| `series_streaming_availability` | `subtitled_only`               | `boolean` | `false`            | `NOT NULL`; table check `NOT subtitled_only OR cardinality(dubbed_languages) = 0` |

### API endpoints

#### Overview

| Method  | Route                                        | Description                                                                   |
| ------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| `GET`   | `/api/profiles/me`                           | Returns owner profile with `audioPreference`, `preferredAudioLanguage`, and new visibility keys |
| `GET`   | `/api/profiles/:username`                    | Returns profile applying server-side `visibility.audioPreference` redaction   |
| `PATCH` | `/api/profiles/me`                           | Updates `audioPreference`, `preferredAudioLanguage`, and `visibility` keys    |
| `POST`  | `/api/series/:seriesId/availability`         | Creates availability entry accepting optional language metadata               |
| `PATCH` | `/api/series/:seriesId/availability/:entryId` | Updates availability entry enforcing `subtitledOnly` vs `dubbedLanguages` consistency |

---

#### `PATCH /api/profiles/me`

Accepts optional `audioPreference`, `preferredAudioLanguage`, and `visibility.audioPreference` / `visibility.watchingProgress` alongside existing fields.

**Body additions**

| Parameter                      | Type                        | Default | Rules                                                      |
| ------------------------------ | --------------------------- | ------- | ---------------------------------------------------------- |
| `audioPreference`              | `AudioPreference \| null`   | -       | Must be one of 5 enum values or `null` to clear            |
| `preferredAudioLanguage`       | `AudioLanguageCode \| null` | -       | Must be one of 10 curated codes or `null` / `""` to clear  |
| `visibility.audioPreference`   | `ProfileVisibility`         | -       | `'private' \| 'friends' \| 'public'`                       |
| `visibility.watchingProgress`  | `ProfileVisibility`         | -       | `'private' \| 'friends' \| 'public'`                       |

**Responses**

| Status | Body               | When                                               |
| ------ | ------------------ | -------------------------------------------------- |
| `200`  | `OwnerUserProfile` | Profile updated successfully                       |
| `400`  | `ErrorResponse`    | Invalid preference, language, or visibility value  |

**Example - success**

```http
PATCH /api/profiles/me
```

```text
{
  "audioPreference": "dubbed_only",
  "preferredAudioLanguage": "pt-BR",
  "visibility": {
    "audioPreference": "friends",
    "watchingProgress": "private"
  }
}
```

---

#### `POST /api/series/:seriesId/availability` and `PATCH /api/series/:seriesId/availability/:entryId`

Accepts optional `dubbedLanguages`, `subtitleLanguages`, and `subtitledOnly`. On `PATCH`, consistency is evaluated against the effective merged values (`nextSubtitledOnly` vs `nextDubbedLanguages`).

**Body additions**

| Parameter           | Type                  | Default | Rules                                                                    |
| ------------------- | --------------------- | ------- | ------------------------------------------------------------------------ |
| `dubbedLanguages`   | `AudioLanguageCode[]` | `[]`    | Array of curated language codes; deduplicated; must be empty if `subtitledOnly=true` |
| `subtitleLanguages` | `AudioLanguageCode[]` | `[]`    | Array of curated language codes; deduplicated                            |
| `subtitledOnly`     | `boolean`             | `false` | Boolean; conflicts (`400`) when combined with non-empty `dubbedLanguages` |

**Responses**

| Status | Body                          | When                                                         |
| ------ | ----------------------------- | ------------------------------------------------------------ |
| `201`/`200` | `SeriesStreamingAvailability` | Availability created or updated and L2 series cache invalidated |
| `400`  | `ErrorResponse`               | Invalid language code or `subtitledOnly` + `dubbedLanguages` conflict |

**Example - conflict error**

```http
POST /api/series/169/availability
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "An entry marked as subtitled only cannot include dubbed audio languages."
  }
}
```

---

## Testing approach

Target coverage: `>= 80%` across backend and frontend (`AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                       | Acceptance criteria | Expected result                                                                                     |
| ----- | ------------------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `audioPreferenceValidation` validates 5 levels, curated languages, dedup & conflict  | AC-04, AC-06        | Accepts valid inputs, deduplicates language arrays, rejects invalid codes and `subtitledOnly` clash |
| UT-02 | `userProfileVisibility` enforces `visibility.audioPreference` across relationships   | AC-02, AC-03        | Owner sees all; friend sees when `friends`/`public`; non-friend/private receives `null`             |
| UT-03 | `seriesAvailabilityUpdateHelper` validates partial PATCH consistency                 | AC-06, AC-07        | Rejects setting `subtitledOnly: true` when existing `dubbedLanguages` is non-empty unless cleared   |
| UT-04 | Migration `1765700000000_audio-preferences-and-availability-languages` `up`/`down`   | AC-03, AC-07        | Adds columns/defaults/check on `up` and cleanly reverts them on `down`                              |
| UT-05 | `ProfileEditModal` & `ProfileAudioPreferenceCard` render and submit preferences/privacy | AC-01, AC-02, AC-03 | Edits 5-level preference, language, `audioPreference` & `watchingProgress` visibilities; renders card |
| UT-06 | `SeriesAvailabilityModal` & `SeriesAvailabilityRow` handle chips, subtitled-only & badges | AC-05, AC-06, AC-07 | Toggling "Subtitled only" clears/disables dubbed chips; row renders badges only when metadata exists |

### Integration tests

| ID    | Test case name                                                                       | Acceptance criteria | Expected result                                                                                   |
| ----- | ------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------- |
| IT-01 | `GET/PATCH /api/profiles/me` and `GET /api/profiles/:username` privacy enforcement   | AC-01, AC-02, AC-03, AC-04 | Defaults to `friends`; updates persist; non-friends/private omit `audioPreference` and language |
| IT-02 | `POST/PATCH /api/series/:id/availability` with language metadata & conflict check    | AC-05, AC-06, AC-07 | Persists dubbed/subtitle arrays & `subtitledOnly`; rejects conflict with 400; legacy rows return `[]`/`false` |
| IT-03 | Updating availability language metadata invalidates Layer 2 `user_series_profile_cache` | AC-08            | Next `GET /api/series/:id` reflects updated badges immediately (`HIT-CATALOG`)                    |

### E2E tests

| ID     | Test case name                                                                    | Acceptance criteria          | Expected result                                                                                  |
| ------ | --------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------ |
| E2E-01 | Profile audio preference + privacy visibility and series availability language badges | AC-01, AC-02, AC-03, AC-05, AC-06, AC-08 | Owner sets `Dubbed only` (`pt-BR`), friend sees it on `/u/:username`, user saves Rakuten Viki subtitled-only entry and sees badges on `/series/:id` |

## Development sequencing

### Build order

1. **Migration & shared types/validation:** Add migration `1765700000000`, `types/audioPreference.ts`, `audioPreferenceValidation.ts`, and localized error messages.
2. **Backend User Profile preferences & privacy:** Update profile types, queries, row mapper, repository, validation, and visibility with unit and integration tests.
3. **Backend Series Availability language metadata:** Update availability types, queries, row mapper, repository, validation, update helper, and presenter with unit and integration tests (including cache invalidation).
4. **Frontend Profile UI & localization:** Add `ProfileAudioPreferenceCard`, `ProfileAudioPreferenceFields`, update `ProfilePrivacyFields`, `ProfileEditModal`, `useProfileEditForm`, `UserProfileView`, and `en`/`pt-BR` translations.
5. **Frontend Series Availability UI:** Add `AvailabilityLanguageFields`, `AvailabilityLanguageBadges`, update `SeriesAvailabilityFormFields`, `SeriesAvailabilityModal`, `SeriesAvailabilityRow`, and `seriesAvailabilityUtils`.
6. **Playwright E2E test:** Verify full profile + availability workflow end-to-end.

### Technical dependencies

- PostgreSQL 18.7 running via `backend/compose.yaml`.
- Independent of Delivery 1 (`prd-series-cast-person-list-badges`), though migration timestamp `1765700000000` is sequenced cleanly after `1765600000000`.

## Monitoring and observability

- Reuse existing structured logs: `User updated profile` (`updatedFields`) in `UserProfileService` and `User added/updated series streaming availability` in `SeriesAvailabilityService`.
- Do not log raw private profile details of other users.

## Technical considerations

### Key decisions

- **Curated 10-language catalog vs free-form text:** Enforcing a curated catalog (`pt-BR`, `en`, `es`, `ja`, `ko`, `fr`, `de`, `it`, `zh`, `pt-PT`) guarantees exact matching in Delivery 3 without ambiguity (e.g., `"PT-BR"` vs `"portugues"` vs `"br"`).
- **Explicit `subtitled_only` boolean alongside `dubbed_languages`:** Clearly separates "no language info recorded yet" (`subtitled_only = false`, `dubbed_languages = []`) from "confirmed subtitled only, no dubbing" (`subtitled_only = true`, `dubbed_languages = []`), eliminating false warnings in Delivery 3.
- **Database CHECK constraint + service validation:** Enforcing `NOT subtitled_only OR cardinality(dubbed_languages) = 0` at both service and PostgreSQL layers prevents contradictory states from any code path.

### Known risks

- **Partial PATCH contradiction on existing availability rows:** Sending `{ subtitledOnly: true }` to a row that already has `dubbedLanguages: ['pt-BR']` must be rejected unless `dubbedLanguages: []` is explicitly included (or clearly handled). Mitigation: validate merged `(nextSubtitledOnly, nextDubbedLanguages)` in `buildAvailabilityUpdateTuple`, and in the UI modal always send `dubbedLanguages: []` whenever `subtitledOnly` is toggled on.
- **File size limits (`<= 100` lines):** `userProfileValidation.ts`, `userProfileVisibility.ts`, and `seriesAvailabilityRow.tsx` are close to 100 lines. Mitigation: extract dedicated modules (`audioPreferenceValidation.ts`, `ProfileAudioPreferenceFields.tsx`, `ProfileAudioPreferenceCard.tsx`, `AvailabilityLanguageFields.tsx`, `AvailabilityLanguageBadges.tsx`).

### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were read and applied:
- All production files `<= 100` lines, functions `<= 30` lines, `<= 3` params, zero comments, zero blank lines inside functions, zero `any`.
- Reversible TypeScript migration in `backend/migrations/`.
- `>= 80%` test coverage across backend and frontend, plus Playwright E2E in `e2e/`.

### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Applies to all frontend profile and availability components, hooks, accessibility (`aria-pressed`, fieldset/legend, disabled states), Tailwind design tokens, and frontend unit tests.

### Relevant and dependent files

- `backend/migrations/1765700000000_audio-preferences-and-availability-languages.ts` (new)
- `backend/src/types/audioPreference.ts` (new)
- `backend/src/services/audioPreferenceValidation.ts` (new)
- `backend/src/types/userProfile.ts`
- `backend/src/data/userProfileQueries.ts`
- `backend/src/data/userProfileRowMapper.ts`
- `backend/src/data/userProfileRepository.ts`
- `backend/src/services/userProfileValidation.ts`
- `backend/src/services/userProfileVisibility.ts`
- `backend/src/types/seriesAvailability.ts`
- `backend/src/data/seriesAvailabilityQueries.ts`
- `backend/src/data/seriesAvailabilityRowMapper.ts`
- `backend/src/data/seriesAvailabilityRepository.ts`
- `backend/src/services/seriesAvailabilityValidation.ts`
- `backend/src/services/seriesAvailabilityUpdateHelper.ts`
- `backend/src/services/seriesAvailabilityOrdering.ts`
- `backend/src/types/error.ts`
- `backend/src/i18n/messages.ts` (error messages module)
- `frontend/src/types/audioPreference.ts` (new)
- `frontend/src/types/userProfile.ts`
- `frontend/src/types/seriesAvailability.ts`
- `frontend/src/hooks/useProfileEditForm.ts`
- `frontend/src/components/profile/userProfileUtils.ts`
- `frontend/src/components/profile/ProfileAudioPreferenceCard.tsx` (new)
- `frontend/src/components/profile/ProfileAudioPreferenceFields.tsx` (new)
- `frontend/src/components/profile/ProfilePrivacyFields.tsx`
- `frontend/src/components/profile/ProfileEditModal.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/components/series/AvailabilityLanguageFields.tsx` (new)
- `frontend/src/components/series/AvailabilityLanguageBadges.tsx` (new)
- `frontend/src/components/series/SeriesAvailabilityFormFields.tsx`
- `frontend/src/components/series/SeriesAvailabilityModal.tsx`
- `frontend/src/components/series/SeriesAvailabilityRow.tsx`
- `frontend/src/components/series/seriesAvailabilityUtils.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
- `e2e/audio-preferences-and-availability.spec.ts` (new)
