# Product Requirements Document (PRD)

## Overview

Today, **NEXT BINGE WATCH** offers the **People Collaborations Explorer** (`prd-people-collaborations`), where authenticated users can search and pick up to 5 people one by one to discover shared TV series across cast and crew credits. However, when a user is already browsing a TV series's **Series Profile** (looking at its full Cast and Crew) or reviewing one of their curated **Custom People Lists** (`custom_list_people`), they must manually memorize names, navigate to the Collaborations screen, and re-search each person individually—and they are constrained to at most 5 people per search.

This feature introduces a unified **Multi-Person Selection for Collaborations** workflow directly on both the **Series Profile** screen and **Custom People List** detail screens, while expanding the maximum number of people in a collaboration search from **5 to 8** across the backend and frontend. Authenticated users can enter a dedicated selection mode on either screen, manually pick between **1 and 8** distinct people card by card with identical controls and visual feedback, and click **Explore Collaborations** (enabled as soon as at least 1 person is selected) to open the main Collaborations Explorer pre-populated exclusively with those selected people—where the existing Collaborations Explorer validation continues to require at least 2 people to execute **Search Collaborations**.

## Objectives

### Business and Product Goals
- Eliminate repetitive manual searching by letting authenticated users launch collaboration exploration directly from the Cast and Crew of any Series Profile or from any Custom People List (`custom_list_people`) with 1 to 8 selected people.
- Deliver an identical, predictable selection UX and control scheme across both Series Profile and Custom People List screens so users learn the interaction once and apply it everywhere.
- Expand the Collaborations Explorer capacity from 5 to 8 people across both backend and frontend so users can analyze larger ensemble casts, recurring creative teams, and bigger curated people lists in a single query.

### Success Criteria and Key Metrics
- **Selection-to-Explorer Handoff Accuracy:** 100% of handoffs from Series Profile or a Custom People List open the Collaborations Explorer displaying exclusively the exact 1 to 8 distinct people selected on the source screen, without auto-running the search until the user clicks **Search Collaborations** (which stays gated until at least 2 people are selected).
- **Cross-Screen UX Parity:** 100% of selection-mode controls (start selection button, live `X / 8` counter, manual card toggle, **Cancel**, **Explore Collaborations** enabled at `>= 1` selected, disabled start button when 0 people exist, and 8-person cap warning) behave identically on Series Profile and Custom People List screens.
- **Deduplication Integrity:** 100% of multi-role people on a Series Profile (appearing in both Cast and Crew, or in multiple Crew roles) are deduplicated to a single selection entry and counted once toward the 1-to-8 selection bounds.
- **Expanded Limit Enforcement:** 100% of backend and frontend collaboration search validation enforces the updated **2 to 8** distinct people range (`MIN_COLLABORATION_PEOPLE = 2`, `MAX_COLLABORATION_PEOPLE = 8`), rejecting fewer than 2 or more than 8 people with accurate localized messaging.
- **Access Control, Performance, Localization & Accessibility:** 100% of unauthenticated visitors on a Series Profile do not see the selection trigger; 95% of collaboration searches with up to 8 people complete within 3.5 seconds under normal catalog-provider conditions (with graceful partial-data handling if an upstream credit request fails); 100% of copy is localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA accessibility violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Select Cast & Crew on Series Profile):** As an authenticated user viewing a Series Profile, I want to start a selection mode, manually pick 1 to 8 people across the series's Cast and Crew, and click **Explore Collaborations** so that I can jump straight into the Collaborations Explorer with those people pre-selected without searching their names one by one.
- **US2 (Deduplicated Selection Across Cast & Crew):** As an authenticated user selecting people on a Series Profile where someone appears in both Cast and Crew (or in multiple Crew credits), I want selecting that person on any of their cards to select all of their appearances and count them only once toward the 8-person limit so that I never end up with duplicate selections or inflated counts.
- **US3 (Select People from a Custom People List):** As an authenticated user viewing one of my Custom People Lists (`custom_list_people`), I want the exact same selection mode and controls available on the Series Profile so that I can pick 1 to 8 people from my curated list and open Collaborations effortlessly.
- **US4 (Pre-Populated Collaborations Handoff):** As an authenticated user who clicked **Explore Collaborations** with 1 to 8 selected people, I want the main Collaborations Explorer to open showing only those selected people pre-populated in the selection tray—without auto-running the search, keeping **Search Collaborations** disabled if only 1 person was sent and enabled if 2 to 8 were sent—so that I can add more people or verify the group before running the search.
- **US5 (Expanded 8-Person Limit Across Collaborations):** As an authenticated user using the Collaborations Explorer (whether arriving from navigation, a Person Profile, a Series Profile, or a Custom People List), I want to select and search collaborations for up to **8** people instead of 5 so that I can explore larger casts and creative groups.
- **US6 (No People Available to Select):** As an authenticated user viewing a Series Profile or a Custom People List that contains 0 listed people, I want the start-selection button to be visibly disabled with clear guidance so that I immediately understand why selection mode is unavailable.
- **US7 (Cancel Selection Without Side Effects):** As an authenticated user in selection mode on a Series Profile or Custom People List, I want to cancel selection mode at any time so that my draft selection is cleared and normal card navigation (and list item actions) are immediately restored.
- **US8 (Visitor Access Boundary):** As an unauthenticated visitor viewing a Series Profile, I want the collaboration selection controls to remain hidden so that the interface stays clean and never exposes authenticated-only discovery controls.

