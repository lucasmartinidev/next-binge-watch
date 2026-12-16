# Product Requirements Document (PRD)

## Overview

With personal profiles and granular privacy controls established in Delivery 1 (`prd-user-profile-privacy`), users now need a controlled way to connect with people they already know before organizing contact circles and sharing lists or series recommendations. Because **NEXT BINGE WATCH** must remain a focused TV tracking platform rather than a social network, connecting with others must rely exclusively on knowing their exact `@username`—with zero public user directories, feeds, or algorithmic friend suggestions.

This feature (**Delivery 2 of the User Profiles, Friendships & Sharing Roadmap**) introduces **User Friendships, Exact-Username Invites, and User Blocking**. Authenticated users gain a dedicated **Friends** area (`/friends`) and contextual actions on `/u/:username` to look up another user by exact username, preview their profile according to their privacy settings, send a friend request with an optional short message, cancel sent invites, accept or decline incoming invites, remove existing friends, and block/unblock users. Accepting a friendship activates live `friends`-only profile visibility from Delivery 1, while a discreet header badge notifies users of pending incoming requests.

## Objectives

### Business and Product Goals
- Enable mutual, consent-based friendships strictly through exact `@username` lookup so the platform never drifts into a social network.
- Give users full lifecycle control over relationships (send, cancel, accept, decline, unfriend, block/unblock) with predictable privacy and safety guarantees.
- Activate the `friends` visibility level on `/u/:username` profiles so friends can share deeper profile details (`bio`, `country`, `stats`, `subscriptions`) while keeping them hidden from other authenticated users.
- Provide a clean relationship foundation (and cleanup boundary on unfriend/block) for Delivery 3 (`prd-friend-circles`), Delivery 4 (`prd-shared-lists`), and Delivery 5 (`prd-series-sharing-inbox`).

### Success Criteria and Key Metrics
- **Zero Non-Exact User Discovery:** 100% of user lookup queries require an exact case-insensitive `@username` match; partial queries, wildcards, and directory listings are never supported.
- **Relationship State Consistency:** 100% of invite, accept, decline, cancel, unfriend, and block transitions enforce valid state rules (no self-invites, no duplicate friendships, atomic cleanup of pending invites/friendships upon blocking).
- **Block Isolation Integrity:** 100% of blocked users receive `404 Not Found` (indistinguishable from nonexistent users) when looking up the blocker's username, opening `/u/:username`, or attempting to send a friend request.
- **Live Profile Privacy Activation:** 100% of `friends`-visibility profile fields/sections become visible immediately upon accepting a friend request and revert to hidden immediately upon unfriending or blocking.
- **Responsiveness, Localization & Accessibility:** 95% of friendship and lookup operations complete within 500 ms locally; 100% of UI text, statuses, and API errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Exact Username Lookup):** As an authenticated user, I want to search for someone I know by typing their exact `@username` so that I can inspect their profile (within their privacy rules) and confirm it is the right person before sending a friend request.
- **US2 (Send Friend Request with Optional Message):** As an authenticated user, I want to send a friend invite—optionally including a short note (e.g., *"Hey, it's Lucas from English class!"*)—from the lookup result or their `/u/:username` page so that they recognize who is inviting them.
- **US3 (Manage Sent Requests):** As a sender, I want to view my pending outgoing friend requests and cancel any request before it is accepted so that I can undo mistaken invites.
- **US4 (Respond to Incoming Requests):** As a recipient, I want to see a discreet badge in the navigation bar when I have pending friend requests and be able to accept or decline each request (reading any attached message) so that I only connect with people I approve.
- **US5 (View Friends & Unfriend):** As an authenticated user, I want to see my list of current friends with links to their profiles and be able to unfriend someone after confirmation so that I can revoke friend-level access at any time.
- **US6 (Block & Unblock Users):** As an authenticated user, I want to block a user so that they can no longer view my profile, find my username, or send me friend requests (and any existing friendship or pending invite is immediately removed), with the option to unblock them later from my blocked users list.
- **US7 (See Friends-Only Profile Info):** As an accepted friend visiting `/u/:username`, I want to see the profile fields and sections my friend marked as `Friends only` (in addition to `Public`) while still respecting fields they kept `Private`.

