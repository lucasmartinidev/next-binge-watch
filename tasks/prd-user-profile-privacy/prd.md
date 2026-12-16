# Product Requirements Document (PRD)

## Overview

**NEXT BINGE WATCH** supports authenticated multi-user accounts with unique usernames, watchlists, custom lists, and streaming subscriptions, but users currently have no personal profile page or way to share selected information about themselves with other authenticated members. As the platform introduces friendships, contact circles, and list/series sharing without becoming a full social network, users need a clear, privacy-first identity page where they remain in complete control of what others can see.

This feature (**Delivery 1 of the User Profiles, Friendships & Sharing Roadmap**) introduces the **User Profile & Granular Privacy Controls** capability. Every authenticated user gets a dedicated profile page (`/u/:username`) displaying customizable identity fields (display name, short bio, initials-based avatar with selectable color, and country) alongside automatic account sections (member-since date, series watching statistics, and active streaming subscriptions). Each field and section has an independent visibility setting (`private`, `friends`, or `public` for logged-in users), defaulting to privacy-first settings, while `email` remains strictly private and `@username` remains visible to authenticated users. Unauthenticated visitors cannot view any user profile and are redirected to sign in.

## Objectives

### Business and Product Goals
- Give every authenticated user a clean personal profile at `/u/:username` that establishes identity for upcoming friendships and list sharing without introducing social-network feeds or public user directories.
- Enforce a privacy-first model where profile owners explicitly decide, per field and per section, whether information is visible only to themselves (`private`), only to friends (`friends`), or to all signed-in users (`public`).
- Guarantee zero accidental data leakage by enforcing visibility rules on the backend so unauthorized viewers never receive hidden fields in API responses.
- Establish the profile foundation and `friends` visibility level so Delivery 2 (`prd-user-friendships`) and Delivery 4 (`prd-shared-lists`) plug in seamlessly without schema rework.