## Core features

### 1. Collaboration Limit Expansion (2 to 8 People for Search)
Raises the upper bound for multi-person collaboration discovery from 5 to 8 people consistently across both the backend and frontend.

At a high level, every rule, counter, validation check, and localized message in the Collaborations Explorer and its backing endpoints reflects the new maximum of 8 distinct people (`MAX_COLLABORATION_PEOPLE = 8`), while keeping the minimum requirement to execute a collaboration search at 2 distinct people (`MIN_COLLABORATION_PEOPLE = 2`). Users can select up to 8 people through autocomplete search on the Collaborations screen or via the new selection flows.

- **FR1:** The maximum number of selectable people for a collaboration search (`MAX_COLLABORATION_PEOPLE`) must be updated from **5** to **8** in both the backend and frontend.
- **FR2:** The backend must accept collaboration search requests containing between **2 and 8** unique valid person identifiers and reject requests with fewer than 2, more than 8, or duplicate identifiers using localized validation messages updated to reflect the 8-person limit.
- **FR3:** All frontend counters, helper copy, placeholder states, tooltips, and limit-reached notices in the Collaborations Explorer and selection toolbars must display the **8-person** maximum (e.g., `X / 8`) in both `en` and `pt-BR`.

### 2. Unified Person Selection Mode (Series Profile & Custom People Lists)
Provides an identical, opt-in manual selection workflow on both the Series Profile screen and Custom People List detail screens (`custom_list_people`) for authenticated users.

At a high level, when an authenticated user views a Series Profile or a Custom People List, an action button lets them enter selection mode. If no people are listed on the screen (0 people), that button is rendered in a disabled state. Once selection mode is active, a consistent selection toolbar displays the live selected count (`X / 8`), a **Cancel** button to abort selection, and an **Explore Collaborations** button that remains disabled while 0 people are selected and becomes enabled as soon as **at least 1** distinct person (up to 8) is selected. Clicking any person card toggles that person's selection state instead of navigating to their Person Profile. No "Select all" bulk action is included; users pick each desired person deliberately card by card up to the 8-person cap.

- **FR4:** On both the Series Profile screen and Custom People List (`custom_list_people`) detail screens, authenticated users (`ADMIN` and `USER`) must see a consistent button to start person selection for Collaborations.
- **FR5:** On the Series Profile screen, the start-selection button and all selection-mode controls must be hidden for unauthenticated visitors. (Custom People List screens are already accessible only to their authenticated owner.)
- **FR6:** When a Series Profile has 0 people across Cast and Crew combined, or when a Custom People List contains 0 people, the start-selection button must be displayed in a disabled state with clear accessible/localized feedback explaining that at least 1 person is required to start selection.
- **FR7:** Entering selection mode must reveal a consistent selection toolbar on both screens containing:
  - A live selection counter showing selected count against the 8-person limit (e.g., `0 / 8`, `1 / 8`, `3 / 8`).
  - A **Cancel** button that exits selection mode, clears all temporary selections, and restores normal navigation and card interactions.
  - An **Explore Collaborations** button that remains disabled while 0 people are selected and becomes enabled as soon as **at least 1** distinct person (from **1 to 8**) is selected.
- **FR8:** Selection must be performed manually card by card (no "Select all" shortcut). While selection mode is active, activating a person card toggles that person's selected state instead of navigating to their Person Profile page.
- **FR9:** While selection mode is active on a Custom People List, per-card destructive actions (such as removing a person from the list) must be disabled or hidden so users cannot accidentally modify the list while picking people for collaborations.
- **FR10:** Once **8** distinct people are selected, attempting to select a 9th distinct person must be prevented with clear localized feedback indicating the 8-person limit has been reached; deselecting any currently selected person must immediately allow selecting another.
- **FR11:** Exiting selection mode via **Cancel** or navigating away must discard the draft selection without modifying any series credits or custom list data.

