# Product Requirements Document (PRD)

## Overview

When friends recommend TV series to one another on **NEXT BINGE WATCH**, knowing *where* a series streams is often not enough—how a person prefers to watch matters just as much. Some viewers will only watch a series if Brazilian Portuguese (`pt-BR`) dubbed audio is available, while streaming platforms such as *Rakuten Viki* distribute shows exclusively in their original language with multilingual subtitles. Meanwhile, users also need explicit privacy control over whether friends may see their viewing progress on specific series before the platform introduces anti-spoiler tracking and context-aware recommendations.

This feature (**Delivery 2 of the Series Profile Context & Smart Recommendations Roadmap**) introduces two complementary capabilities: (1) **Audio/Subtitle Watching Preferences & Granular Social Privacy Controls** on the User Profile—adding a 5-level dubbed/subtitled preference, an optional preferred language, and independent `audioPreference` and `watchingProgress` visibility settings (`private`, `friends`, or `public`, defaulting to `friends`); and (2) **Dubbed & Subtitle Language Metadata on Series Streaming Availability**, allowing users to record available dubbed audio languages, subtitle languages, and an explicit "subtitled only (no dubbing)" confirmation per streaming platform entry.

## Objectives

### Business and Product Goals
- Let users declare how they prefer to watch TV series (from *Dubbed only* to *Subtitled only*, plus an optional preferred language such as `pt-BR`) directly in their User Profile under clear privacy controls.
- Give every user explicit, opt-out-capable privacy control (`watchingProgress`) over whether friends can see their series status, episode progress percentage, and list presence in upcoming recommendation features.
- Enrich the collaborative "Where to watch" (Series Streaming Availability) catalog with structured dubbing and subtitle language metadata—explicitly distinguishing "not specified" from "confirmed subtitled only"—so viewers and recommenders can immediately tell whether a streaming platform meets language needs.
- Lay the complete data and privacy foundation required by Delivery 3 (`prd-series-recommendations-tracking-and-context`) while delivering standalone value on both the User Profile and Series Profile pages.

