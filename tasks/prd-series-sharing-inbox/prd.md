# Product Requirements Document (PRD)

## Overview

Beyond sharing curated lists (Delivery 4), friends frequently want to point each other to a single TV series they just discovered or loved—sometimes sending the recommendation to one friend, and other times sending it to an entire personal circle such as *Family*, *English Class*, or *Coworkers* with a short personal note. Without a lightweight in-app recommendation inbox, users have to copy external links into messaging apps and manually re-search each suggested series inside **NEXT BINGE WATCH** to save it to their watchlist.

This feature (**Delivery 5—final delivery of the User Profiles, Friendships & Sharing Roadmap**) introduces **Direct Series Sharing and the "Recommended Series" Inbox**. From any series detail page (`/series/:id`), authenticated users can click **Share with Friends**, select one or more accepted friends using Delivery 3's optional **circle-filtered friend picker** (snapshot semantics), and attach an optional short note. Recipients receive these recommendations in the **Recommended Series** (`Séries indicadas`) tab of the **Shared with Me** (`/shared`) hub—surfaced by a discreet unread badge in the top navigation bar—where they can mark recommendations as seen, dismiss them, inspect the series, or add it directly to their watchlist in one click.

## Objectives

### Business and Product Goals
- Enable fast, frictionless 1-to-1 and 1-to-many series recommendations among accepted friends without introducing chat threads, comments, or social-network feeds.
- Reuse Delivery 3's private contact circles as an optional filter/bulk-select shortcut so recommending a series to a group (e.g., *Coworkers* or *Family*) takes seconds instead of typing username by username.
- Complete the **Shared with Me** (`/shared`) destination with a clear two-tab experience (**Lists** from Delivery 4 + **Recommended Series** from Delivery 5) paired with a discreet header unread badge.
- Close the discovery-to-tracking loop by allowing recipients to add any recommended series to their own watchlist directly from the inbox.

### Success Criteria and Key Metrics
- **Friend-Only Recipient Integrity:** 100% of direct series share requests require authentication (`401` for anonymous) and strictly verify every recipient is an active accepted friend (0 deliveries to non-friends, pending invitees, inactive users, blocked users, or self).
- **Inbox Action & Badge Accuracy:** 100% of unread badge counts in the top navigation match active unread incoming recommendations and update immediately upon marking as seen, dismissing, adding to watchlist, or blocking/unfriending.
- **Anti-Spam Deduplication:** 100% of repeated active shares from the same sender to the same recipient for the same series update the existing active recommendation cleanly rather than creating duplicate inbox clutter.
- **Privacy & Lifecycle Isolation:** 100% of unfriend and block actions atomically remove series recommendations between the two users in both directions; no private circle metadata is ever exposed to recipients.
- **Responsiveness, Localization & Accessibility:** 95% of share creation, inbox reads, and seen/dismiss mutations complete within 500 ms locally without live TVmaze fan-out calls; 100% of UI labels, badges, modals, and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Share a Series with Friends & Circles):** As an authenticated user viewing a TV series (`/series/:id`), I want to click **Share with Friends**, optionally filter and bulk-select contacts using my private circles (e.g., *Family* or *Childhood Friends*), write an optional short note, and send the recommendation in one step so that I do not have to type usernames one by one.
- **US2 (Notice Unread Recommendations):** As an authenticated recipient, I want to see a discreet numeric badge on **Shared with Me** in the top navigation bar when friends have recommended new series to me so that I notice recommendations without intrusive popups or feeds.
- **US3 (Browse & Filter Received Series Recommendations):** As a recipient opening `/shared` -> **Recommended Series**, I want to see who recommended each series, their optional note, the series cover/rating/genres, and filter by `All` / `Unread`, by friend, or by series title so that I can quickly decide what to watch next.
- **US4 (Add Recommended Series to Watchlist in One Click):** As a recipient, I want to see whether a recommended series is already in my watchlist and add it to my `Want to Watch` list directly from the recommendation card (automatically marking the recommendation as seen) so that acting on a friend's tip is effortless.
- **US5 (Mark as Seen or Dismiss Recommendations):** As a recipient, I want to mark individual recommendations as seen (or mark all as seen) and dismiss recommendations I am not interested in so that my inbox stays tidy without sending awkward rejection notices to my friend.
- **US6 (Clean Up on Unfriend or Block):** As a user who unfriends or blocks someone, I want any active series recommendations between us removed immediately so that neither of us sees lingering recommendations or unread counts from the other.