### 3. Unified Cast & Crew Deduplication on Series Profile
Ensures Cast and Crew sections on a Series Profile operate as a single cohesive selection pool with no duplicate entries.

At a high level, a Series Profile displays Cast and Crew in separate visual sections, and a single individual may appear in both Cast and Crew or hold multiple Crew credits (for example, Creator and Writer). In selection mode, both sections share one selection state keyed by unique person identity so that selecting any card for a person highlights all cards belonging to that person and increments the counter by exactly 1.

- **FR12:** On a Series Profile, both the **Cast** section and the **Crew** section must participate in the same unified selection mode controlled by a single start-selection trigger and a single selection toolbar.
- **FR13:** People appearing multiple times across Cast and Crew (or in multiple Crew credits) must be deduplicated by unique person identity: selecting or deselecting any card for that person must synchronize the selected visual state across all their cards on the page and count them exactly once toward the 1-to-8 selection bounds.

### 4. Pre-Populated Handoff to Collaborations Explorer
Transfers the selected group cleanly to the main Collaborations Explorer screen without automatically executing a search, delegating the 2-person search minimum to the Collaborations Explorer's existing validation.

At a high level, when the user clicks **Explore Collaborations** with 1 to 8 people selected, the application navigates to the Collaborations Explorer initialized strictly with those selected people (and no other people). The selected people appear immediately in the Collaborations Explorer's selected-people tray with the updated `N / 8` count. When 1 person was transferred, **Search Collaborations** remains disabled (per the existing 2-person minimum validation on Collaborations) so the user can add at least one more person via autocomplete; when 2 to 8 people were transferred, **Search Collaborations** is enabled immediately. In all cases, no backend collaboration search request is sent automatically upon landing.

- **FR14:** Activating **Explore Collaborations** with 1 to 8 selected people must navigate to the main Collaborations Explorer displaying **only** the exact set of people selected on the source screen (Series Profile or Custom People List).
- **FR15:** Upon arriving at the Collaborations Explorer from a selection handoff, the page must **not** automatically trigger a collaboration search; it must display the pre-populated selected people tray, keeping **Search Collaborations** disabled when 1 person is selected and enabled when 2 to 8 people are selected, waiting for the user to add people (if needed) and initiate the search.
- **FR16:** Once on the Collaborations Explorer with the pre-populated selection, all existing Collaborations capabilities must remain available (removing any person, clearing all selections, adding more people via autocomplete up to 8, running the search once at least 2 people are selected, filtering results by list status, and managing series list memberships).
- **FR17:** If the Collaborations Explorer URL carrying one or more pre-selected people is accessed while unauthenticated, the existing authentication guard must redirect to Sign In and preserve the full intended destination so the user lands back on the Collaborations Explorer with the selected people restored after signing in.
- **FR18:** If a handoff URL contains duplicate person identifiers or more than 8 person identifiers, the Collaborations Explorer must safely deduplicate and cap the pre-populated selection at 8 distinct people without crashing.

## Acceptance criteria

