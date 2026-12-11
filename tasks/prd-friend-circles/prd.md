# Product Requirements Document (PRD)

## Overview

Once users build a list of accepted friends through Delivery 2 (`prd-user-friendships`), sharing a list or recommending a TV series to a specific group of people (such as *Family*, *School*, *English Class*, *Coworkers*, or *Childhood Friends*) becomes tedious if they have to search and select contacts one by one every time. At the same time, grouping contacts must remain a lightweight personal productivity tool rather than introducing public groups, group chats, or visible social cliques.

This feature (**Delivery 3 of the User Profiles, Friendships & Sharing Roadmap**) introduces **Private Contact Circles**. Authenticated users can create, rename, recolor, and delete personal circles inside `/friends`, assign any accepted friend to one or more circles (many-to-many), and filter their friends list by circle. Circles are **100% private to their owner**—friends never see which circles they belong to or who else is in them. Delivery 3 also establishes the reusable **circle-filtered friend picker** with snapshot selection semantics so Delivery 4 (`prd-shared-lists`) and Delivery 5 (`prd-series-sharing-inbox`) can filter and bulk-select friends by circle without retroactive access surprises.

## Objectives

### Business and Product Goals
- Let users organize accepted friends into meaningful personal groups (e.g., *Family*, *Coworkers*, *English Class*) with flexible many-to-many membership.
- Guarantee complete privacy of circle organization so users can categorize contacts candidly without friends ever seeing their circle assignments.
- Eliminate repetitive username-by-username selection in downstream list and series sharing by providing a clean circle-filtered friend picker that expands circles into explicit individual selections (snapshot behavior).
- Keep circle memberships cleanly synchronized with friendship state by automatically purging memberships whenever a friendship ends or a user is blocked.

### Success Criteria and Key Metrics
- **Complete Circle Privacy:** 100% of circle endpoints enforce strict owner-only access (`userId === owner`); no circle names, IDs, colors, or memberships are ever exposed in another user's API responses or UI.
- **Friendship-Only Membership Integrity:** 100% of attempts to add a non-friend, pending invitee, blocked user, inactive user, or self to a circle are rejected; 100% of unfriend and block events atomically remove stale circle memberships in both directions.
- **Validation & Uniqueness Accuracy:** 100% of circle create/update operations enforce trimmed non-empty names (1–50 characters), per-owner case-insensitive name uniqueness, and valid palette color tokens.
- **Zero Collateral Deletion:** 100% of circle delete actions remove only the circle and its membership links without unfriending any member.
- **Responsiveness, Localization & Accessibility:** 95% of circle CRUD and membership operations complete within 500 ms locally; 100% of UI labels, filter chips, modals, and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Create & Manage Circles):** As an authenticated user, I want to create private contact circles with a name, color, and optional short description (e.g., *"Family"*, *"English Class"*, *"Coworkers"*), and edit or delete them later, so that my contacts stay organized.
- **US2 (Assign Friends to Multiple Circles):** As an authenticated user, I want to place the same friend in multiple circles (e.g., both *"College"* and *"Coworkers"*) and manage memberships either from the circle view or directly from each friend's card so that organizing contacts takes only a few clicks.
- **US3 (Filter My Friends by Circle):** As an authenticated user with many friends, I want to filter my **My Friends** list by a specific circle (or view friends not yet in any circle) so that I can quickly find contacts from a particular group.
- **US4 (Keep Circles Strictly Private):** As a circle owner, I want my circle names and memberships to remain completely invisible to my friends so that organizing contacts never creates social awkwardness.
- **US5 (Automatic Cleanup on Unfriend/Block):** As a platform user, if I unfriend or block someone (or they unfriend/block me), I want them automatically removed from my circles so that no orphaned or unauthorized contacts linger in my groups.
- **US6 (Reusable Circle-Filtered Friend Picker):** As a user about to share a list or recommend a series in upcoming deliveries, I want to optionally filter my friends by circle and select all members of a circle in one click—adding them as individual selections—so that I save time while keeping full control over who receives each share.

## Core features

### 1. Private Circle Entity & CRUD
Allows each authenticated user to create and maintain their own personal list of contact circles.

At a high level, circles are owner-scoped organizational tags with a unique name per user, a visual color token, an optional short description, and a live count of assigned friends.

- **FR1:** Each contact circle must store:
  - **ID:** Auto-generated unique UUID identifier.
  - **Owner (`userId`):** Authenticated owner's user ID.
  - **Name:** Required, trimmed, 1–50 characters, unique case-insensitively per owner (e.g., `"Family"` and `"family"` conflict for the same owner, but different owners may each have `"Family"`).
  - **Color:** Required color token from the platform's curated palette (`cyan`, `violet`, `pink`, `amber`, `emerald`, `orange`, `sky`, `yellow`), defaulting to `cyan`.
  - **Description:** Optional trimmed string (max 140 characters; blank clears to `null`).
  - **Timestamps:** Creation and last-updated timestamps.
