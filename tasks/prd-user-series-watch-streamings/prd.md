# Product Requirements Document (PRD)

## Overview

When **NEXT BINGE WATCH** users organize TV series into their primary lists (`Want to Watch`, `Watching`, `Watched`) and custom series lists, they currently cannot record *which streaming service* they plan to use, are currently using, or previously used to watch each series—nor track the personal viewing dates associated with that platform (for example, recording that they watched *"I'm Not a Robot"* on Viki Rakuten from January to February 2023, or started a rewatch on Netflix this month). Furthermore, users cannot filter their watchlists by streaming service to decide what to watch on the platforms they already subscribe to.

This feature (Delivery 3 / Use Case 2A of the Streaming Platform Roadmap) builds on the Admin Streaming Services Catalog (`tasks/prd-streaming-services-catalog/prd.md`) and User Streaming Subscriptions (`tasks/prd-user-streaming-subscriptions/prd.md`) to introduce **Personal Series Watch Streamings**. For every tracked series in a user's watchlist (shared across primary and custom lists), authenticated users can optionally attach one or more personal streaming watch records—each with a generated UUID, a streaming service, a watch status (`want_to_watch`, `watching`, `watched`), and status-validated personal watch dates (`startedAt`, `finishedAt`). Selectors prioritize and highlight the user's actively subscribed platforms, watchlist and list cards display streaming badges, and users can filter their Watchlist and List Detail views by streaming service.

## Objectives

### Business and Product Goals
- Allow authenticated users to track where they plan to watch, are currently watching, or previously watched each series in their personal lists, including multi-platform and rewatch history.
- Keep adding series to primary and custom lists fast and frictionless by keeping streaming attachment optional while sharing linked streaming data cleanly across all lists containing that series.
- Connect personal streaming tracking directly to the user's active subscriptions (Delivery 2) by surfacing subscribed services first and highlighting subscription status visually.
- Help users quickly find what to watch next by adding streaming badges and streaming-service filtering on Watchlist and List Detail views.

### Success Criteria and Key Metrics
- **Status-Driven Date Integrity:** 100% of watch streaming create/edit operations strictly enforce status-dependent date rules (`want_to_watch`: optional `startedAt` including future planned dates, `finishedAt` empty; `watching`: required non-future `startedAt`, `finishedAt` empty; `watched`: required non-future `startedAt` and `finishedAt` with `finishedAt >= startedAt`).
- **Zero Duplicate Data Entry Across Lists:** 100% of a user's watch streaming entries are scoped per tracked series (`user + series`), automatically reflected across the primary list and all custom lists containing that series, and cleaned up in cascade when the series is completely removed from the watchlist.
- **Complete User Isolation:** 0% cross-user leakage—personal watch streaming entries and filters are strictly scoped to the authenticated user.
- **Subscription-Aware Selection:** 100% of streaming service selectors group and highlight the user's active subscriptions ahead of other active catalog platforms while still permitting selection of any active platform.
- **Responsiveness, Localization & Accessibility:** 95% of list/watchlist loads and watch streaming mutations complete within 500 ms locally; 100% of UI copy and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Add Watch Streaming When Adding Series to Lists):** As an authenticated user adding a series to a primary or custom list, I want the option to select the streaming service I will use (or am using / used) and its corresponding dates right inside the Manage Lists modal, while still being able to save the series without picking a streaming service if I prefer.
- **US2 (Track Personal Dates by Watch Status):** As an authenticated user, I want date requirements to match my viewing state—optional planned start date when I plan to watch (`want_to_watch`), required start date when I am currently watching (`watching`), and required start and finish dates when I finished watching (`watched`)—so my personal watch history stays accurate and meaningful.
- **US3 (Maintain Multiple Watch Streaming Records per Series):** As an authenticated user who watched a series on one service in the past (e.g., Viki Rakuten) and later rewatches or continues it on another service (e.g., Netflix), I want to attach multiple streaming watch entries to the same series without overwriting my earlier history.
- **US4 (Shared Across Primary & Custom Lists + Cascade Cleanup):** As an authenticated user whose series belongs to both a primary list and multiple custom lists, I want its linked streaming records to appear consistently across all those lists without re-entering them, and to be removed automatically if I remove the series completely from my watchlist.
- **US5 (Subscribed Platforms Highlighted First):** As an authenticated user selecting a streaming service for a series, I want my actively subscribed services from Delivery 2 grouped and highlighted at the top of the selector (and badged visually), while still being able to pick any active service in the platform catalog.
- **US6 (Manage Watch Streamings on Series Profile):** As an authenticated user viewing a tracked series on `SeriesProfileView`, I want a dedicated section to view, add, edit, and delete my personal watch streaming records for that series.
- **US7 (Filter Watchlist & Lists by Streaming Service):** As an authenticated user browsing my Watchlist or any custom Series List, I want to see streaming badges on each series card and filter my series by a specific streaming service (or by my actively subscribed services) so I can immediately pick a show to watch on a platform I have right now.