- **AC-01 (US5, FR1, FR2, FR3):** Given an authenticated user on the Collaborations Explorer, when they select up to 8 distinct people via autocomplete and click **Search Collaborations**, then the UI displays `8 / 8`, prevents adding a 9th person with a localized 8-person limit message, and the backend accepts 2 to 8 distinct person IDs while rejecting fewer than 2 or more than 8 with localized validation errors.
- **AC-02 (US8, FR5):** Given an unauthenticated visitor viewing any Series Profile page, when the page finishes loading, then no button or toolbar to start collaboration selection is rendered.
- **AC-03 (US6, FR4, FR6):** Given an authenticated user viewing a Series Profile with 0 people across Cast and Crew, OR viewing a Custom People List (`custom_list_people`) with 0 people, when the page renders, then the start-selection button is visible in a disabled state and cannot activate selection mode.
- **AC-04 (US1, US7, FR4, FR7, FR8, FR11):** Given an authenticated user viewing a Series Profile with 1 or more people, when they click the start-selection button, then selection mode activates with a `0 / 8` counter, **Cancel**, and a disabled **Explore Collaborations** button; clicking a person card toggles its selected visual state instead of navigating to `/people/:id`; selecting 1 person immediately enables **Explore Collaborations** (`1 / 8`); deselecting that person returns the count to `0 / 8` and disables **Explore Collaborations** again; and clicking **Cancel** clears the selection, exits selection mode, and restores normal card navigation.
- **AC-05 (US2, FR12, FR13):** Given an authenticated user in selection mode on a Series Profile where Person A appears in both Cast and Crew (or twice in Crew), when the user selects Person A's card in Cast, then all cards for Person A across Cast and Crew display as selected and the counter increments by only `1`; deselecting either card deselects all cards for Person A and decrements the counter by `1`.
- **AC-06 (US1, US3, FR10):** Given an authenticated user in selection mode on either a Series Profile or a Custom People List with more than 8 distinct people, when they select 8 distinct people, then the counter shows `8 / 8`, attempting to select a 9th distinct person does not add them and displays a localized 8-person limit notice, and deselecting one selected person immediately re-enables selecting another.
- **AC-07 (US3, US7, FR4, FR7, FR8, FR9, FR11):** Given an authenticated user viewing a Custom People List (`custom_list_people`) with 1 or more people, when they enter selection mode, then the selection toolbar, counter (`X / 8`), manual card-toggle behavior, **Cancel**, and **Explore Collaborations** (enabled at `>= 1` selected) behave identically to the Series Profile screen, and per-card list-removal buttons are disabled or hidden during selection mode so the list cannot be accidentally altered.
- **AC-08 (US1, US3, US4, FR14, FR15, FR16):** Given an authenticated user who selected 1 person on a Series Profile (or on a Custom People List) and clicked **Explore Collaborations**, when the Collaborations Explorer loads, then **only** that 1 person appears in the selected people tray (`1 / 8`), **Search Collaborations** remains disabled until a 2nd person is added, and no search request is sent automatically; and given an authenticated user who selected 3 distinct people and clicked **Explore Collaborations**, when the Collaborations Explorer loads, then **only** those exact 3 selected people appear (`3 / 8`), **Search Collaborations** is enabled, **no** collaboration search request is sent automatically on load, and clicking **Search Collaborations** runs the search for those 3 people (while also allowing the user to add up to 5 more or remove people beforehand).
- **AC-09 (FR17, FR18):** Given a Collaborations URL with multiple pre-selected person IDs (including duplicates or more than 8 IDs), when an authenticated user opens it, then the selection is deduplicated and capped at 8 distinct people; and when an unauthenticated visitor opens it, they are redirected to Sign In and returned to the Collaborations Explorer with the pre-selected people restored after logging in.
- **AC-10 (Localization & Accessibility):** Given a user switching between `en` and `pt-BR` on desktop (`1280px+`) or mobile (`375px`), when they enter selection mode on a Series Profile or Custom People List, toggle cards via keyboard, hit the 8-person limit, cancel, or launch **Explore Collaborations**, then all visible labels, counters, badges, disabled explanations, and limit messages are localized accurately, selection state changes are announced via polite ARIA live regions, and every interactive element is keyboard-operable with visible focus indicators and no horizontal overflow.

## User experience

### User Profiles and Needs
- **Authenticated Regular Users (`USER`) and Administrators (`ADMIN`):** Want a frictionless way to turn one or more people they are already looking at—on a TV series's Cast & Crew or inside a curated Custom People List—into a collaboration workspace of up to 8 people without re-typing names or dealing with inconsistent controls between screens.
- **Unauthenticated Visitors:** Continue to browse public Series Profiles cleanly without clutter from authenticated-only collaboration controls.

### Main Flows and Interactions
1. **Series Profile Selection Flow:**
   - Authenticated user opens a Series Profile that lists Cast and/or Crew.
   - User sees the **Select for Collaborations** button near the Cast & Crew area (disabled if 0 people exist across Cast and Crew combined).
   - User clicks **Select for Collaborations** → selection toolbar appears (`0 / 8 selected`, **Cancel**, **Explore Collaborations** disabled).
   - User clicks individual Cast and/or Crew cards to toggle selection. Cards show clear selected styling (e.g., neon border highlight and checked indicator) rather than navigating away. If a person appears in multiple credits, all their cards stay visually synchronized.
   - As soon as at least 1 distinct person is selected (up to 8), **Explore Collaborations** becomes enabled.
   - User clicks **Explore Collaborations** → navigates to `/collaborations` pre-populated solely with those selected people.
2. **Custom People List (`custom_list_people`) Selection Flow:**
   - Authenticated user opens any of their Custom People Lists.
   - User sees the exact same **Select for Collaborations** button in the list view (disabled if 0 people are in the list).
   - Clicking it activates the exact same selection toolbar (`X / 8 selected`, **Cancel**, **Explore Collaborations** enabled at `>= 1` selected) and manual card-by-card selection toggle while temporarily suspending per-card remove actions.
   - Clicking **Explore Collaborations** with 1 to 8 people selected navigates to `/collaborations` pre-populated solely with those selected people.