## Core features

### 1. Exact Username Lookup
Allows authenticated users to locate another active account only when they already know the exact username.

At a high level, the user enters a username (with or without a leading `@`), and the backend checks for an exact case-insensitive match against active, non-blocked users.

- **FR1:** Exact username lookup must require authentication (`401 Unauthorized` for anonymous requests), trim whitespace, strip an optional single leading `@`, and match `LOWER(username)` strictly (no prefix, substring, or fuzzy search).
- **FR2:** If the lookup matches an active user who has neither blocked nor been blocked by the requester (and is not the requester themselves), the lookup returns a minimal privacy-filtered preview (`username`, `displayName` if visible, `avatarColor` if visible, current relationship status with the requester, and link to `/u/:username`).
- **FR3:** If the username does not exist, belongs to an inactive user (`isActive = false`), or belongs to a user who blocked the requester, the lookup returns `404 Not Found` with the same generic localized "User not found" message so neither account inactivity nor blocks can be probed.
- **FR4:** If the requester looks up their own username, the UI clearly indicates it is their own account (offering a direct link to their profile) rather than allowing a self-invite.

### 2. Friend Invites & Mutual Friendship Lifecycle
Manages invitations and active friendships with strict state validation.

At a high level, invitations are directional (`sender` -> `recipient`) with an optional short note, and accepting an invitation establishes a symmetric mutual friendship between the two users.

- **FR5:** An authenticated user may send a friend request to another active, non-blocked user when no active friendship or pending request exists between them, optionally including a trimmed message of up to 200 characters.
- **FR6:** The backend must reject invalid invite attempts with clear localized errors: inviting oneself, inviting an inactive or nonexistent/blocked user, inviting an existing friend, sending a duplicate outgoing invite, or sending a new invite when an incoming pending invite from that user already exists (guiding the user to accept the incoming invite instead).
- **FR7:** The sender may cancel a pending outgoing request; the recipient may accept or decline a pending incoming request.
- **FR8:** Accepting an incoming request atomically establishes a mutual friendship visible to both users.
- **FR9:** Declining or cancelling a request removes/closes the pending request without blocking future invites unless the user explicitly blocks the sender.
- **FR10:** Either friend may remove (unfriend) the other after explicit UI confirmation, immediately ending the mutual friendship for both users and revoking all `friends`-level access.

### 3. User Blocking & Unblocking
Provides personal safety and hard visibility isolation without social drama.

- **FR11:** Any authenticated user may block another active user (excluding themselves) after an explicit confirmation prompt.
- **FR12:** Blocking a user must atomically:
  - Create an active block record (`blocker` -> `blocked`).
  - Terminate any existing mutual friendship between the two users.
  - Cancel/delete any pending friend requests between the two users in either direction.
- **FR13:** While a block is active in either direction:
  - Neither user may send a friend request to the other.
  - A blocked user attempting to look up the blocker's username or open `/u/:blockerUsername` receives `404 Not Found` (indistinguishable from a nonexistent user).
  - The blocker sees blocked users exclusively in their private **Blocked** management list (never in their friends list) and sees an explicit "You blocked this user" notice with an **Unblock** action if they navigate directly to `/u/:blockedUsername`.
- **FR14:** The blocker may unblock a previously blocked user at any time; unblocking restores the relationship to `none` and does **not** automatically recreate any former friendship.

### 4. Profile Integration, Friends Hub (`/friends`) & Header Badge
Connects friendship state seamlessly with `/u/:username` and the main navigation bar.

- **FR15:** Delivery 1's `/u/:username` profile resolution must be updated to evaluate live friendship and block status:
  - Accepted friends see both `public` and `friends` fields/sections.
  - Non-friends see only `public` fields/sections.
  - Blocked users (where target blocked viewer) receive `404 Not Found`.