### Success Criteria and Key Metrics
- **Complete Backfill & Safe Defaults:** 100% of existing and newly created user profiles automatically receive `audioPreference` visibility set to `friends` and `watchingProgress` visibility set to `friends`, with zero manual migration steps required from users.
- **Zero Privacy Leakage:** 100% of non-owner profile API responses omit audio/subtitle preference fields whenever `visibility.audioPreference` does not permit the viewer (`private` for anyone else, `friends` for non-friends); `visibility.watchingProgress` is never exposed as raw settings to non-owners.
- **Contradiction-Free Availability Validation:** 100% of Series Streaming Availability create/update requests reject contradictory language combinations (specifically `subtitledOnly: true` combined with a non-empty `dubbedLanguages` list) and invalid language codes with clear localized validation messages.
- **Backwards Compatibility:** 100% of existing Series Streaming Availability entries remain valid without requiring language fields, displaying cleanly without false "subtitled only" warnings when language metadata is not provided.
- **Responsiveness, Localization & Accessibility:** 95% of profile and availability updates complete within 500 ms locally; 100% of new preference labels, language names, privacy options, availability badges, and error messages are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Set Audio/Subtitle Preference):** As an authenticated user, I want to configure my dubbed/subtitled watching preference (5 levels) and optional preferred language (e.g., Portuguese - Brazil) on my profile so that friends know what kind of audio/subtitle setup I need before recommending a series.
- **US2 (Control Visibility of Audio Preference):** As an authenticated user, I want an independent privacy setting (`Private`, `Friends only`, or `Public`) for my audio/subtitle preference (defaulting to `Friends only`) so that I decide who can see it on my profile and in recommendation flows.
- **US3 (Control Visibility of Series Watching Progress):** As an authenticated user, I want an independent privacy setting (`Private`, `Friends only`, or `Public`, defaulting to `Friends only`) for my series watching progress so that I control whether friends can track my status and progress percentage on series or check if I already have a series in my lists.
- **US4 (View a Friend's Audio Preference on Their Profile):** As an authenticated user visiting a friend's profile (`/u/:username`), I want to see their audio/subtitle preference and preferred language when their visibility settings allow it so that I understand their viewing habits.
- **US5 (Record Dubbing & Subtitle Languages on Series Availability):** As an authenticated user adding or editing where a series is available to stream, I want to optionally specify available dubbed audio languages, available subtitle languages, and whether the platform is confirmed "subtitled only (no dubbing)" so that others know whether a platform like *Rakuten Viki* or *Netflix* offers dubbing in their language.
- **US6 (See Audio & Subtitle Badges on Series Profile):** As any user (authenticated or visitor) viewing the "Where to watch" section of a series profile, I want to see clear badges showing dubbed languages, subtitle languages, or "Subtitled only" for each streaming entry so that I can quickly pick a platform that matches how I watch.

## Core features

### 1. User Profile Audio/Subtitle Preferences
Adds structured audio/subtitle viewing preferences to the user profile domain and profile UI.

At a high level, each user profile stores an optional watching audio mode (5 structured levels) and an optional preferred language code from a curated, standardized language catalog.

- **FR1 (Structured 5-Level Preference):** Every user profile must support an optional `audioPreference` field with the following 5 values (or `null` when not specified):
  1. `dubbed_only` — Dubbed only (*Só dublado*)
  2. `prefer_dubbed` — Prefer dubbed (*Prefere dublado*)
  3. `no_preference` — No preference / Both (*Tanto faz / Ambos*)
  4. `prefer_subtitled` — Prefer subtitled (*Prefere legendado*)
  5. `subtitled_only` — Subtitled only (*Só legendado*)
- **FR2 (Optional Preferred Language):** Every user profile must support an optional `preferredAudioLanguage` field accepting standardized language codes from the platform's curated catalog (including at minimum `pt-BR`, `en`, `es`, `ja`, `ko`, `fr`, `de`, `it`, `zh`, `pt-PT`; blank clears to `null`).
- **FR3 (Validation):** Profile update requests must reject unrecognized `audioPreference` values or unsupported language codes with localized validation errors.
- **FR4 (Profile Display):** On `/u/:username`, when the viewer is the owner (or an authorized viewer per visibility rules and a preference is set), display the user's audio/subtitle preference and preferred language cleanly inside the profile view, with an owner visibility badge matching the existing profile design.

### 2. Granular Privacy Controls (`audioPreference` & `watchingProgress`)
Extends the user profile's existing per-section privacy model with two dedicated visibility controls.

At a high level, both new visibility keys reuse the established `private | friends | public` enum, default to `friends` for existing and newly created accounts, and are editable in the Profile Edit modal.

- **FR5 (`audioPreference` Visibility):**
  - Default value: `friends` (both for existing accounts via migration backfill and newly created accounts).
  - Server-side enforcement: When a non-owner views `/u/:username`, `audioPreference` and `preferredAudioLanguage` are returned only when `visibility.audioPreference` is `public`, or `friends` and the viewer is an accepted friend; otherwise both fields are omitted (`null`).
- **FR6 (`watchingProgress` Visibility):**
  - Default value: `friends` (both for existing accounts via migration backfill and newly created accounts).
  - Governs whether other users (specifically friends when `friends`, or signed-in users when `public`) are permitted to see the user's per-series watchlist status, watched episode percentage/progress, and presence of a series in lists in Delivery 3 social/recommendation flows.
  - Private custom list names are never exposed regardless of `watchingProgress` visibility (only custom lists whose own visibility grants access to the viewer may disclose their list name).
- **FR7 (Profile Privacy Editor):** The Profile Edit modal's privacy section must include selectors for both **Audio/Subtitle Preference** and **Series Watching Progress** (`Private` / `Friends only` / `Public`), with clear localized helper text explaining what each setting controls.

### 3. Series Streaming Availability Audio & Subtitle Metadata
Extends each streaming availability record on a series with optional dubbing and subtitle language information.

At a high level, when recording or editing where a series streams, authenticated users can optionally tag dubbed languages, subtitle languages, or check "Subtitled only (no dubbing)" so that "not specified" is cleanly distinguished from "confirmed no dubbing".

- **FR8 (Availability Language Fields):** Every Series Streaming Availability entry must support three optional attributes:
  - `dubbedLanguages`: Deduplicated list of standardized language codes where dubbed audio is available (default `[]`).
  - `subtitleLanguages`: Deduplicated list of standardized language codes where subtitles are available (default `[]`).
  - `subtitledOnly`: Boolean flag explicitly confirming the platform provides original audio + subtitles only, with no dubbing (default `false`).
- **FR9 (Validation & Consistency Rules):**
  - All codes in `dubbedLanguages` and `subtitleLanguages` must belong to the curated supported language catalog (matching the user preference language catalog so Delivery 3 matching is exact).
  - Duplicate language codes within the same array are deduplicated cleanly.
  - If `subtitledOnly` is `true` and `dubbedLanguages` is non-empty, the request must be rejected with a clear localized validation error.
  - In the UI modal, toggling "Subtitled only (no dubbing)" on automatically clears/disables dubbed language selection to prevent invalid submissions.
- **FR10 (Availability Display on Series Profile):** On the Series Profile's "Where to watch" section, each availability row must display concise, readable badges whenever language metadata is present:
  - Confirmed `subtitledOnly`: displays an explicit **Subtitled only** (*Apenas legendado*) badge.
  - Non-empty `dubbedLanguages`: displays dubbed language codes/labels (e.g., `Dubbed: PT-BR, EN` / `Dublado: PT-BR, EN`).
  - Non-empty `subtitleLanguages`: displays subtitle language codes/labels (e.g., `Subtitles: PT-BR, EN` / `Legendas: PT-BR, EN`).
  - When all three are unset (`subtitledOnly = false`, both arrays empty), no extra language badges are rendered (avoiding clutter and false assumptions).
- **FR11 (Cache Synchronization):** Creating or updating a Series Streaming Availability entry with language metadata must invalidate cached series profiles so updated dubbing/subtitle badges appear immediately on subsequent views.

## Acceptance criteria

- **AC-01 (US1, FR1, FR2, FR4):** Given an authenticated user editing their own profile, when they select `Dubbed only` (`dubbed_only`) and `Portuguese (Brazil)` (`pt-BR`) and save, then their profile displays the updated preference and language with its current visibility badge.
- **AC-02 (US2, US4, FR5):** Given User A sets `audioPreference` to `dubbed_only` (`pt-BR`) and `visibility.audioPreference` to `friends`, when an accepted friend User B views User A's profile, then User B sees `Dubbed only · Portuguese (Brazil)`; when a non-friend authenticated User C views User A's profile (or when User A changes visibility to `private`), then the API returns `null` for both fields and nothing is shown.
- **AC-03 (US3, FR6, FR7):** Given an existing or newly created user account, when the user opens Profile Edit -> Privacy settings, then both `Audio/Subtitle Preference` and `Series Watching Progress` default to `Friends only` and can be updated independently to `Private`, `Friends only`, or `Public`.
- **AC-04 (US1, FR3):** Given an invalid `audioPreference` value or unsupported `preferredAudioLanguage` code sent to the profile update endpoint, when the request is processed, then the API responds with a localized validation error and leaves the stored profile unchanged.
- **AC-05 (US5, US6, FR8, FR10):** Given an authenticated user adding *Rakuten Viki* availability to a series with `subtitledOnly = true` and `subtitleLanguages = ['pt-BR', 'en']`, when the entry is saved and viewed on the Series Profile, then the availability row renders `Subtitled only` and `Subtitles: PT-BR, EN` badges.
- **AC-06 (US5, FR9):** Given an availability create or update payload with `subtitledOnly = true` and `dubbedLanguages = ['pt-BR']`, when submitted to the API, then the request fails with a localized validation error; in the UI modal, checking "Subtitled only" disables and clears dubbed language selection.
- **AC-07 (US6, FR8, FR10):** Given an existing Series Streaming Availability record with no dubbed/subtitle languages and `subtitledOnly = false`, when viewed on the Series Profile, then the row renders normally with no language badges and no "subtitled only" assumption.
- **AC-08 (US5, FR11):** Given a cached series profile for a user, when any user updates an availability entry's dubbed/subtitle metadata on that series, then subsequent series profile requests reflect the updated badges immediately.

## User experience

### User Profiles and Needs
- **Users with Strict Language Needs:** Viewers who only watch dubbed content (e.g., `pt-BR`) or strongly prefer original audio with subtitles want to state this once on their profile without repeating it in every conversation.
- **Privacy-Conscious Users:** Want clear, predictable privacy controls grouped alongside existing profile privacy settings rather than hidden in separate menus.
- **Community Curators:** Want recording dubbing/subtitle info on a streaming entry to be completely optional and fast (1–2 clicks via language chips and a checkbox).

### Main Flows and Interactions
1. **Editing Profile Preferences & Privacy:** User opens their profile (`/u/:username`) -> clicks *Edit Profile* -> selects their audio/subtitle preference and optional preferred language -> reviews/adjusts `Audio/Subtitle Preference` and `Series Watching Progress` visibility selectors -> saves.
2. **Viewing Another User's Profile:** A friend visits `/u/:username` and sees a clean preference summary pill/card when allowed by privacy settings.
3. **Editing Series Availability Languages:** On `/series/:id`, an authenticated user opens *Add availability* or *Edit* on a streaming entry -> optionally selects dubbed languages and/or subtitle languages via accessible toggle chips, or checks *Subtitled only (no dubbing)* -> saves -> updated badges appear immediately on the availability row.

### UI/UX and Accessibility Requirements
- **Shared Language Catalog:** Language options use consistent, localized labels in both `en` and `pt-BR` across the User Profile and Series Availability modal (e.g., `Portuguese (Brazil)` / `Português (Brasil)`, compact code `PT-BR`).
- **Accessible Controls:** Multi-select language chips in the availability modal must use proper button/checkbox semantics (`aria-pressed` or `<input type="checkbox">`), visible focus rings, and keyboard navigation; disabling dubbed language controls when *Subtitled only* is checked must clearly communicate state via `disabled` and helper copy.
- **Responsive Layout:** Badges on availability rows wrap gracefully without overflowing mobile (`375px`) containers.
- **Bilingual Copy:** 100% of labels, badges, privacy descriptions, and validation errors localized in `en` and `pt-BR`.

## High-level technical constraints

- **Existing Platform Integration:** Must extend the existing User Profile service/repository, Series Streaming Availability service/repository, and Layer 2 series profile cache invalidation flow cleanly.
- **Server-Side Privacy Enforcement:** Visibility rules for `audioPreference` (and future consumption of `watchingProgress`) must always be enforced on the backend; unauthorized viewers must never receive hidden preference data in API payloads.
- **Reversible Migrations & Backfill:** All schema changes (new profile columns, visibility columns with `friends` defaults, and availability language columns) must be delivered via reversible database migrations that safely backfill existing records without downtime or data loss.
- **Data Consistency:** Standardized language codes must be validated consistently across user preferences and streaming availability so Delivery 3 compatibility matching is deterministic.

## Out of scope

- Smart recommendation compatibility badges, friend filtering in the Share Series modal, and the Series Profile recommendations tracking section (covered in Delivery 3: `prd-series-recommendations-tracking-and-context`).
- Streaming service catalog-level default audio/subtitle profiles in the Admin panel (audio/subtitle availability is recorded per series availability entry).
- Automatic external scraping or third-party API lookup of dubbing/subtitle catalogs.
- Filtering the Watchlist or Search results by dubbed/subtitled availability.