## Core features

### 1. Direct Series Sharing ("Share with Friends")
Allows authenticated users to recommend any catalog series to one or more accepted friends with an optional personal note.

At a high level, the sender picks recipients (individually or via Delivery 3's Circle-Filtered Friend Picker), optionally writes a short note, and submits; the backend validates all recipients, persists cached series display metadata alongside the share, and records one recommendation per recipient.

- **FR1:** On `/series/:id` (and optionally via a subtle share action on series cards), authenticated users must see a **Share with Friends** (`Indicar para amigos`) action button; unauthenticated visitors do not see the button (or are prompted to sign in if accessing `/shared`).
- **FR2:** Creating a series recommendation must accept:
  - **Series ID (`seriesId`):** Required positive integer referencing a valid TVmaze series (with display metadata—name, localized name if available, image URL, genres, rating, TVmaze URL—captured from cached/catalog data so inbox rendering never requires live per-item TVmaze lookups).
  - **Recipient User IDs (`recipientUserIds`):** Required non-empty array of unique user IDs (1 to 50 recipients per request).
  - **Note (`note`):** Optional trimmed short message (max 280 characters; blank stored as `null`).
- **FR3:** The backend must strictly validate that:
  - Caller is authenticated (`401 Unauthorized` otherwise).
  - Every `recipientUserId` is an active, currently accepted friend of the sender (not self, not non-friend, not pending invitee, not inactive, not blocked); invalid recipient lists must fail cleanly with a localized error without partial silent leakage.
  - Selecting a circle in the UI picker uses Delivery 3's **snapshot semantics** (expanding current circle members into explicit `recipientUserIds`; never exposing circle names to recipients).
- **FR4:** If an active (non-dismissed) recommendation already exists for the same `(senderUserId, recipientUserId, seriesId)`, re-sending must update that record's `note`, `updatedAt`/`sharedAt`, and reset its status to unread instead of inserting duplicate rows; if a prior recommendation was dismissed, a fresh recommendation may be created.
- **FR5:** If the authenticated user currently has zero accepted friends, opening **Share with Friends** must show a clear localized empty state guiding them to `/friends` (**Add Friend**) rather than a broken empty modal.

### 2. "Shared with Me" (`/shared`) — Recommended Series Tab
Completes the two-tab **Shared with Me** hub introduced in Delivery 4.

- **FR6:** Add the **Recommended Series** (`Séries indicadas`) tab alongside **Lists** (`Listas`) on `/shared`, displaying an inline unread count pill on the tab when unread series recommendations exist.
- **FR7:** List all non-dismissed incoming series recommendations for the authenticated user, ordered by newest first (with unread entries visually distinguished via a subtle accent border/dot and "New" badge), showing for each item:
  - Cached series metadata (poster/fallback, title linking to `/series/:id`, genres, rating).
  - Sender summary (privacy-respecting avatar, display name if visible, `@username` linking to `/u/:username`), shared date/time, and optional note quote.
  - Viewer's live watchlist state (`viewerInWatchlist`, `viewerStatus`) so the card renders either a one-click **+ Add to Watchlist** button (adds to `Want to Watch` and marks the recommendation as seen) or an *"In your Watchlist"* status pill.
  - Row actions: **Mark as seen** (for unread items) and **Dismiss** (hides/removes the recommendation from the recipient's inbox cleanly).
- **FR8:** Provide inbox filter controls:
  - Status toggle: `All` vs `Unread`.
  - **Filter by friend** dropdown (friends who have active recommendations in the inbox).
  - Text search input by series title.
  - **Mark all as seen** button when at least one unread recommendation exists.
- **FR9:** Recipients may only read, mark as seen, or dismiss recommendations addressed to themselves; attempting to mutate another user's recommendation must return `404 Not Found`.

### 3. Discreet Header Unread Badge
Provides lightweight awareness of incoming recommendations without social-network noise.

- **FR10:** Display a discreet numeric badge on the **Shared with Me** navigation link in the top bar whenever the authenticated user has `> 0` unread incoming series recommendations (complementing Delivery 2's badge on **Friends** for pending friend requests).
- **FR11:** The unread badge count must load cleanly on authenticated app boot and refresh immediately whenever the user marks one/all recommendations as seen, dismisses an unread recommendation, or adds an unread recommended series to their watchlist.

### 4. Friendship Lifecycle Cleanup
Maintains full privacy consistency when relationships end.

- **FR12:** Extending Delivery 2's **Unfriend** and **Block** flows, unfriending or blocking a user must atomically delete all series recommendation records between the two users in both directions within the same database transaction so neither user sees recommendations or unread counts from the other.

### 5. Bilingual Localization (`en` and `pt-BR`)
- **FR13:** All share buttons, modals, note placeholders, tab labels, unread badges (including accessible `aria-label` counts), empty states, filters, toast confirmations, and backend validation/error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, FR1, FR2, FR3, FR5):** Given authenticated User A opens `/series/:id`, clicks **Share with Friends**, filters by private circle `"English Class"`, clicks **Select circle** (selecting accepted friends User B and User C), enters a valid note (`<= 280` chars), and submits, then recommendations are created for both User B and User C with cached series metadata and the note, and User A sees a localized confirmation toast; attempting to submit 0 recipients, > 50 recipients, a note > 280 chars, self, or a non-friend ID is rejected with a localized validation error; no circle name or metadata is exposed to User B or User C.
- **AC-02 (US1, FR4):** Given User A already has an active recommendation of Series X to User B, when User A recommends Series X to User B again with an updated note, then the existing recommendation is updated in place (new note, fresh timestamp, unread state) without creating a duplicate card in User B's inbox.
- **AC-03 (US2, US3, FR6, FR7, FR8, FR10, FR11):** Given User B receives 2 series recommendations (1 from User A with a note, 1 from User C without a note), when User B signs in, then the **Shared with Me** top nav link displays a discreet badge with `2`; opening `/shared` -> **Recommended Series** displays both cards newest-first with unread highlights, supports filtering by `Unread`, by friend, and by series title, and clicking **Mark all as seen** clears all unread highlights and removes the header badge immediately.
- **AC-04 (US4, US5, FR7, FR9, FR11):** Given User B views an unread recommendation for Series X (not yet in User B's watchlist), when User B clicks **+ Add to Watchlist**, then Series X is added to User B's `Want to Watch` list, the card updates to show *"In your Watchlist"*, the recommendation is marked as seen, and the unread badge decrements by 1; when User B clicks **Dismiss** on a recommendation, it disappears permanently from User B's inbox; attempting to mark/dismiss another user's recommendation via API returns `404 Not Found`.
- **AC-05 (US6, FR12):** Given User B has an unread series recommendation from User A, when User A or User B unfriends or blocks the other, then the recommendation is immediately deleted in both directions and User B's **Shared with Me** unread badge updates accordingly.
- **AC-06 (FR13):** Given the `/series/:id` Share modal and `/shared` (**Lists** + **Recommended Series** tabs and header badges) are used in `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, notes, badges, and errors render cleanly with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **Recommender (Sender):** Wants to recommend a series right while viewing `/series/:id` in just a few clicks—using optional circle filters to pick *Family* or *Coworkers* quickly and jotting a one-line note on why they recommend it.
- **Recipient:** Wants a calm, uncluttered inbox inside **Shared with Me** where friend recommendations wait quietly until they are ready to pick their next binge watch, with one-click saving to their watchlist and zero social obligation to reply.

### Main Flows and Interactions
1. **Series Profile (`/series/:id`):**
   - Add a **Share with Friends** (`Indicar para amigos`) action button in the series hero actions area (for authenticated users).
   - Clicking opens the **Share Series Modal**, displaying a compact series preview header, Delivery 3's **Circle-Filtered Friend Picker** (optional circle filter pills + one-click circle selection + friend search), an optional **Note** textarea (`0/280` character counter), and **Send Recommendation** primary CTA.
2. **Shared with Me (`/shared`) — Full Two-Tab Hub:**
   - Top navigation item **Shared with Me** (`Compartilhado comigo`) with a compact neon pill badge showing unread series recommendations count when `> 0`.
   - Tab bar with **Lists** (Delivery 4) and **Recommended Series** (with inline unread count badge).
   - **Recommended Series Tab:**
     - Filter bar: `All` / `Unread` toggle, **Friend** dropdown, series title search input, and **Mark all as seen** secondary button (when unread > 0).
     - Recommendation cards displaying poster, series title (link to `/series/:id`), genres/rating, sender avatar + name/`@username` (link to `/u/:username`) + relative/formatted timestamp, styled optional note block, subtle `New` dot/pill when unread, **+ Add to Watchlist** (or *"In your Watchlist"* status pill), **Mark as seen**, and **Dismiss**.

### UI/UX and Accessibility Requirements
- Maintain strict consistency with the **Cyber-Neon Design System**, Delivery 3's Circle-Filtered Friend Picker, and Delivery 4's `/shared` layout.
- Meet **WCAG 2.1 Level AA** contrast ratios (≥ 4.5:1 normal text, ≥ 3:1 pills, unread indicators, buttons, and focus rings).
- Ensure full keyboard operability for the Share modal, recipient picker, tab switching (`role="tablist"`), filter controls, and accessible `aria-label` descriptions for the header unread badge (e.g., *"Shared with Me, 2 unread series recommendations"*).
- Ensure zero horizontal overflow at `375px` mobile and `1280px+` desktop viewports (safely wrapping long notes and series titles).

## High-level technical constraints

- **Existing Architecture & Separation:** Must integrate into the existing independent `frontend/` and `backend/` applications without adding a root `package.json`.
- **Reversible Schema Migration:** Series recommendations must be persisted via a reversible `node-pg-migrate` migration referencing `users(id)` (`sender_user_id`, `recipient_user_id`, both `ON DELETE CASCADE`) with indexed inbox lookup (`recipient_user_id`, `dismissed_at`, `read_at`, `created_at DESC`) and cached series snapshot columns.
- **No TVmaze Fan-Out on Inbox Load:** Inbox listing must read cached series metadata from PostgreSQL (joined with the viewer's own `watchlist_items` for live `viewerInWatchlist`/`viewerStatus`) so rendering the inbox never triggers external TVmaze API calls.
- **Lightweight Unread Badge Sync:** Unread counts must be fetched through a lightweight authenticated HTTP summary/count endpoint (no WebSocket infrastructure required) and refreshed cleanly after user actions.
- **Transactional Cleanup:** Unfriend and block flows from Delivery 2 must delete series recommendations between the two users atomically in the same transaction.
- **Quality & Performance:** Must maintain ≥ 80% automated test coverage across unit/integration tests, pass lint/typecheck/build checks, and keep local request latency under 500 ms for 95% of calls.

## Out of scope

- **Replies, Reactions, or Chat Threads on Recommendations:** Recommendations are one-way tips with an optional note—no threaded messaging, likes, or comments.
- **Direct Person (Actor/Director) Recommendations:** Only lists (series and people, via Delivery 4) and individual TV series (via Delivery 5) are supported for direct sharing; standalone person recommendations are deferred.
- **Sent Recommendations History Page:** Senders receive immediate confirmation upon sharing; a dedicated "Sent recommendations" management/recall log is out of scope.
- **Email or Browser Push Notifications:** Unread recommendations are surfaced strictly through the in-app header badge and `/shared` inbox.
- **Public Unauthenticated Recommendation Links:** Sharing and receiving recommendations requires authenticated accepted friendships.