## Core features

### 1. Personal Watch Streaming Model & Status-Dependent Date Validation
Models personal viewing records per tracked series with strict date rules matched to `want_to_watch`, `watching`, and `watched`.

At a high level, each watch streaming entry is owned by a user, tied to a tracked series in their watchlist, references a streaming service from Delivery 1, carries its own `watchStatus`, and validates `startedAt` / `finishedAt` according to that status.

- **FR1:** Each personal watch streaming entry must store:
  - **ID:** Auto-generated unique UUID identifier.
  - **User & Tracked Series:** Scoped to `(userId, seriesId)` referencing the user's tracked series in `watchlist_items` (`ON DELETE CASCADE` when the series is completely removed from the user's watchlist/lists).
  - **Streaming Service:** Reference to a catalog streaming service (`streamingServiceId`); creating a new entry requires the service to exist and be active (`isActive = true`). Existing entries referencing a later-deactivated service remain readable, editable, and deletable.
  - **Watch Status (`watchStatus`):** Required per entry—strictly `'want_to_watch'`, `'watching'`, or `'watched'` (in the UI, pre-filled from the series' current primary list status when adding a new entry).
  - **Start Date (`startedAt`) & Finish Date (`finishedAt`):** Calendar dates (`YYYY-MM-DD`) validated strictly by `watchStatus`:
    - When `watchStatus = 'want_to_watch'`: `startedAt` is **optional** (may be past, today, or a future planned date); `finishedAt` **must be `null`**.
    - When `watchStatus = 'watching'`: `startedAt` is **required** and must satisfy `startedAt <= today`; `finishedAt` **must be `null`**.
    - When `watchStatus = 'watched'`: both `startedAt` and `finishedAt` are **required**, both must satisfy `<= today`, and `finishedAt >= startedAt`.
  - **Timestamps:** Creation and last-updated timestamps.
- **FR2:** Violating any status-date rule (for example, omitting `startedAt` for `watching`, supplying `finishedAt` for `want_to_watch` or `watching`, omitting `startedAt` or `finishedAt` for `watched`, supplying future dates for `watching`/`watched`, or setting `finishedAt < startedAt`) must be rejected with clear localized validation errors.

### 2. Multi-Entry History, Optionality & Lifecycle Operations
Supports flexible personal viewing histories while keeping list management effortless.

- **FR3:** Attaching a watch streaming entry when adding a series to primary or custom lists must remain **optional**; existing quick-add and list-management flows must continue working with zero required streaming input.
- **FR4:** A user must be able to create **multiple watch streaming entries** for the same tracked series (including multiple records across different platforms or separate viewing periods on the same platform).
- **FR5:** Authenticated users must be able to list, add, edit (updating `streamingServiceId` to an active service, `watchStatus`, `startedAt`, `finishedAt`), and delete individual watch streaming records for any of their tracked series.
- **FR6:** Watch streaming entries for a series must be returned in a deterministic, user-friendly order: active viewing (`watching`) first, planned (`want_to_watch`) next, and completed (`watched`) last, sorted by most recent date (`finishedAt` / `startedAt` / `createdAt`) descending within each group.
- **FR7:** Removing a series completely from the user's watchlist (all primary and custom lists) must automatically delete its associated watch streaming records; removing a series only from a single custom list while it remains in the watchlist must preserve its watch streaming records.

### 3. Subscription-Aware Service Selection & Visual Indicators
Integrates Delivery 2 active subscriptions into every selection and display point.

- **FR8:** When selecting a streaming service for a series, the user must be able to choose **any active service** from the Delivery 1 catalog.
- **FR9:** The streaming service selector must group and present the user's **actively subscribed services** (from Delivery 2) first, followed by other active catalog services, and visually indicate subscription status (e.g., an active-subscription badge/indicator) both in the selector and on saved watch streaming entries.

### 4. Integration Across Lists Modal, Series Profile, Cards & Watchlist Filters
Surfaces personal streaming information everywhere users organize or browse their tracked series.

- **FR10 (Manage Series Lists Modal):** The modal used to assign a series to primary and custom lists must include an optional **Streaming** section where the user can view existing watch streaming entries for that series or add/edit/remove an entry right while saving list memberships (if the series is not yet in the watchlist and the user selects a list + streaming entry, both are persisted cleanly).
- **FR11 (Series Profile Section):** On `SeriesProfileView` for an authenticated user whose series is tracked in their watchlist, display a dedicated **"Where I Watch / Watched"** section showing all personal watch streaming records (platform logo/fallback, name, subscription indicator, `watchStatus` pill, formatted start/finish dates) with inline **Add**, **Edit**, and **Delete** actions.
- **FR12 (Series Card Badges):** On Watchlist and List Detail views (for series lists), each series card with linked watch streaming entries must display compact streaming badge(s) (platform logo/fallback + name, collapsing overflow into a `+N` badge when a series has many entries).
- **FR13 (Streaming Filter on Watchlist & List Detail):** Watchlist and Series List Detail views must include a streaming filter control allowing users to filter their displayed series by:
  - **All Services** (default, no streaming filter),
  - **My Active Subscriptions** (series with at least one watch streaming entry matching an active subscription of the user),
  - **Specific Streaming Service** (any platform present in the user's catalog/entries), or
  - **No Streaming Linked** (tracked series without any watch streaming record).
  The streaming filter must compose cleanly with existing status/tag filters.

### 5. Security, Multi-User Isolation & Bilingual Localization
- **FR14:** All watch streaming APIs and UI sections must require authentication (`401 Unauthorized` when unauthenticated) and scope strictly to the session user's `userId`; users cannot read, create, edit, or delete another user's records.
- **FR15:** All labels, status-specific date helper hints, selector group headings, subscription indicators, filter options, empty states, and validation/error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, US2, FR1, FR2, FR3):** Given an authenticated user opens the Manage Lists modal for a series not yet in their watchlist, when they assign it to `Want to Watch` without selecting a streaming service, then the series is added cleanly with zero streaming records; when they add a watch streaming record with `watchStatus: "want_to_watch"`, an active service, and an optional future planned `startedAt` (and empty `finishedAt`), then the record persists with a generated UUID; when `finishedAt` is supplied for `want_to_watch`, creation is rejected with a localized validation error.
- **AC-02 (US2, FR1, FR2):** Given an authenticated user adds or edits a watch streaming record with `watchStatus: "watching"`, when `startedAt` is omitted, is in the future, or `finishedAt` is provided, then the operation is rejected with a localized error; when `startedAt <= today` and `finishedAt` is empty, then it persists cleanly.
- **AC-03 (US2, FR1, FR2):** Given an authenticated user adds or edits a watch streaming record with `watchStatus: "watched"`, when either `startedAt` or `finishedAt` is missing, either is in the future, or `finishedAt < startedAt`, then the operation is rejected with a localized error; when both dates are `<= today` and `finishedAt >= startedAt`, then it persists cleanly.
- **AC-04 (US3, US6, FR4, FR5, FR6):** Given an authenticated user has a tracked series on `SeriesProfileView`, when they add a `watched` entry on `Viki Rakuten` (`2023-01-10` to `2023-02-05`) and a second `watching` entry on `Netflix` (`2026-12-01`), then both entries persist with distinct UUIDs, appear in the personal watch streaming section ordered with `watching` ahead of `watched`, and can each be individually edited or deleted.
- **AC-05 (US4, FR7):** Given a tracked series belongs to both a primary list (`Watching`) and two custom lists (`K-Dramas`, `Favorites`) and has watch streaming entries, when viewed in any of those lists, the same streaming badges appear on the series card; when removed from `Favorites` only, the streaming entries remain intact; when completely removed from the watchlist, all watch streaming entries for that series are deleted automatically.
- **AC-06 (US5, FR8, FR9):** Given an authenticated user has an active subscription to `Netflix` (from Delivery 2) and no active subscription to `Max`, when they open the streaming selector for a series, then `Netflix` appears in the highlighted **"My Active Subscriptions"** group ahead of `Max` in **"Other Services"**, and the user can still select `Max` and see a clear visual indicator distinguishing subscribed vs. unsubscribed services.
- **AC-07 (US7, FR12, FR13):** Given an authenticated user has tracked series linked to `Netflix` (actively subscribed), `Viki Rakuten` (not subscribed), and a series with no streaming linked, when they view Watchlist or a custom Series List and filter by `Netflix`, `My Active Subscriptions`, or `No Streaming Linked`, then only matching series are shown, and clearing the filter restores the full list.
- **AC-08 (FR1, FR14, FR15):** Given an `ADMIN` deactivates a streaming service already linked to a user's watch record, that existing record remains visible and editable/deletable; given another user (`User B`) attempts to view or mutate `User A`'s watch streaming records, zero cross-user data is exposed; and across `en` and `pt-BR` on desktop (`1280px+`) and mobile (`375px`), all modals, Series Profile sections, card badges, and filters meet WCAG 2.1 Level AA with zero horizontal overflow.

## User experience

### User Profiles and Needs
- **Authenticated Viewer (`USER` and `ADMIN`):** Wants an effortless way to note where they plan to watch or watched a series while organizing lists, immediately spot which shows match their active subscriptions, and filter their backlog by streaming service when choosing what to watch next.

### Main Flows and Interactions
1. **Manage Series Lists Modal (Search / Series Profile / Cards):**
   - Retains the existing primary status selector (`Want to Watch`, `Watching`, `Watched`) and custom list checkboxes at the top.
   - Adds a collapsible/clean **"Where I Watch / Watched (Optional)"** subsection showing existing watch streaming entries (if any) and an **Add Streaming** inline form with:
     - **Streaming Service** grouped dropdown (**My Active Subscriptions** first with subscribed badge, then **Other Services**).
     - **Status** selector (`Want to Watch`, `Watching`, `Watched`) auto-synced to the selected primary status by default.
     - Dynamic date fields driven by `watchStatus`:
       - `Want to Watch`: optional **Planned Start Date** (`startedAt`).
       - `Watching`: required **Start Date** (`startedAt`, max = today).
       - `Watched`: required **Start Date** + required **Finish Date** (`startedAt`, `finishedAt`, max = today, `finishedAt >= startedAt`).
2. **Series Profile (`SeriesProfileView`):**
   - For tracked series, shows a clean Cyber-Neon card section **"My Streaming Watch Log"** displaying all personal entries (logo/fallback, service name, "Subscribed" pill when active in Delivery 2, watch status pill, formatted dates) with **Add**, **Edit**, and **Delete** buttons.
3. **Watchlist & List Detail Views (`/watchlist`, `/watchlist/:listId`):**
   - Series cards show compact streaming platform chips alongside existing list badges (up to 2 visible + `+N` overflow).
   - Filter bar adds a **Streaming** filter selector (`All`, `My Active Subscriptions`, individual platforms, `No Streaming Linked`).

### UI/UX and Accessibility Requirements
- Maintain strict consistency with the **Cyber-Neon Design System** and existing `ManageListsModal` / `SeriesProfileView` / `WatchlistView` layouts.
- Meet **WCAG 2.1 Level AA** contrast ratios, semantic `<optgroup>` or accessible grouped listbox semantics for the subscription-prioritized selector, clear dynamic helper text explaining why date fields are optional vs. required for each watch status, `aria-invalid`, `aria-describedby`, and `role="alert"` for inline errors.
- Zero horizontal overflow across `375px` mobile and `1280px+` desktop viewports.

## High-level technical constraints

- **Delivery Dependencies:** Depends directly on Delivery 1 (`tasks/prd-streaming-services-catalog/prd.md`) for active streaming services and Delivery 2 (`tasks/prd-user-streaming-subscriptions/prd.md`) for querying the authenticated user's active subscribed service IDs.
- **Existing Architecture & Separation:** Must integrate into the independent `frontend/` and `backend/` applications using reversible PostgreSQL `node-pg-migrate` migrations across `DATABASE_URL` and `TEST_DATABASE_URL`.
- **Database-Enforced Referential & Date Invariants:** Foreign keys must enforce `(user_id, series_id)` cascading deletion from `watchlist_items` (`ON DELETE CASCADE`) and protected catalog references to `streaming_services` (`ON DELETE RESTRICT`); database check constraints must mirror the status-dependent `started_at`/`finished_at` presence and ordering rules.
- **Timezone-Safe Calendar Dates:** `startedAt` and `finishedAt` must be stored and compared as calendar dates (`YYYY-MM-DD`) without timezone offset drift.
- **Privacy & Ownership:** All personal watch streaming records are strictly private to the owning authenticated user; `userId` must always come from the server-verified session.
- **Quality & Performance:** Watchlist and List Detail queries must load linked streaming badges efficiently without N+1 database queries (≤ 500 ms local latency for 95% of requests), maintain ≥ 80% test coverage, and pass lint/typecheck/build checks.

## Out of scope

- **Platform-Wide / Collaborative Series Availability Catalog ("Where This Series Is Available"):** Handled separately in Delivery 4 (`tasks/prd-series-streaming-availability/prd.md`).
- **Friend Recommendations Engine (e.g., recommending a series to friends who subscribe to Netflix):** Explicitly deferred to a future PRD after Delivery 4 establishes the shared availability dataset.
- **Per-Episode or Per-Season Streaming Tracking:** Watch streaming entries are tracked at the series level, not per individual episode or season.
- **Automatic Status Sync Between Watchlist Primary Status and Existing Watch Streaming Entries:** Changing a series' primary status (e.g., via marking all episodes watched) does not automatically mutate or invalidate historical watch streaming entries (each entry maintains its own `watchStatus` independently, though the UI pre-fills new entries with the series' current primary status).
- **External Catalog Availability Scraping / Sync (JustWatch / TMDB):** All personal entries are recorded by the user from the Delivery 1 catalog.