### Success Criteria and Key Metrics
- **Authentication Boundary Integrity:** 100% of profile view and edit API requests reject unauthenticated callers (`401 Unauthorized`), and 100% of unauthenticated browser visits to `/u/:username` redirect to `/login`.
- **Zero Privacy Leakage:** 100% of API responses for non-owner profile requests omit (`null` / absent) every field and section whose visibility does not permit that viewer; `email`, `role`, and internal account credentials are never returned to non-owners.
- **Privacy-First Defaults:** 100% of existing and newly created user accounts start with `displayName` and `avatar` set to `public` (logged-in users) and `bio`, `country`, `memberSince`, `stats`, and `subscriptions` set to `private`.
- **Inactive & Unknown Account Safety:** 100% of non-owner requests for inactive (`isActive = false`) or nonexistent usernames return `404 Not Found` with indistinguishable responses.
- **Responsiveness, Localization & Accessibility:** 95% of profile reads and updates complete within 500 ms locally; 100% of UI labels, visibility badges, and error messages are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (View Own Profile):** As an authenticated user, I want to open my own profile page (`/u/:username`) from the navigation header so that I can see my identity card, watching statistics, active streaming subscriptions, and the current visibility status of each item.
- **US2 (Edit Profile Details):** As an authenticated user, I want to edit my display name, short bio, avatar color, and country (ISO-2) so that other authenticated users who look up my username can easily recognize me.
- **US3 (Configure Per-Field & Per-Section Privacy):** As an authenticated user, I want to independently set the visibility of each profile field (`displayName`, `avatar`, `bio`, `country`) and each account section (`memberSince`, `stats`, `subscriptions`) to `Private`, `Friends only`, or `Public (logged-in users)` so that I share only what I am comfortable exposing.
- **US4 (View Another User's Profile as a Logged-in User):** As an authenticated user visiting `/u/:username` for another active user, I want to see their `@username` along with only the fields and sections they marked as visible to me so that I can confirm who they are without seeing their private data.
- **US5 (Protect Private Email & Account Data):** As a platform user, I want my e-mail address and private account details to remain strictly hidden from all other users at all times so that my personal contact information is never exposed.
- **US6 (Restrict Unauthenticated Access):** As a platform owner, I want anonymous visitors attempting to open `/u/:username` or call profile endpoints to be blocked and sent to login so that user profiles are never publicly scraped on the open web.
- **US7 (Owner Visibility Awareness):** As a profile owner viewing my own profile, I want clear visibility indicators on each field and section so that I can immediately tell what is `Private`, `Friends only`, or `Public` without guessing.

## Core features

### 1. User Profile Data Model & Validation
Stores customizable profile attributes and per-field/per-section privacy settings for every user account.

At a high level, each user has one profile record (automatically initialized with privacy-first defaults for existing and newly created accounts) storing editable attributes and a visibility enum (`private` | `friends` | `public`) for every controllable item.

- **FR1:** Every user profile must store:
  - **Display Name (`displayName`):** Optional trimmed string (max 60 characters; blank clears to `null`).
  - **Bio (`bio`):** Optional trimmed short text (max 280 characters; blank clears to `null`).
  - **Avatar Color (`avatarColor`):** Required color token chosen from the platform's curated palette (consistent with existing color tokens, e.g., `cyan`, `violet`, `pink`, `amber`, `emerald`, `orange`, `sky`, `yellow`), defaulting to `cyan`. Avatar initials are derived automatically from `displayName` (when visible and non-empty) or `@username`.
  - **Country (`country`):** Optional uppercase ISO 3166-1 alpha-2 country code (e.g., `"BR"`, `"US"`; blank clears to `null`).
  - **Granular Visibility Settings:** Independent visibility setting (`private` | `friends` | `public`) for each of the following 7 items:
    1. `displayName` — default: `public`
    2. `avatar` — default: `public`
    3. `bio` — default: `private`
    4. `country` — default: `private`
    5. `memberSince` — default: `private`
    6. `stats` — default: `private`
    7. `subscriptions` — default: `private`
- **FR2:** Profile update operations must validate character limits (`displayName <= 60`, `bio <= 280`), allowed `avatarColor` values, valid ISO 3166-1 alpha-2 `country` codes when provided, and valid visibility enum values, rejecting invalid payloads with clear localized errors.
- **FR3:** Existing accounts (via migration backfill) and newly created accounts (via user creation) must automatically receive a default profile record without requiring manual initialization.

### 2. Automatic Account Sections on Profile
Surfaces existing platform data on the user profile under the owner's privacy controls.

At a high level, when viewing a profile where the viewer is authorized to see a section, the backend aggregates live read-only summaries from the user's account, watchlist, episode progress, and active streaming subscriptions.

- **FR4 (`memberSince`):** Displays the account's `createdAt` timestamp formatted according to the viewer's active locale (`en` or `pt-BR`) when visible to the viewer.
- **FR5 (`stats`):** Displays live series tracking summary metrics for the profile owner—total series in watchlist, counts by primary status (`Want to Watch`, `Watching`, `Watched`), and total watched episodes—when visible to the viewer.
- **FR6 (`subscriptions`):** Displays the profile owner's active streaming subscriptions (service name, logo/monogram fallback, and safe external website link) when visible to the viewer. Deactivated catalog services remain gracefully displayed if still referenced by an existing subscription, matching existing subscription behavior.

### 3. Server-Side Privacy Enforcement & Access Control
Guarantees that visibility boundaries cannot be bypassed via direct URL access or API inspection.

- **FR7:** All profile endpoints (reading own profile, reading `/u/:username`, updating own profile/privacy) must require an authenticated active user session; unauthenticated requests must fail with `401 Unauthorized`.
- **FR8:** Lookup by `:username` must be case-insensitive (matching existing `LOWER(username)` uniqueness). If no active user matches `:username`, the API must respond with `404 Not Found` and the UI must render a clean localized "User not found" state.
- **FR9:** When a user views their **own** profile, all fields and sections are returned along with the current visibility map and private account info (`email` visible only in owner context / edit panel).
- **FR10:** When a user views **another** active user's profile:
  - `@username` is always returned.
  - `email`, `role`, and the owner's raw privacy-settings map are **never** returned.
  - Each field/section is returned **only** if its visibility is `public`, or if its visibility is `friends` and the viewer is an accepted friend of the profile owner (in Delivery 1, prior to Delivery 2 friendships, no non-owner viewer is a friend, so `friends` fields remain safely hidden until Delivery 2 activates friendship resolution).
  - Any field or section hidden from the viewer must be omitted (`null` / absent) from the API payload—not returned and merely hidden in the UI.
  - If `avatar` visibility hides the owner's custom avatar from the viewer, the API omits `avatarColor` and the UI displays a neutral generic silhouette/fallback avatar instead of the owner's customized color.
- **FR11:** Only the authenticated profile owner may edit their own profile attributes and visibility settings (no cross-user profile mutation; `ADMIN` users also cannot arbitrarily overwrite another user's personal profile settings through user profile endpoints).

### 4. Profile Page UI, Navigation & Bilingual Localization
Provides a cohesive profile viewing and editing experience aligned with the platform's design system.

- **FR12:** Authenticated users must have a clear navigation entry in the header account menu (e.g., clicking their username or a **My Profile** / **Meu Perfil** link) routing directly to `/u/:username`.
- **FR13:** On `/u/:username`, the profile owner sees all sections with subtle visibility badges (`Private` / `Friends` / `Public`) and an **Edit Profile & Privacy** control to update attributes and per-field/section visibility with immediate persistence and feedback.
- **FR14:** When viewing another user's profile where all optional fields and sections are private (or hidden), the page must still render cleanly with the user's `@username`, neutral avatar fallback, and a clear localized empty/private-profile message (e.g., *"This user keeps their profile details private."*).
- **FR15:** All UI labels, visibility selectors, helper descriptions, empty states, and backend validation/error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US6, FR7):** Given an unauthenticated visitor navigates to `/u/:username` or calls any profile API endpoint, when the request is processed, then the API returns `401 Unauthorized` and the web application redirects to `/login`.
- **AC-02 (US1, FR1, FR3):** Given an existing or newly created authenticated user opens `/u/:username` for their own account without prior edits, when the profile loads, then their profile exists with privacy-first defaults (`displayName` and `avatar` set to `public`; `bio`, `country`, `memberSince`, `stats`, and `subscriptions` set to `private`), displaying their live watching stats, active subscriptions, and visibility badges for every controllable field/section.
- **AC-03 (US2, US3, FR1, FR2, FR11, FR13):** Given an authenticated user opens the Edit Profile & Privacy interface on their own profile, when they submit a valid display name, bio, avatar color, ISO-2 country code, and updated per-field/section visibility settings, then the changes persist across page reloads; when they submit invalid data (e.g., bio > 280 chars, display name > 60 chars, invalid country code `"BRA"`, invalid avatar color, or invalid visibility value), then the request is rejected with a localized validation error and no partial invalid state is saved.
- **AC-04 (US4, US5, FR4, FR5, FR6, FR9, FR10):** Given User A configures `displayName`, `avatar`, `bio`, and `stats` as `public`, `country` and `subscriptions` as `friends`, and `memberSince` as `private`, when authenticated User B visits `/u/userA` (case-insensitively, e.g., `/u/USERA`), then User B sees User A's `@username`, display name, custom avatar, bio, and watching statistics, while `country`, `subscriptions`, `memberSince`, `email`, and User A's visibility map are absent from both the rendered UI and the raw API response payload.
- **AC-05 (US4, FR10, FR14):** Given User A sets all 7 controllable fields/sections (including `displayName` and `avatar`) to `private`, when authenticated User B visits `/u/userA`, then User B sees only `@username`, a neutral fallback avatar, and a clean localized private-profile notice with zero leaked profile attributes.
- **AC-06 (US4, FR8):** Given an authenticated user requests `/u/nonexistent` or `/u/inactiveUser` (where `isActive = false`), when the profile is fetched, then the backend returns `404 Not Found` and the UI displays a localized "User not found" state.
- **AC-07 (US1, US7, FR12, FR15):** Given `/u/:username` and the Edit Profile & Privacy UI are viewed in both `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, badges, stats, subscription cards, and errors are localized, with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **Profile Owner:** Wants full clarity and control over what personal information is visible to others, with simple inline visibility selectors right next to each editable field and automatic section—never having to hunt through buried settings pages.
- **Authenticated Visitor:** Wants a clean, minimal identity view when visiting a known `@username` to recognize the person and see whatever bio, stats, or streaming services that user chose to share—without social-media clutter.

### Main Flows and Interactions
1. **Header Navigation:** Authenticated users click their username / **My Profile** (`Meu Perfil`) in the top navigation bar to open `/u/:username`.
2. **Profile View (`/u/:username`):**
   - **Header Card:** Avatar circle (initials + selected color when visible, or neutral fallback), display name (if visible), `@username`, optional country badge and member-since line (if visible), bio paragraph (if visible).
   - **Owner Controls:** When viewing their own profile, each field/section shows a compact visibility pill (`Private` / `Friends` / `Public`) and an **Edit Profile & Privacy** button opens the edit drawer/modal or inline editor.
   - **Action Slot (Forward-Compatible):** Clean visual space in the profile header for Delivery 2 friendship actions (Send Invite / Accept / Friends / Block) and below the header for Delivery 4 visible lists.
   - **Automatic Sections:**
     - **Watching Statistics Card:** Clean metric tiles (Total Series, Watching, Watched, Want to Watch, Episodes Watched).
     - **Streaming Subscriptions Card:** Grid/list of the user's active streaming service badges with logos/monograms and external links.
3. **Edit Profile & Privacy Form:**
   - Grouped into two clear blocks: **Identity Details** (Display Name, Avatar Color picker with live preview, Bio with character counter `0/280`, Country ISO-2 input/selector—each paired with its 3-option visibility selector) and **Account Sections Privacy** (`Member Since`, `Watching Statistics`, `Streaming Subscriptions`—each with its 3-option visibility selector, plus a read-only notice that E-mail is always private).
   - Clear save/cancel controls, inline validation feedback, and success toast/banner on save.

### UI/UX and Accessibility Requirements
- Follow the existing **Cyber-Neon Design System** (dark obsidian surface, subtle neon borders, high-contrast pills and cards consistent with `WatchlistView` and `SubscriptionsView`).
- Meet **WCAG 2.1 Level AA** contrast ratios (≥ 4.5:1 normal text, ≥ 3:1 interactive borders, badges, and focus rings).
- Provide full keyboard accessibility for the avatar color picker, per-field visibility selectors, and edit modal/drawer (proper `<label>` / `<fieldset>` / `<legend>` grouping, `aria-invalid`, `aria-describedby`, `role="alert"`, focus trapping and restoration).
- Ensure zero horizontal overflow at `375px` mobile and `1280px+` desktop viewports, safely wrapping long bios and display names.

## High-level technical constraints

- **Existing Architecture & Separation:** Must integrate into the existing independent `frontend/` (React 19, TypeScript, Vite, Tailwind CSS, React Router) and `backend/` (Node.js, Express 5, TypeScript, PostgreSQL 18.7) applications without creating a root `package.json`.
- **Reversible Schema Migration & Backfill:** Profile storage and privacy columns must be introduced via a reversible `node-pg-migrate` migration that cleanly backfills existing users and works identically on `DATABASE_URL` and `TEST_DATABASE_URL`.
- **Server-Verified Authentication & Authorization:** Must reuse existing session authentication middleware (`requireAuth` / `ProtectedRoute`) and strictly filter profile payloads server-side before serialization.
- **Privacy & Security:** Must treat `email`, `password_hash`, `client_salt`, and `role` as non-public data never serialized in cross-user profile responses; must avoid user enumeration differences between nonexistent and inactive users on non-owner lookups.
- **Forward Compatibility:** The visibility resolution boundary must cleanly accept an extensible viewer-relationship check (`owner` | `friend` | `authenticated`) so Delivery 2 (`prd-user-friendships`) can activate `friends` visibility and block enforcement without breaking the profile API contract.
- **Quality & Performance:** Must maintain ≥ 80% automated test coverage across unit/integration tests, pass lint/typecheck/build checks, and keep local profile read/write latency under 500 ms for 95% of requests.

## Out of scope

- **Exact Username Search, Friend Requests, Friend List & User Blocking:** Handled in Delivery 2 (`tasks/prd-user-friendships/prd.md`).
- **Private Contact Circles:** Handled in Delivery 3 (`tasks/prd-friend-circles/prd.md`).
- **List Visibility Settings & Displaying Shared/Public Lists on Profiles:** Handled in Delivery 4 (`tasks/prd-shared-lists/prd.md`).
- **Direct Series Sharing & "Shared with Me" Inbox:** Handled in Delivery 5 (`tasks/prd-series-sharing-inbox/prd.md`).
- **Profile Photo File Upload / Image Hosting:** Avatars use initials + curated color palette only; uploading or storing binary image files is excluded.
- **Public Unauthenticated Web Profiles or User Directories:** Profiles are strictly behind authentication and there is no browseable directory, search feed, or follower count.
- **Username or E-mail Self-Service Editing:** Changing `username` or `email` remains outside this PRD.