- **FR16:** `/u/:username` (when viewing another user) must render contextual relationship controls matching the current state:
  - `none`: **Add Friend** button (opens compact invite form with optional message) + secondary **Block** action.
  - `pending_outgoing`: **Request Sent** pill + **Cancel Request** button + **Block** action.
  - `pending_incoming`: incoming invite banner (showing optional message if present) + **Accept** and **Decline** buttons + **Block** action.
  - `friends`: **Friends** badge + **Unfriend** (with confirmation) + **Block** action.
  - `blocked_by_me`: blocked notice + **Unblock** button.
- **FR17:** Provide a dedicated protected route `/friends` accessible from the top navigation bar with clear sections/tabs:
  - **My Friends:** Alphabetical/recent list of accepted friends showing privacy-respecting avatar, display name, `@username`, link to `/u/:username`, and Unfriend/Block actions (with local client-side name/username filter for large friend lists).
  - **Requests:** Separate **Incoming** (with optional note, Accept, Decline, Block) and **Sent** (with optional note and Cancel) sub-lists.
  - **Add Friend:** Exact `@username` search input returning the privacy-filtered result card with View Profile and Add Friend actions.
  - **Blocked:** List of users blocked by the current user with **Unblock** actions.
- **FR18:** Display a discreet numeric badge on the **Friends** navigation item whenever the authenticated user has one or more pending incoming friend requests, updating promptly after accepting, declining, or blocking requesters.