- **FR2:** Owners must be able to list their circles (ordered consistently, e.g., alphabetically by name, including `memberCount` and member IDs/summaries), create a circle, update a circle's `name`, `color`, and `description`, and delete a circle after explicit confirmation.
- **FR3:** Deleting a circle must remove only the circle and its membership links; it must never remove or alter any underlying friendship.
- **FR4:** All circle create/update operations must reject blank or >50-char names, duplicate names for the same owner (case-insensitively), >140-char descriptions, and invalid color tokens with clear localized validation errors.

### 2. Many-to-Many Friend Membership & Privacy Enforcement
Links accepted friends to one or more of the owner's circles while guaranteeing strict owner-only visibility.

- **FR5:** A single accepted friend may belong to zero, one, or multiple circles belonging to the same owner; duplicate `(circleId, friendUserId)` entries must be prevented idempotently/cleanly.
- **FR6:** Only currently **accepted friends** of the owner may be added to a circle; attempting to add oneself, a nonexistent user, an inactive user, a user with only a pending invite, a non-friend, or a blocked user must be rejected with a localized error.
- **FR7:** Owners must be able to update circle memberships both from:
  - **Circle management (bulk member editor):** Selecting/deselecting accepted friends to include in a given circle.
  - **Friend card quick editor:** Assigning/unassigning one friend across all of the owner's circles from the **My Friends** list.
- **FR8:** Every circle API endpoint must strictly require authentication (`401`) and enforce owner scoping (`userId === auth.user.id`); requesting, editing, or deleting another user's circle ID must fail with `404 Not Found` (never leaking whether the circle exists).
- **FR9:** Friends must never receive another user's circle metadata in any API response (profile, friendship list, or future sharing payloads).

### 3. Friendship Lifecycle Synchronization
Keeps circle memberships clean and consistent when relationships end.

- **FR10:** Extending Delivery 2's **Unfriend** and **Block** operations, whenever a friendship between User A and User B ends (via unfriending or blocking by either party), all circle memberships referencing User B in User A's circles and User A in User B's circles must be removed atomically within the same transaction.

### 4. Friends Hub Integration & Reusable Circle-Filtered Friend Picker
Surfaces circle management naturally inside `/friends` and provides the shared recipient-selection UX for Deliveries 4 and 5.

- **FR11:** In `/friends`, add a dedicated **Circles** (`Círculos`) tab alongside *My Friends*, *Requests*, *Add Friend*, and *Blocked* where owners can create, edit, delete, and manage members of their circles, with helpful empty-state examples (e.g., *Family*, *School*, *English Class*, *Coworkers*, *Childhood Friends*).
- **FR12:** In the **My Friends** tab of `/friends`:
  - Display each friend's assigned circle chips (visible only to the owner) and a quick **Circles** action to edit that friend's circle assignments.
  - Add an optional circle filter bar (`All`, each user circle with count, and `Uncategorized`) that works together with the text filter.
- **FR13:** Provide a reusable **Circle-Filtered Friend Picker** UI component (for consumption by Delivery 4 list sharing and Delivery 5 series sharing) supporting:
  - Optional circle filter pills (narrowing the visible friend list to a circle or showing all friends).
  - One-click **"Select circle"** / **"Deselect circle"** action that checks or unchecks all current members of the selected circle as individual friend selections.
  - Live search by friend `@username` / `displayName`, selected-recipient chips with individual remove (`×`) buttons, and explicit snapshot semantics (selecting a circle adds its current members individually; subsequent changes to the circle do not alter saved shares).

