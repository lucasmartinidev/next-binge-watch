# Product Requirements Document (PRD)

## Overview

In Delivery 3 (`tasks/prd-user-series-watch-streamings/prd.md`), users record privately where *they personally* plan to watch, are watching, or watched a TV series. However, a series' personal watch history is distinct from where that series is **actually available in streaming catalogs** over time—for example, a viewer may have watched the Korean series *"I'm Not a Robot"* on **Viki Rakuten** in the past, while the show later arrived on **Netflix** and is also currently streaming on **KOCOWA**. Without a shared platform-wide catalog of series streaming availability, visitors cannot see where to watch a series on its profile page, and the platform lacks the availability dataset required for future social features such as recommending a series to friends based on the streaming services *they* subscribe to.

This feature (Delivery 4 / Use Case 2B of the Streaming Platform Roadmap) introduces a **Collaborative Series Streaming Availability Catalog**. Displayed publicly in a dedicated **"Where to Watch / Availability"** section on every Series Profile page (`SeriesProfileView`), it lets any authenticated user register which active streaming services from Delivery 1 carry (or carried) a series in a given country (ISO 3166-1 alpha-2, defaulting to `"BR"`), with optional `availableFrom` and `availableTo` dates (supporting past, present, and upcoming future catalog dates). Original contributors and `ADMIN` users can update or remove entries, and signed-in users see instant visual indicators highlighting which available platforms match their own active subscriptions from Delivery 2.

## Objectives

### Business and Product Goals
- Separate shared **platform availability** ("where this series is/was available") cleanly from private **personal watch logs** ("where I personally watched it" from Delivery 3).
- Enable community-powered curation of series streaming availability while protecting data quality through creator ownership and `ADMIN` moderation controls.
- Help both anonymous visitors and signed-in users immediately discover where a series is currently available, upcoming, or was previously available on `SeriesProfileView`.
- Build a clean, country-aware (`BR` default), period-tracked availability dataset that directly powers future friend-recommendation features without requiring schema redesign.