3. **Collaborations Explorer Arrival Flow:**
   - Collaborations Explorer loads showing exclusively the selected people as removable chips (`N / 8`).
   - No search is executed automatically. If 1 person was passed, **Search Collaborations** stays disabled until the user adds at least 1 more person via autocomplete; if 2 to 8 people were passed, **Search Collaborations** is enabled right away so the user can run the search immediately or adjust the group (up to 8).

### UI/UX and Accessibility Guidelines
- **Cross-Screen Consistency:** Both Series Profile and Custom People List screens must share the same control labels, button hierarchy, selection counter format (`X / 8`), card selection visual indicators (checked state, border accent), and limit-reached feedback so the experience feels identical across screens.
- **Visual Design:** Reuse existing **NEXT BINGE WATCH** Cyber-Neon Design System components, tokens, contrast levels, and responsive grids.
- **Clear Mode Affordance:** Entering selection mode must make it visually unmistakable that cards are now selectable checkboxes/toggles rather than navigation links, and provide an obvious one-click **Cancel** exit.
- **Responsive Layout:** The selection toolbar and selectable person cards must render cleanly on desktop (`1280px+`) and mobile (`375px`) viewports without horizontal overflow, clipped labels, or unreachable action buttons (e.g., keeping the selection toolbar easy to reach while scrolling long Cast/Crew lists or large Custom People Lists).
- **Accessibility (WCAG 2.1 Level AA):**
  - Selectable person cards in selection mode must expose clear toggle/checkbox semantics (`aria-pressed` or checkbox role/`aria-checked`) and descriptive accessible names (e.g., person name + role/context + selected state).
  - Entering selection mode, updating the selection count, reaching the 8-person limit, and cancelling selection must be announced via polite ARIA live regions.
  - All selection controls and selectable cards must be operable via keyboard (`Tab`, `Enter`, `Space`) with visible focus rings and ≥ 4.5:1 text contrast.
- **Bilingual Support:** All new and updated copy (button labels, counters, limit messages, disabled hints, ARIA labels, and backend validation messages reflecting 8 people) must be localized cleanly in both `en` (default) and `pt-BR`.

## High-level technical constraints

- **Backend & Frontend Limit Parity:** `MAX_COLLABORATION_PEOPLE` must be raised from `5` to `8` consistently across backend validation and frontend state/UI, preserving `MIN_COLLABORATION_PEOPLE = 2` for executing collaboration searches while allowing 1 to 8 people to be handed off from selection mode.
- **Catalog Resilience & Performance at Scale (Up to 8 People):** Expanding collaboration queries from 5 to 8 people increases the number of upstream person cast/crew credit lookups per search. The backend must continue routing all catalog lookups through its existing TVmaze proxy/cache with bounded concurrency/throttling and graceful `partialData` degradation so 8-person queries target `< 3.5 s` p95 under normal conditions without tripping upstream rate limits or failing the entire search when one credit lookup is transiently unavailable.
- **Authentication & Multi-User Isolation:** Selection entry points on Series Profile must respect authenticated user state, and all Collaborations Explorer endpoints and list cross-referencing must remain strictly authenticated and isolated per user ID.
- **Clean Handoff & URL Resilience:** Multi-person handoff to the Collaborations Explorer must survive login redirects and page reloads gracefully without leaking stale selections from prior sessions.
- **Application Boundaries & Quality Standards:** Maintain strict separation between `frontend/` and `backend/`, keep full `en` and `pt-BR` localization, and cover all new behaviors and updated limits with automated unit, integration, and E2E tests meeting project coverage thresholds.

## Out of scope

- **Auto-Running Collaboration Search on Arrival:** The Collaborations Explorer will not automatically execute the search when opened from Series Profile or a Custom People List; the user explicitly triggers **Search Collaborations**.
- **"Select All" or Batch Auto-Selection Shortcuts:** Selection is strictly manual card-by-card; bulk "Select all" or "Select first 8" buttons are excluded.
- **Selecting More Than 8 People:** Queries involving 9 or more people remain out of scope.
- **Unauthenticated Selection Mode:** Anonymous visitors on Series Profile cannot start selection mode or build a collaboration selection before signing in.
- **Selection Mode on Other Screens:** Adding multi-person selection to Search Results, Person Profiles (which already have a single-person "Explore Collaborations" action), or Series Watchlists is out of scope.
- **Persistent or Shareable Selection Drafts:** Saving draft selections across browser sessions or sharing collaboration links publicly with other users is excluded.