### 5. Bilingual Localization (`en` and `pt-BR`)
- **FR19:** All UI labels, tabs, relationship pills, confirmation dialogs, empty states, badge accessible labels, and backend error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, FR1, FR2, FR3, FR4):** Given User A searches in **Add Friend** with User B's exact username in any casing (with or without leading `@`), when User B is active and neither has blocked the other, then User B's privacy-filtered preview card is returned; when User A enters a partial username (e.g., `"use"`), a nonexistent username, or an inactive user's username, then no user is returned and a generic localized "User not found" message is shown.
- **AC-02 (US2, US3, FR5, FR6, FR7, FR9):** Given User A sends a friend request to User B with an optional message (`<= 200` chars), when submitted, then the request appears in User A's **Sent** requests and User B's **Incoming** requests (and User B's header badge increments by 1); duplicate invites, self-invites, and messages exceeding 200 characters are rejected with localized validation errors; cancelling by User A or declining by User B removes the pending request and decrements User B's badge.
- **AC-03 (US4, US7, FR8, FR15, FR16):** Given User B has `bio`, `stats`, and `subscriptions` set to `friends` visibility on their profile, when User A views `/u/userB` before acceptance, those sections are omitted from the API and UI; when User B accepts User A's friend request, both users immediately appear in each other's **My Friends** list and User A immediately sees User B's `friends`-only profile sections (while User B's `private` fields and `email` remain hidden).
- **AC-04 (US5, FR10, FR15, FR16):** Given User A and User B are friends, when User A confirms **Unfriend**, then both users are removed from each other's **My Friends** list and User B's `friends`-only profile sections are immediately hidden from User A again.
- **AC-05 (US6, FR3, FR11, FR12, FR13, FR14, FR15):** Given User A and User B are friends (or have a pending request), when User A confirms **Block** on User B, then the friendship/pending request is immediately removed, User B appears in User A's **Blocked** list, and any attempt by User B to look up User A's username, visit `/u/userA`, or send a friend invite to User A fails with `404 Not Found` (identical to an unknown username); when User A later clicks **Unblock**, User B can find User A's profile again with relationship status `none` (not restored as friends).
- **AC-06 (US4, FR17, FR18):** Given User B has 2 pending incoming friend requests, when User B signs in and navigates across pages, then the **Friends** navigation link displays a discreet badge with `2` and an accessible label; accepting one and declining the other removes the badge cleanly without requiring a full page reload.
- **AC-07 (FR19):** Given `/friends` (all tabs/modals) and `/u/:username` relationship actions are used in both `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, badges, dialogs, and errors render cleanly with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **Everyday User Connecting with Known Contacts:** Wants a quick, frictionless way to type a friend's `@username`, recognize them via their display name/avatar, optionally add a short note so they know who it is, and manage requests without noisy social-network feeds.
- **Privacy-Conscious User:** Wants clear control over who enters their friend list, unambiguous confirmation before unfriending or blocking, and silent isolation when blocking someone.

### Main Flows and Interactions
1. **Top Navigation:** Add a **Friends** (`Amigos`) navigation item (for authenticated users only) with a compact neon pill badge showing pending incoming request count when `> 0`.
2. **Friends Hub (`/friends`):**
   - Clean tabbed layout: **My Friends** (with count), **Requests** (with incoming count badge; split into *Incoming* and *Sent* subsections), **Add Friend**, and **Blocked**.
   - **Add Friend Tab:** Single exact-username search form (`@username`) with helper text explicitly clarifying that users are found only by exact username. Result card shows avatar, display name (if visible), `@username`, **View Profile** link, and contextual action button.
   - **My Friends Tab:** Responsive card/row list with local filter box (when friends exist), profile link, and secondary action menu/buttons (**Unfriend**, **Block**).
   - **Requests Tab:** Incoming cards display sender preview, optional message quote, timestamp, **Accept** (primary), **Decline** (secondary), and **Block**; Sent cards display recipient preview, optional message, timestamp, and **Cancel Request**.
3. **Profile Page (`/u/:username`) Integration:**
   - Displays the relationship action bar directly in the profile header slot reserved in Delivery 1, including a compact modal/inline form for the optional invite message and confirmation dialogs for **Unfriend** and **Block**.

### UI/UX and Accessibility Requirements
- Maintain strict visual consistency with the **Cyber-Neon Design System** and Delivery 1's profile layout.
- Meet **WCAG 2.1 Level AA** contrast ratios (≥ 4.5:1 normal text, ≥ 3:1 controls/badges/focus rings).
- Ensure full keyboard navigation across tabs (`role="tablist"`, `role="tab"`, `role="tabpanel"`), confirmation dialogs (focus trap + Escape to close + focus restoration), and descriptive `aria-label` text for the header badge (e.g., *"Friends, 2 pending requests"*).
- Ensure zero horizontal overflow at `375px` mobile and `1280px+` desktop viewports.

## High-level technical constraints

- **Existing Architecture & Separation:** Must integrate into the existing independent `frontend/` and `backend/` applications without adding a root `package.json`.
- **Reversible Schema Migration:** Friendships, friend requests, and user blocks must be modeled via reversible `node-pg-migrate` migrations with strict uniqueness constraints preventing duplicate requests, inverted duplicate friendships, or self-referential rows, plus `ON DELETE CASCADE` on user deletion.
- **Atomicity & Concurrency Safety:** Accepting a friend request and blocking a user must execute transactionally so concurrent requests or dual invites cannot create duplicate friendships or stale pending requests.
- **Anti-Enumeration Security:** Error codes and response shapes for nonexistent, inactive, and blocker-hidden accounts must remain identical on non-owner lookup and profile routes.
- **Downstream Cleanup Hooks:** Unfriend and block service flows must be structured cleanly so Delivery 3 (`prd-friend-circles`) and Delivery 4 (`prd-shared-lists`) can revoke circle memberships and direct list shares atomically in the same transaction.
- **Quality & Performance:** Must maintain ≥ 80% automated test coverage across unit/integration tests, pass lint/typecheck/build checks, and keep local request latency under 500 ms for 95% of calls; header badge counts must use lightweight HTTP polling/refresh (no WebSocket server required).

## Out of scope

- **Private Contact Circles:** Handled in Delivery 3 (`tasks/prd-friend-circles/prd.md`).
- **List Visibility & List Sharing:** Handled in Delivery 4 (`tasks/prd-shared-lists/prd.md`).
- **Direct Series Sharing & "Shared with Me" Inbox:** Handled in Delivery 5 (`tasks/prd-series-sharing-inbox/prd.md`).
- **Social Network Features:** No public user directory, partial/autocomplete username search, follower/following counts, mutual-friend counts, friend suggestions, activity feeds, or real-time chat/messaging.
- **Email or Push Notifications:** Pending request notifications are surfaced solely via the in-app header badge and `/friends` Requests tab.