### Success Criteria and Key Metrics
- **Public Read & Collaborative Write Boundaries:** 100% of availability read requests succeed for both unauthenticated visitors and authenticated users; 100% of create operations require an authenticated user (`401` otherwise); 100% of edit/delete operations strictly allow only the original creator or an `ADMIN` (`403` for other non-admin users).
- **Date & Uniqueness Integrity:** 100% of create/update operations validate ISO-2 `countryCode`, valid calendar dates (`YYYY-MM-DD`, accepting past/present/future), `availableTo >= availableFrom` when both are provided, and prevent duplicate open-ended availability records for the same `(series, streaming service, country)`.
- **Community Data Preservation:** 100% of availability records remain intact even if the original contributor account is later deleted (`createdByUserId` / `updatedByUserId` cleared cleanly) or if a streaming service is later soft-deactivated by an `ADMIN`.
- **Subscription-Aware Discovery:** 100% of authenticated viewers on `SeriesProfileView` see clear visual indicators highlighting which currently available platforms match their active subscriptions from Delivery 2.
- **Responsiveness, Localization & Accessibility:** 95% of availability reads/mutations complete within 500 ms locally; 100% of UI copy and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Public Visitor Checks Where to Watch a Series):** As an unauthenticated visitor viewing a Series Profile page, I want to see which streaming services currently offer that series (as well as upcoming or historical availability periods) with links to the streaming platforms so that I know where I can watch it before signing in.
- **US2 (Authenticated User Contributes Series Availability):** As an authenticated user who knows that *"I'm Not a Robot"* is now available on Netflix and KOCOWA (even if I watched it earlier on Viki Rakuten), I want to add those streaming services and optional start/end availability dates to the series' shared availability list so other users and future recommendation features benefit from it.
- **US3 (Track Future Catalog Changes):** As an authenticated user, I want to record upcoming arrival dates (`availableFrom` in the future) or announced removal dates (`availableTo` in the future, e.g., `"leaving on 2026-12-31"`) so viewers know when a show is arriving or about to leave a platform.
- **US4 (Creator Updates or Removes Own Entry):** As the user who added an availability entry, I want to edit its dates (for example, setting `availableTo` when the series leaves a service) or delete an entry I added by mistake so the catalog stays accurate.
- **US5 (Admin Moderates Community Entries):** As an `ADMIN` user, I want to edit or remove any user's series availability entry so I can correct mistakes or moderate inaccurate catalog information.
- **US6 (Non-Creator Non-Admin Cannot Tamper with Others' Entries):** As a standard `USER`, I must not be able to edit or delete availability entries created by other users so community contributions cannot be overwritten without authorization.
- **US7 (Subscribed Platform Highlighting on Series Profile):** As an authenticated user with active subscriptions (Delivery 2) browsing a Series Profile page, I want currently available platforms that I already subscribe to to be clearly highlighted so I can tell at a glance whether I can watch the show right now without paying for another service.

## Core features

### 1. Collaborative Availability Entity, Period Status & Validation Rules
Stores shared, country-scoped series availability periods linked to Delivery 1 streaming services.

At a high level, each record captures that a given TV series is (or was / will be) available on a specific streaming service in a given country (`BR` default), optionally bounded by `availableFrom` and `availableTo` calendar dates, with creator and last-editor audit metadata.

- **FR1:** Each series streaming availability record must store:
  - **ID:** Auto-generated unique UUID identifier.
  - **Series ID (`seriesId`):** Positive integer TVmaze series identifier.
  - **Streaming Service (`streamingServiceId`):** Reference to a catalog streaming service from Delivery 1 (`ON DELETE RESTRICT`); creating a new availability entry requires the service to exist and be active (`isActive = true`). Existing entries referencing a later-deactivated service remain readable and removable by creator/`ADMIN`.
  - **Country Code (`countryCode`):** Uppercase ISO 3166-1 alpha-2 country code defaulting to `"BR"` when omitted (stored per record to support future multi-country expansion).
  - **Available From (`availableFrom`):** Optional calendar date (`YYYY-MM-DD`); may be past, today, or future.
  - **Available To (`availableTo`):** Optional calendar date (`YYYY-MM-DD`); may be past, today, or future; when both `availableFrom` and `availableTo` are present, must satisfy `availableTo >= availableFrom`.
  - **Audit Metadata:** `createdByUserId` and `updatedByUserId` referencing `users` (`ON DELETE SET NULL` so deleted contributor accounts never erase community availability data), plus `createdAt` and `updatedAt` timestamps.
- **FR2:** Availability state must be derived consistently against the current calendar date (`today`):
  - **Current (`current`):** `(availableFrom is null OR availableFrom <= today) AND (availableTo is null OR availableTo >= today)`.
  - **Upcoming (`upcoming`):** `availableFrom > today`.
  - **Past (`past`):** `availableTo < today`.
- **FR3:** Invalid series IDs, nonexistent/inactive streaming services on create, invalid ISO-2 country codes, malformed calendar dates, or `availableTo < availableFrom` must be rejected with clear localized validation errors.

### 2. Duplicate Prevention & Multi-Period Catalog History
Allows a series to leave and return to a streaming service across distinct time periods while preventing duplicate open-ended listings.

- **FR4:** The platform must support multiple availability records for the same `(seriesId, streamingServiceId, countryCode)` across different periods (e.g., past availability `2021-01-01` to `2023-06-30` and current availability starting `2025-02-01`).
- **FR5:** At most **one open-ended availability record** (`availableTo IS NULL`) may exist per `(seriesId, streamingServiceId, countryCode)` at any time; attempting to add a duplicate open-ended entry for the same series, streaming service, and country must be rejected with a localized conflict error.

### 3. Access Control, Ownership & Moderation
Balances open community discovery and contribution with clear edit/delete boundaries.

- **FR6 (Public Read):** Reading availability records for any series must be publicly accessible without authentication (consistent with public `SeriesProfileView` browsing).
- **FR7 (Authenticated Create):** Any authenticated active user (`USER` or `ADMIN`) may add a new availability entry for a series.
- **FR8 (Creator & Admin Edit/Delete):** Only the entry's original creator (`createdByUserId === currentUser.id`) or an `ADMIN` user may edit (`streamingServiceId` to an active service, `countryCode`, `availableFrom`, `availableTo`) or permanently delete (after confirmation) an availability entry. Any other authenticated `USER` attempting to edit or delete it must receive `403 Forbidden`, and unauthenticated callers must receive `401 Unauthorized`.

### 4. Series Profile "Where to Watch" Experience & Cross-Delivery Harmony
Presents platform availability cleanly alongside—but unmistakably distinct from—personal watch logs.

- **FR9 (Dedicated Public Section on `SeriesProfileView`):** Every Series Profile page must display a **"Where to Watch / Availability"** section listing the series' availability entries ordered cleanly: **Currently Available** first (with the signed-in user's actively subscribed services from Delivery 2 visually highlighted and prioritized), **Upcoming** second (showing planned arrival date), and **Past Availability** last (collapsible or subtly styled historical list).
- **FR10 (Clear Visual Separation from Delivery 3):** When an authenticated user views a tracked series, **"Where to Watch (Platform Availability)"** (Delivery 4, shared) and **"My Streaming Watch Log"** (Delivery 3, private personal viewing history) must be clearly titled and visually separated so users never confuse community availability with their personal watch records.
- **FR11 (Contributor Attribution & Conditional Actions):** Each availability entry must display the streaming service logo/fallback, name (linking safely to `websiteUrl`), country badge (`BR`), derived status pill (`Available now` / `Upcoming` / `Past`), formatted date range (including clear "Leaving on YYYY-MM-DD" highlight when `availableTo` is in the future), contributor username (or localized fallback when the contributor account no longer exists), and **Edit** / **Delete** controls rendered only for the entry creator or `ADMIN`.
- **FR12 (Unauthenticated Prompt & Empty State):** When a series has no availability records yet, display a clean empty state inviting authenticated users to click **Add Availability** (or prompting unauthenticated visitors to sign in to contribute).