### 5. Bilingual Localization (`en` and `pt-BR`)
- **FR14:** All circle UI headings, tabs, filter pills, example placeholders, member-assignment modals, confirmation dialogs, empty states, and backend validation/error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, FR1, FR2, FR4):** Given an authenticated user opens `/friends` -> **Circles**, when they create a circle (e.g., `"Family"`, color `violet`, optional description), then it is persisted with a UUID and `memberCount = 0` and appears immediately; creating another circle named `"family"` (same owner, different case), a blank name, a name > 50 chars, or an invalid color is rejected with a localized validation error; another user may still create their own `"Family"` circle without conflict.
- **AC-02 (US2, FR5, FR6, FR7):** Given User A is accepted friends with User B and User C (and has only a pending request with User D), when User A assigns User B to both `"College"` and `"Coworkers"` and assigns User C to `"Coworkers"`, then both circles reflect accurate member counts and memberships from both the **Circles** tab and User B/C's friend cards; attempting to add User D (not yet accepted) or User A (self) to a circle is rejected by the backend.
- **AC-03 (US1, FR3):** Given User A deletes the `"Coworkers"` circle containing User B and User C after confirmation, then the circle and its membership links are deleted while User B and User C remain accepted friends in **My Friends** and User B remains in `"College"`.
- **AC-04 (US3, FR12):** Given User A has friends across multiple circles plus an uncategorized friend, when User A selects a circle filter chip (or `Uncategorized`) in **My Friends**, then only matching friends are displayed, combining cleanly with text search.
- **AC-05 (US4, FR8, FR9):** Given User A creates a circle `"Close Friends"` containing User B, when User B queries any profile, friends, or circle endpoint (including directly requesting User A's circle UUID), then User B receives zero information about User A's circles and direct circle requests return `404 Not Found`.
- **AC-06 (US5, FR10):** Given User B belongs to User A's `"Family"` and `"College"` circles, when User A (or User B) unfriends or blocks the other, then User B is immediately and atomically removed from all of User A's circles (and vice versa if User A was in any of User B's circles).
- **AC-07 (US6, FR13):** Given the reusable Circle-Filtered Friend Picker is rendered with User A's friends and circles, when User A filters by `"Coworkers"` and clicks **Select circle**, then all current members of `"Coworkers"` are added to the individual selected-user list, can be individually deselected, and can be combined with members from other circles or uncategorized friends without duplicates.
- **AC-08 (FR14):** Given `/friends` (**Circles** tab, **My Friends** circle filters, create/edit/member modals, and delete dialog) is used in `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, badges, and errors are localized with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **Organizer / Frequent Sharer:** Wants effortless grouping of friends into familiar life contexts (*Family*, *School*, *English Class*, *Coworkers*, *Childhood Friends*) without creating noisy group chats or worrying that friends might feel excluded from a group.
- **Casual User:** May never create circles at all—circle filtering must remain strictly optional everywhere so users with a small friends list experience zero extra friction.

### Main Flows and Interactions
1. **Circles Tab in `/friends`:**
   - Header bar with **Create Circle** primary button and a brief privacy reassurance note (*"Circles are private — only you can see them"*).
   - Empty state suggesting common circle ideas (*Family*, *School*, *English Class*, *Coworkers*, *Childhood Friends*) with a quick **Create Circle** CTA.
   - Grid/list of circle cards showing color dot/pill, name, optional description, member count, avatar stack preview of up to 4 members, and actions (**Manage Members**, **Edit**, **Delete**).
2. **Create / Edit Circle Modal:**
   - Inputs: **Name** (required, max 50 chars), **Color** swatch selector (consistent with existing list color tokens), **Description** (optional, max 140 chars).
3. **Manage Circle Members Modal:**
   - Searchable checkbox list of all accepted friends with quick "Select all" / "Clear" options and live member count.
4. **My Friends Tab Enhancements:**
   - Horizontal scrollable filter chips (`All`, circle chips with color dots and counts, `Uncategorized`).
   - Each friend row displays private circle badges and a compact **Circles** button opening a multi-select modal/popover to toggle circles for that friend.

### UI/UX and Accessibility Requirements
- Reuse the **Cyber-Neon Design System** color tokens and chip/modal conventions already used by custom lists (`ListColorId` palette) so circles feel native to the app.
- Meet **WCAG 2.1 Level AA** contrast ratios (≥ 4.5:1 normal text, ≥ 3:1 pills, checkboxes, borders, and focus rings).
- Ensure full keyboard operability for color swatch pickers, filter chip groups, checkbox lists, and modals (proper `<label>`/`<fieldset>`, `aria-pressed` on filter chips, focus trapping and restoration).
- Ensure zero horizontal overflow at `375px` mobile and `1280px+` desktop viewports (gracefully wrapping or scrolling circle chips).

## High-level technical constraints

- **Existing Architecture & Separation:** Must integrate into the existing independent `frontend/` and `backend/` applications without adding a root `package.json`.
- **Reversible Schema Migration:** Circle and circle-membership tables must be created via a reversible `node-pg-migrate` migration with composite primary keys, per-owner case-insensitive unique index on circle name, and `ON DELETE CASCADE` on user and circle deletion.
- **Transactional Friendship Synchronization:** Unfriend and block handlers from Delivery 2 must delete mutual circle memberships atomically in the same database transaction as friendship termination.
- **Strict Tenant/Owner Isolation:** Every circle query and mutation must filter by authenticated `user_id` on the server; no circle data may leak across users.
- **Snapshot-Ready Component Contract:** The reusable Circle-Filtered Friend Picker must output an explicit deduplicated array of individual `friendUserId`s so Delivery 4 and Delivery 5 persist explicit recipient records without coupling share authorization to live circle state.
- **Quality & Performance:** Must maintain ≥ 80% automated test coverage across unit/integration tests, pass lint/typecheck/build checks, and keep local request latency under 500 ms for 95% of calls.

## Out of scope

- **Sharing Lists Using Circles:** Handled in Delivery 4 (`tasks/prd-shared-lists/prd.md`).
- **Sharing/Recommending Series Using Circles:** Handled in Delivery 5 (`tasks/prd-series-sharing-inbox/prd.md`).
- **Dynamic Circle-Linked Access Control:** Circles do not dynamically grant or revoke access to previously shared lists when edited later; they operate strictly as a snapshot filter/selection shortcut at sharing time.
- **Shared/Visible Groups or Group Messaging:** Friends cannot see, join, leave, or message inside another user's circles.
- **Nested Sub-Circles:** Circles are a flat, many-to-many grouping model.
