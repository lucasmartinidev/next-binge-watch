# Product Requirements Document (PRD)

## Overview

Users of **NEXT BINGE WATCH** invest time curating both primary status lists (*Want to Watch*, *Watching*, *Watched*) and custom lists of TV series and people (actors, directors, creators), yet all lists are currently locked to their owner with no way to share them. With profiles (Delivery 1), mutual friendships and blocking (Delivery 2), and private contact circles (Delivery 3) in place, users can now share their lists deliberately with the exact audience they want.

This feature (**Delivery 4 of the User Profiles, Friendships & Sharing Roadmap**) introduces **Per-List Visibility Controls and Read-Only List Sharing**. Every primary and custom list starts as `Private` by default and can be configured by its owner as `Private`, `Selected friends` (picked individually or via Delivery 3's optional circle-filtered friend picker with snapshot semantics), `All friends`, or `Public` (visible to any signed-in user). Authorized viewers see visible lists on the owner's `/u/:username` profile and in a new **Shared with Me** (`/shared`) hub (starting with the **Lists** tab), inspect items in read-only mode—seeing catalog details plus the owner's watch status and episode progress while keeping the owner's other lists and personal watch streamings strictly hidden—and add any series or person directly to their own lists.

## Objectives

### Business and Product Goals
- Let users share any primary list (*Want to Watch*, *Watching*, *Watched*) or custom list (series or people) at the exact privacy level they choose without losing control over personal data.
- Leverage Delivery 3's private contact circles as an optional quick-filter/selection shortcut when sharing lists with selected friends, keeping access explicit and predictable (snapshot behavior).
- Give viewers a genuinely useful read-only browsing experience—showing catalog info plus the owner's watch status/progress alongside one-click actions to save items to their own watchlist/lists—without leaking other private lists or personal streaming logs.
- Establish the **Shared with Me** (`/shared`) destination with its **Lists** tab, ready for Delivery 5 (`prd-series-sharing-inbox`) to plug in the **Recommended Series** tab.

### Success Criteria and Key Metrics
- **Privacy-First Defaults & Authorization Integrity:** 100% of existing and newly created primary and custom lists default to `private`; 100% of unauthorized or unauthenticated reads return `401` (anonymous) or `404 Not Found` (non-owner without access or blocked relationship, preventing list ID enumeration).
- **Zero Cross-List or Watch-Streaming Leakage:** 100% of shared/public list item responses omit the owner's other lists (`lists`) and personal watch streamings (`watchStreamings`), exposing only catalog metadata plus the owner's watch status/episode progress on each series.
- **Automatic Revocation on Unfriend/Block:** 100% of unfriend and block actions atomically revoke explicit direct list shares (`list_shares`) in both directions and immediately cut off friend/blocked access.
- **Snapshot Circle Semantics:** 100% of lists shared via the circle filter persist explicit individual friend recipients so adding/removing members from a circle later never alters existing list access.
- **Responsiveness, Localization & Accessibility:** 95% of list-sharing configuration and shared-list reads complete within 500 ms locally; 100% of UI labels, visibility controls, badges, and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Configure List Visibility):** As a list owner, I want to set the visibility of any primary list (*Want to Watch*, *Watching*, *Watched*) or custom list (series or people) to `Private`, `Selected friends`, `All friends`, or `Public (logged-in users)` so that each list has the exact audience I intend.
- **US2 (Share a List with Friends Using Optional Circle Filter):** As a list owner choosing `Selected friends`, I want to pick specific friends—optionally filtering and bulk-selecting by my private contact circles (e.g., *Family* or *Coworkers*)—and later add or revoke individual recipients without changing my circles.
- **US3 (Browse Visible Lists on a User's Profile):** As an authenticated user viewing `/u/:username`, I want to see all lists that the profile owner made visible to me (`Public`, plus `All friends` and `Selected` lists if we are friends) and click any list to inspect its contents.
- **US4 (Find Lists Shared Directly with Me):** As a recipient, I want a dedicated **Shared with Me** (`/shared`) page with a **Lists** tab (filterable by friend and searchable by name) so that I can easily find lists friends shared directly with me without visiting each profile individually, and leave/hide a shared list if I no longer want it in my inbox.
- **US5 (View Shared List Read-Only & Save Items to My Watchlist):** As an authenticated viewer opening a shared or public list, I want to see each series' catalog details together with the owner's watch status and progress (e.g., *"Watching — 60%"*), see whether each item is already in my own lists, and add items directly to my own watchlist/lists—while knowing I cannot accidentally edit the owner's list.
- **US6 (Protect Private Context in Shared Lists):** As a list owner sharing one custom list, I want to be confident that viewers cannot see my other private lists or which streaming services I personally log for watching those series.
- **US7 (Automatic Share Revocation):** As a list owner, when I unfriend or block someone, I want all direct list shares and friend-only access with them to be revoked immediately and automatically.

## Core features

### 1. Per-List Visibility & Direct Share Recipients
Extends existing primary and custom lists with privacy controls and explicit friend-level shares.

At a high level, every row in `user_lists` gains a `visibility` setting (`private` | `selected` | `friends` | `public`, defaulting to `private`), and lists in `selected` mode store explicit `(list_id, shared_with_user_id)` recipient records.

- **FR1:** Every user list—both the 3 primary system lists (`want_to_watch`, `watching`, `watched`) and all custom lists (`series` and `person`)—must support 4 visibility modes:
  - `private` (default for all existing and newly created lists): visible only to the owner.
  - `selected`: visible to the owner and to explicitly listed accepted friends.
  - `friends`: visible to the owner and to all currently accepted friends.
  - `public`: visible to any authenticated active user (except blocked relationships).
- **FR2:** When configuring `selected` visibility, the owner may specify zero or more accepted friend user IDs (using Delivery 3's Circle-Filtered Friend Picker in the UI); the backend must verify every recipient is currently an accepted friend (rejecting self, non-friends, pending invitees, inactive users, and blocked users with a clear localized error).
- **FR3:** Selecting a circle in the UI picker expands its current members into individual recipient selections (snapshot semantics); subsequent changes to the owner's circles must never grant or revoke access to previously saved list shares.
- **FR4:** Switching a list away from `selected` (to `private`, `friends`, or `public`) must atomically clear any direct recipient rows for that list so stale direct-share entries do not linger in recipients' **Shared with Me -> Lists** tab.
- **FR5:** Owners must be able to manage visibility and recipients from both `/watchlist` (list cards) and `/watchlist/:listId` (list header), as well as copy the list's shareable in-app URL (`/u/:username/lists/:listId`).

### 2. Server-Side Authorization & Read-Only Shared List Detail
Enforces strict read-only access and data minimization when non-owners view a list.

- **FR6:** Reading another user's list (via `/u/:username/lists/:listId` or its corresponding API endpoint) must require an authenticated active session (`401 Unauthorized` for anonymous requests).
- **FR7:** Access to a non-owner's list must be granted **only** when:
  - The list owner is active and neither user has blocked the other, **AND**
  - The list's `visibility` is `public`, OR (`visibility` is `friends` and viewer is an accepted friend), OR (`visibility` is `selected` and viewer is an accepted friend with an active direct-share record for that list).
  - In all denied cases (nonexistent list, private list, non-friend, unshared `selected` list, inactive owner, or blocked user), the backend must return `404 Not Found` to prevent list UUID probing.
- **FR8:** For **series lists** viewed by a non-owner, each returned item must include:
  - Catalog metadata (`seriesId`, `name`, `localizedName`, `imageUrl`, `genres`, `rating`, `tvmazeUrl`).
  - Owner's tracking summary on that series (`ownerStatus`, `ownerWatchedEpisodes`, `ownerTotalEpisodes`, `ownerProgressPercent`).
  - Viewer's own watchlist state on that series (`viewerInWatchlist`, `viewerStatus`) so the UI can show "Already in your watchlist" or offer a quick **Add to Watchlist** action.
  - **Explicitly excluded:** Owner's other list memberships (`lists`) and owner's personal watch streamings (`watchStreamings`) must **never** be serialized in the response.
- **FR9:** For **person lists** viewed by a non-owner, each returned item must include catalog metadata (`personId`, `name`, `imageUrl`, `country`, `tvmazeUrl`) and the viewer's own custom-list indicator/action, while strictly excluding the owner's other person lists.
- **FR10:** All write endpoints for lists (rename, edit, delete, change visibility, manage recipients, add/remove items) must remain strictly restricted to the list owner.

### 3. Profile Lists Section & Automatic Revocation
Connects visible lists to `/u/:username` and synchronizes share cleanup with friendship termination.

- **FR11:** Update `/u/:username` (from Delivery 1) to display a **Lists** section containing every list belonging to that user that the current viewer is authorized to see:
  - When viewing **own profile**, show all lists with their current visibility badge (`Private`, `Selected (N)`, `Friends`, `Public`) and a quick **Manage Sharing** action.
  - When viewing **another user's profile**, show only lists authorized under FR7 (separated cleanly or badged as Primary / Custom and Series / People), clicking through to `/u/:username/lists/:listId`. If no lists are visible to the viewer, hide the list items gracefully (or show a clean empty state if the viewer has other visible profile sections).
- **FR12:** Extending Delivery 2's **Unfriend** and **Block** flows, unfriending or blocking must atomically delete all direct list-share rows (`list_shares`) between the two users in both directions within the same database transaction.

### 4. "Shared with Me" Hub (`/shared`) — Lists Tab
Gives recipients a central place to discover and manage lists shared directly with them.

- **FR13:** Introduce a protected `/shared` route linked from the top navigation bar (**Shared with Me** / **Compartilhado comigo**) with a clean tabbed shell starting with the **Lists** tab (designed to host Delivery 5's **Recommended Series** tab alongside it).
- **FR14:** The **Lists** tab must display all lists currently shared directly with the authenticated user (`visibility = 'selected'` with a valid direct-share record from an active accepted friend), ordered by most recently shared/updated, showing: list icon/color, name, entity type (`Series` / `People`), item count, owner avatar + display name + `@username`, and shared date.
- **FR15:** The **Lists** tab must provide a **Filter by friend** selector (listing friends who have shared at least one list with the user) and a text search filter by list name.
- **FR16:** Recipients must be able to **Remove from my view / Leave share** on any directly shared list (with confirmation), deleting only their own `list_shares` row without affecting the owner's list or other recipients.

### 5. Bilingual Localization (`en` and `pt-BR`)
- **FR17:** All visibility labels, share modals, recipient badges, profile list sections, read-only banners, quick-add actions, `/shared` tabs/filters, and backend error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, FR1, FR5):** Given existing primary lists (*Want to Watch*, *Watching*, *Watched*) and custom lists (series and people) after migration, when the owner inspects `/watchlist` or `/watchlist/:listId`, then every list defaults to `Private`; when the owner updates a list's visibility to `Friends` or `Public` (or back to `Private`), then the new visibility persists across reloads and updates the list's visibility badge immediately.
- **AC-02 (US2, FR2, FR3, FR4, FR5):** Given User A opens **Share & Visibility** on a custom or primary list, selects `Selected friends`, filters by their private circle `"Family"`, clicks **Select circle**, and saves, then all current members of `"Family"` are persisted as individual recipients; if User A later adds a new friend to `"Family"` or removes someone from `"Family"`, the list's recipients do **not** change; attempting to submit a non-friend ID via API is rejected with a localized error; switching the list from `Selected friends` to `Private` clears its direct-share records.
- **AC-03 (US3, FR6, FR7, FR11):** Given User A has 4 lists (`Private`, `Selected` shared only with User B, `Friends`, and `Public`), when authenticated User B (accepted friend) visits `/u/userA`, User B sees the `Selected`, `Friends`, and `Public` lists; when authenticated User C (not a friend) visits `/u/userA`, User C sees only the `Public` list; when an unauthenticated visitor or a user blocked by User A requests any of User A's list endpoints, the API returns `401` (unauthenticated) or `404` (blocked/unauthorized).
- **AC-04 (US5, US6, FR8, FR9, FR10):** Given User B opens User A's shared series list at `/u/userA/lists/:listId`, when the page renders and the API payload is inspected, then each series displays catalog details plus User A's watch status and progress (e.g., *"Watching — 60%"*) alongside a quick **Add to my Watchlist** action (or "In your watchlist" badge), while User A's other lists and personal `watchStreamings` are completely absent from both the UI and raw API JSON; User B has no edit/delete controls and any direct mutation API call by User B is rejected (`403`/`404`).
- **AC-05 (US4, FR13, FR14, FR15, FR16):** Given User A and User B share lists directly (`Selected`) with User C, when User C opens `/shared` (**Lists** tab), then both shared lists appear with owner details and item counts, can be filtered by friend or searched by name, open cleanly in read-only mode, and clicking **Leave share** removes that list from User C's `/shared` view without altering the owner's list or other recipients' access.
- **AC-06 (US7, FR7, FR12):** Given User A shared a list directly (`Selected`) and has a `Friends` list visible to User B, when User A unfriends or blocks User B, then User B's direct share record is immediately deleted, the list disappears from User B's `/shared` -> **Lists** tab, and requesting `/u/userA/lists/:listId` returns `404 Not Found`.
- **AC-07 (FR17):** Given `/watchlist` share modals, `/u/:username` lists section, `/u/:username/lists/:listId`, and `/shared` (**Lists** tab) are viewed in `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, badges, progress indicators, and errors render cleanly with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **List Owner:** Wants an intuitive **Share & Visibility** button directly on every primary and custom list, clear awareness of who has access, and fast recipient selection using optional circle filters.
- **List Recipient / Viewer:** Wants a clean, distraction-free read-only list view that highlights what the owner is watching and how far along they are, paired with a frictionless way to save intriguing series/people to their own library.

### Main Flows and Interactions
1. **Owner Share & Visibility Modal (from `/watchlist`, `/watchlist/:listId`, or own `/u/:username`):**
   - Radio/segmented selector for the 4 visibility modes with plain-language descriptions:
     - **Private:** Only you can view this list.
     - **Selected friends:** Only the friends you pick below can view this list.
     - **All friends:** Every accepted friend can view this list on your profile.
     - **Public (logged-in users):** Any signed-in user visiting your profile or direct link can view this list.
   - When **Selected friends** is chosen, renders Delivery 3's **Circle-Filtered Friend Picker** inline with selected recipient chips and individual remove controls.
   - Includes a **Copy link** button (when not `Private`) that copies `/u/:username/lists/:listId` with accessible confirmation feedback.
2. **Read-Only Shared List Page (`/u/:username/lists/:listId`):**
   - Banner clearly identifying the list as read-only and showing owner avatar, display name/`@username` (linking back to `/u/:username`), list icon/color, description, tags, and item count.
   - Series grid/list cards showing cover art, title, genres, rating, a compact **Owner progress pill** (e.g., *"Watching · 60%"* / *"Assistindo · 60%"*), link to `/series/:id`, and a one-click **+ Add to Watchlist** (or *"In your Watchlist"* badge) button.
   - Person list cards showing portrait, name, country, link to `/people/:id`, and quick **Save to My Lists** action.
3. **Shared with Me (`/shared`) — Lists Tab:**
   - Top nav link **Shared with Me** (`Compartilhado comigo`) routing to `/shared`.
   - Tab bar featuring **Lists** (active; structured cleanly to add **Recommended Series** in Delivery 5).
   - Filter bar with **Friend** dropdown (`All friends` + friends who shared lists) and list-name search input.
   - Card grid with quick open link and secondary **Remove from my view** action.

### UI/UX and Accessibility Requirements
- Follow the existing **Cyber-Neon Design System** and list badge styling (`ListIconId`, `ListColorId`).
- Meet **WCAG 2.1 Level AA** contrast ratios (≥ 4.5:1 normal text, ≥ 3:1 pills, progress bars, buttons, and focus rings).
- Ensure full keyboard operability for visibility radio groups, the embedded Circle-Filtered Friend Picker, copy-link confirmation (`aria-live="polite"`), quick-add buttons, and confirmation dialogs.
- Ensure zero horizontal overflow at `375px` mobile and `1280px+` desktop viewports.

## High-level technical constraints

- **Existing Architecture & Separation:** Must integrate into the existing independent `frontend/` and `backend/` applications without adding a root `package.json`.
- **Reversible Schema Migration:** Adding `visibility` to `user_lists` (default `'private'`, constrained to `'private' | 'selected' | 'friends' | 'public'`) and creating `list_shares` (referencing `user_lists(id)` and `users(id)` with `ON DELETE CASCADE`) must be done via a reversible `node-pg-migrate` migration that preserves all existing lists safely.
- **Dedicated Shared-View Projection:** Backend queries for non-owner list views must use a dedicated projection that explicitly omits the owner's other lists and personal `watchStreamings`, rather than reusing the owner's full `WatchlistItem` payload and stripping fields in the frontend.
- **Transactional Cleanup:** Unfriend, block, and visibility-mode changes away from `selected` must delete affected `list_shares` rows transactionally.
- **Quality & Performance:** Must maintain ≥ 80% automated test coverage across unit/integration tests, pass lint/typecheck/build checks, and keep local request latency under 500 ms for 95% of calls.

## Out of scope

- **Direct Series Recommendations & "Recommended Series" Inbox Tab / Unread Badge:** Handled in Delivery 5 (`tasks/prd-series-sharing-inbox/prd.md`).
- **Collaborative List Editing:** Shared lists are strictly read-only for recipients; multi-user co-editing or comments on lists are excluded.
- **One-Click Full List Cloning:** Viewers can add individual series or people from a shared list to their own watchlist/lists; bulk-cloning an entire list is deferred.
- **Public Unauthenticated Share Links:** Viewing any shared or public list strictly requires signing in.
- **Dynamic Circle-Linked List Permissions:** Changing members of a private contact circle never retroactively alters already-shared lists.