### 5. Bilingual Localization (`en` and `pt-BR`)
- **FR13:** All section headings, status badges (`Available now`, `Upcoming`, `Past`, `Leaving soon`), date-range text, contributor labels, modals, confirmation dialogs, empty states, and API error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, FR6, FR9, FR11, FR12):** Given a series has availability entries across `current`, `upcoming`, and `past` periods, when an unauthenticated visitor opens `SeriesProfileView`, then the **"Where to Watch / Availability"** section loads publicly showing `current` entries first, `upcoming` entries next, and `past` entries last with service logos/fallbacks, website links, country badges (`BR`), formatted periods, and no Edit/Delete/Add mutation buttons (showing a sign-in prompt to contribute).
- **AC-02 (US2, US3, FR1, FR2, FR3, FR7):** Given an authenticated user opens `SeriesProfileView` for a series (even if the series is not in their watchlist), when they add an availability entry for an active streaming service (`Netflix`) with default country (`BR`) and optional `availableFrom`/`availableTo` (including future dates such as `availableTo: "2027-06-30"`), then the entry is saved with a generated UUID, `createdByUserId` set to the current user, and immediately appears with the correct derived status (`current` / `upcoming` / `past`); when `availableTo < availableFrom`, an invalid date, invalid country code, or an inactive/nonexistent streaming service is submitted, then creation is rejected with a localized validation error.
- **AC-03 (FR4, FR5):** Given a series already has an open-ended availability entry (`availableTo: null`) for `Netflix` in `BR`, when any user attempts to add a second open-ended entry for `Netflix` in `BR`, then creation is rejected with a localized conflict error; once the existing entry has an `availableTo` date set (e.g., `2024-06-30`), adding a new entry for `Netflix` in `BR` (e.g., `availableFrom: "2026-01-01"`, `availableTo: null`) succeeds.
- **AC-04 (US4, US5, US6, FR8):** Given `User A` creates an availability entry on a series, when `User A` edits its dates or deletes it after confirmation, the operation succeeds; when `User B` (non-`ADMIN`) views the series, `User B` does not see Edit/Delete controls for `User A`'s entry and direct API edit/delete requests by `User B` return `403 Forbidden`; when an `ADMIN` user edits or deletes `User A`'s entry, the operation succeeds and updates `updatedByUserId`.
- **AC-05 (US7, FR9, FR10):** Given an authenticated user holds an active subscription to `Netflix` (Delivery 2) and watched the series privately on `Viki Rakuten` (Delivery 3), when they open `SeriesProfileView` where the series has shared availability on `Netflix` and `KOCOWA`, then **"Where to Watch"** clearly highlights `Netflix` as actively subscribed and stays visually distinct from **"My Streaming Watch Log"** showing `Viki Rakuten`.
- **AC-06 (FR1, FR8):** Given a user who previously contributed availability entries is later deleted by an `ADMIN`, or a streaming service referenced by an availability entry is later soft-deactivated by an `ADMIN`, when the Series Profile is loaded, then the availability entries remain intact and render cleanly (showing a localized fallback for the deleted contributor) and can still be moderated/deleted by an `ADMIN`.
- **AC-07 (FR13):** Given `SeriesProfileView` (both authenticated and unauthenticated) and the Add/Edit/Delete availability modals are viewed in `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, status pills, date ranges, and errors are localized cleanly with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **Anonymous Visitor:** Wants to immediately see where a series can be watched right now (or soon) on `SeriesProfileView` with direct links to the streaming platforms.
- **Authenticated Viewer (`USER`):** Wants to see at a glance which available platforms match their active subscriptions, contribute availability updates for shows they know about, and manage entries they created.
- **Administrator (`ADMIN`):** Needs straightforward inline moderation (Edit / Delete) on any series' availability entries without leaving `SeriesProfileView`.

### Main Flows and Interactions
1. **Series Profile — "Where to Watch / Availability" Card (`SeriesProfileView`):**
   - Placed prominently on `SeriesProfileView` (clearly separated from the private **"My Streaming Watch Log"** card).
   - Header displays section title, country context (`BR`), and an **Add Availability** button for authenticated users (or a subtle **"Sign in to add availability"** link for visitors).
   - **Currently Available** items appear as crisp platform pills/rows showing logo/fallback, service name (clickable external link), **"Subscribed"** neon badge if matching Delivery 2 active subscriptions, optional period / `"Leaving on YYYY-MM-DD"` badge if `availableTo` is set, contributor attribution, and conditional **Edit** / **Delete** icon buttons (creator or `ADMIN` only).
   - **Upcoming** entries appear with an amber/cyan `"Available from YYYY-MM-DD"` pill.
   - **Past Availability** entries appear below in a muted/collapsible history block (`"YYYY-MM-DD – YYYY-MM-DD"`).
2. **Add / Edit Availability Modal:**
   - **Streaming Service** selector (active catalog services from Delivery 1).
   - **Available From** optional calendar date picker (allows past, today, or future).
   - **Available To** optional calendar date picker (allows past, today, or future; `min = availableFrom` when set).
   - Country indicator displaying `BR` (default in this phase).
   - Clear inline validation messages and server-error alerts.
3. **Delete Confirmation Dialog:**
   - Explicit confirmation prompt before deleting an availability record.

### UI/UX and Accessibility Requirements
- Maintain full visual consistency with the **Cyber-Neon Design System** on `SeriesProfileView`.
- Meet **WCAG 2.1 Level AA** contrast ratios, semantic heading hierarchy distinguishing **"Where to Watch"** from **"My Streaming Watch Log"**, keyboard-accessible external links (`target="_blank" rel="noopener noreferrer"`), modals, collapsible past-availability toggle (`aria-expanded`), proper `<label>`/`aria-invalid`/`aria-describedby`/`role="alert"` attributes, and zero horizontal overflow at `375px` and `1280px+`.

## High-level technical constraints

- **Delivery Dependencies:** Depends on Delivery 1 (`tasks/prd-streaming-services-catalog/prd.md`) for platform streaming services; integrates optionally/cleanly with Delivery 2 (`tasks/prd-user-streaming-subscriptions/prd.md`) to badge actively subscribed platforms for authenticated users and coexists cleanly with Delivery 3 (`tasks/prd-user-series-watch-streamings/prd.md`) on `SeriesProfileView`.
- **Existing Architecture & Separation:** Must integrate into the independent `frontend/` and `backend/` applications using reversible PostgreSQL `node-pg-migrate` migrations across `DATABASE_URL` and `TEST_DATABASE_URL`.
- **Database-Enforced Integrity:** Foreign keys must use `ON DELETE RESTRICT` on `streaming_service_id` and `ON DELETE SET NULL` on `created_by_user_id` / `updated_by_user_id`; database constraints must enforce `available_to >= available_from` when both are non-null and partial uniqueness on `(series_id, streaming_service_id, country_code) WHERE available_to IS NULL`.
- **Public Read Safety:** Public availability endpoints must expose only non-sensitive contributor display information (username, never email or internal secrets) and enforce strict server-side creator/`ADMIN` authorization checks on all update and delete operations.
- **Timezone-Safe Calendar Dates:** `availableFrom` and `availableTo` must be stored and compared as calendar dates (`YYYY-MM-DD`) without timezone day-shift bugs.
- **Quality & Performance:** Must maintain ≥ 80% test coverage across backend and frontend, pass lint/typecheck/build checks, and keep local read/write latency under 500 ms for 95% of requests.

## Out of scope

- **Friend Recommendations Engine (e.g., recommending a series to friends based on their active subscriptions):** Explicitly deferred to a future PRD that will build on this availability dataset together with Delivery 2 subscriptions.
- **Multi-Country Selector & Regional Auto-Detection UI:** While `countryCode` (ISO 3166-1 alpha-2, default `"BR"`) is stored per record for forward compatibility, multi-country filtering/selection UI and user country profiles are deferred to a future iteration.
- **Community Upvoting / Dispute / Report Workflows:** Moderation in this phase relies on creator ownership plus `ADMIN` edit/delete privileges rather than crowdsourced voting or flagging queues.
- **Automated Third-Party Streaming Availability Sync (JustWatch / TMDB / Reelgood):** Availability entries are manually contributed and curated by platform users and administrators.
- **Season-Level Availability or Direct Deep-Link Episode URLs:** Availability is recorded at the series + streaming service level, linking to the streaming service's main `websiteUrl` from Delivery 1.
