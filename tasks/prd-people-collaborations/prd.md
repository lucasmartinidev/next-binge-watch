# Product Requirements Document (PRD)

## Overview

Viewers who enjoy the work of specific actors, directors, writers, or creators often want to discover TV series where two or more of those people collaborated—whether to revisit a favorite creative partnership or to find their next binge-worthy series. Today, **NEXT BINGE WATCH** only allows browsing one person's filmography at a time on their Person Profile page, forcing users to mentally cross-reference credits across multiple browser tabs and manually check which resulting series are already in their primary or custom watchlists.

This feature introduces **People Collaborations Explorer**, a dedicated discovery tool exclusively for authenticated users (`ADMIN` and `USER`). Users can launch it either from any Person Profile page (with that person pre-selected) or from a blank state via the main navigation bar, search and select between **2 and 5 people** using an enriched autocomplete picker (showing each person's photo, name, country of origin, and tags for the logged-in user's custom People lists), and discover TV series where at least two of the selected people worked together in **cast or crew** roles. Results are grouped or ranked by the number of matching selected people (highlighting full intersections first, followed by partial 2+ matches) and automatically cross-referenced with the user's primary Series lists (`Want to Watch`, `Watching`, `Watched`) and custom Series lists, with quick list-management actions and list-status filtering to streamline choosing new titles to binge-watch.

## Objectives

### Business and Product Goals
- Enable authenticated users to effortlessly discover shared TV series across 2 to 5 selected people (cast and crew) without manual cross-referencing.
- Leverage each user's existing personal organization—custom People lists (`custom_list_people`), primary Series lists, and custom Series lists—to personalize both person selection and title evaluation.
- Reduce friction from discovery to tracking by allowing users to filter collaboration results by watchlist status and add or manage titles in their lists directly from the results view.

### Success Criteria and Key Metrics
- **Minimum Selection Enforcement:** 100% of collaboration search requests to the backend are gated until at least 2 distinct people are selected, and 100% of sessions enforce a hard cap of 5 selected people.
- **Complete Collaboration Coverage:** 100% of TV series where 2 or more selected people share cast and/or crew credits (as reported by the catalog source) are returned, deduplicated per series, and ordered with higher match counts (full intersections) prioritized above partial matches.
- **Accurate Personal List Cross-Referencing:** 100% of person search suggestions display accurate membership tags for the logged-in user's custom People lists, and 100% of resulting series accurately reflect the logged-in user's primary and custom Series list memberships with zero cross-user leakage.
- **Access Control Integrity:** 100% of unauthenticated requests to the collaboration search route or backend endpoints are rejected or redirected to Sign In while preserving the user's intended destination.
- **Performance, Localization & Accessibility:** 95% of person-search suggestion queries respond within 600 ms and collaboration searches within 2.5 seconds under normal catalog-provider conditions; 100% of UI copy, badges, empty states, and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA accessibility violations on desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Start from Person Profile):** As an authenticated user viewing a Person Profile, I want to click an action to explore collaborations with that person so that the Collaborations Explorer opens with that person already selected and ready for me to add more people.
- **US2 (Start from Empty Screen):** As an authenticated user, I want to open the Collaborations Explorer directly from the main navigation bar in an empty state so that I can build a group of 2 to 5 people from scratch.
- **US3 (Enriched Person Search & Selection):** As an authenticated user, I want to search for people via an autocomplete input that shows each candidate's photo, name, country of origin, and tags indicating whether they belong to any of my custom People lists, so that I can quickly identify the exact person I want to add.
- **US4 (Selection Bounds Management):** As an authenticated user, I want clear visual feedback on how many people are selected (minimum 2 to search, maximum 5 allowed), the ability to remove any selected person, and prevention of duplicate selections, so that I always know when I can run a search.
- **US5 (Discover Full & Partial Collaborations across Cast and Crew):** As an authenticated user who has selected 2 to 5 people, I want to search for TV series where at least 2 of them worked together (as cast or crew), ranked or grouped by how many of my selected people participated, and see each person's role/character on each title, so that I can discover both exact full-group reunions and partial collaborations.
- **US6 (Cross-Reference with My Lists & Filter Results):** As an authenticated user viewing collaboration results, I want every resulting title to show badges for my primary lists (`Want to Watch`, `Watching`, `Watched`) and custom Series lists, and to filter results by list status (`All`, `Not in my lists`, `In my lists`), so that I can immediately spot unwatched titles to binge-watch next.
- **US7 (Quick-Add & Manage Lists from Results):** As an authenticated user, I want to add a resulting title to my primary or custom Series lists (or update its list membership) directly from the results screen, or click through to its Series Profile, so that I can organize new discoveries without losing my search context.
- **US8 (Authentication Gate for Visitors):** As an unauthenticated visitor, I want attempts to open the Collaborations Explorer URL (or trigger the collaboration flow from a Person Profile) to redirect me to Sign In and return me to my intended view after logging in, so that personal list data remains protected and my workflow is not lost.

## Core features

### 1. Access Control & Entry Points
Restricts the feature to authenticated users (`ADMIN` and `USER`) while offering two seamless entry points: pre-populated from a Person Profile or empty from top-level navigation.

At a high level, the main navigation bar displays a dedicated link to the Collaborations Explorer only when a user is signed in. Navigating directly to the feature URL while signed out redirects to the Login page and preserves the target URL (including any pre-selected person) for post-login return. On every Person Profile page, a prominent "Explore Collaborations" action lets authenticated users jump straight into the explorer with that person pre-selected (for unauthenticated visitors, triggering the action routes them to Sign In and returns them to the explorer with that person pre-selected after login).

- **FR1:** The Collaborations Explorer page and its backing API endpoints must require an authenticated, active user (`ADMIN` or `USER`).
- **FR2:** The main navigation bar must display a localized link to the Collaborations Explorer for authenticated users and hide it for unauthenticated visitors.
- **FR3:** Accessing the Collaborations Explorer URL while unauthenticated must redirect to the Login screen and preserve the intended destination (including any pre-selected person parameter) so the user lands back on the explorer after signing in.
- **FR4:** Every Person Profile page must provide an action to launch the Collaborations Explorer with that person pre-selected as the first selected person.
- **FR5:** Opening the Collaborations Explorer from the main navigation bar must initialize the selection list as empty.

### 2. Person Search Autocomplete with Custom People List Tags
Provides an interactive search-with-suggestions picker so users can find and add people to their collaboration group with full context from their personal People lists.

At a high level, as the user types a person's name into the search field, debounced suggestions appear in a dropdown list. Each suggestion item displays the person's photo (or an accessible fallback avatar), full name, country of origin (or a localized fallback when unavailable), and badges/tags for every custom People list (`custom_list_people`) owned by the logged-in user that contains that person. Selecting a suggestion adds the person to the active selection list and clears/resets the input for the next entry.

- **FR6:** The explorer must provide a person search field with live, debounced autocomplete suggestions sourced through the backend.
- **FR7:** Each suggestion item must display:
  - Person photo (with fallback placeholder when no image is available).
  - Person name.
  - Country of origin (when available from the catalog).
  - Tags/badges listing every custom People list (`custom_list_people`) owned by the logged-in user to which that person belongs.
- **FR8:** People already in the current selection must be clearly indicated as already selected (or excluded from duplicate selection) so the same person cannot be added twice.
- **FR9:** The suggestion list must support keyboard navigation (arrow keys, Enter to select, Escape to close) and clear empty/loading/error states.

### 3. Selected People Management (2 to 5 People)
Manages the active set of selected people and strictly enforces the minimum and maximum bounds before querying collaborations.

At a high level, selected people are displayed as removable chips/cards showing their photo, name, and a remove button. A counter indicates progress toward the 2-to-5 limit. The "Search Collaborations" button remains disabled until at least 2 people are selected and never sends a collaboration request to the backend with fewer than 2 or more than 5 people. Once 5 people are selected, the search input prevents adding a 6th person and displays a clear localized limit notice until a person is removed.

- **FR10:** Users must be able to select between **2 and 5** distinct people.
- **FR11:** The "Search Collaborations" trigger button must remain disabled while fewer than 2 people are selected, and must become enabled as soon as 2 or more people (up to 5) are selected.
- **FR12:** The frontend must not send a collaboration search request to the backend with fewer than 2 selected people, and the backend must independently validate and reject requests with fewer than 2, more than 5, or duplicate person identifiers.
- **FR13:** When 5 people are selected, adding additional people must be prevented with clear localized feedback indicating the 5-person maximum has been reached.
- **FR14:** Users must be able to remove any selected person at any time (and clear all selections), immediately updating the search button's enabled/disabled state.

### 4. Collaboration Discovery Engine (Cast & Crew, Full & Partial Matches)
Finds all TV series where two or more of the selected people collaborated across cast and crew credits, prioritizing stronger overlaps.

At a high level, when the user initiates a search, the backend retrieves the cast and crew credits for each selected person, deduplicates credits per person per series, and identifies every series associated with at least 2 of the selected people. Results are ranked (and/or clearly grouped) in descending order of how many selected people worked on the title—so full-group intersections (e.g., 3 of 3) appear first, followed by partial matches (e.g., 2 of 3). Each result shows the series poster, title, premiere year, rating/genres (when available), a match indicator (e.g., "3 of 3 people" / "2 of 3 people"), and which selected people participated along with their cast character(s) and/or crew role(s).

- **FR15:** The collaboration search must consider both **cast** (acting/character appearances) and **crew** (directors, writers, producers, creators, etc.) credits for all selected people.
- **FR16:** A TV series must be included in the results if and only if **at least 2** of the selected people have a cast or crew credit on that series.
- **FR17:** Results must be grouped or sorted by descending match count (full matches with all selected people first, followed by partial matches with fewer selected people), with a deterministic secondary sort (such as rating descending, then title ascending).
- **FR18:** Each series result must display:
  - Series poster (with fallback), title (linked to the Series Profile), premiere year, and rating (when available).
  - Match count indicator (e.g., `N of M selected people`).
  - The list of matching selected people on that title together with each person's credit type(s) and role(s)/character name(s) (deduplicated cleanly if a person held multiple credits on the same series).
- **FR19:** When no series has 2 or more of the selected people working together, the view must display a helpful localized empty state encouraging the user to adjust their selection.

### 5. Personal List Cross-Referencing, Filtering & Quick List Actions
Cross-references every collaboration result against the logged-in user's primary and custom Series lists so users can immediately distinguish watched/tracked shows from new discoveries and act on them in place.

At a high level, the backend enriches every returned series with its current membership in the logged-in user's primary lists (`Want to Watch`, `Watching`, `Watched`) and any custom Series lists. On the results view, each series card renders clear badges for its primary status and custom Series lists, provides a filter control (`All`, `Not in my lists`, `In my lists`) with live result counts, and exposes quick controls to add the series to a primary or custom Series list (or update its existing list membership) without leaving the page.

- **FR20:** Every collaboration result must be cross-referenced with the logged-in user's primary Series lists (`Want to Watch`, `Watching`, `Watched`) and custom Series lists, displaying clear visual badges for all matching lists.
- **FR21:** The results view must provide a filter allowing the user to view:
  - **All** matching titles
  - **Not in my lists** (titles not present in any primary or custom Series list)
  - **In my lists** (titles present in at least one primary or custom Series list)
- **FR22:** Each result card must allow the user to quickly add the series to—or update its membership in—their primary Series list and custom Series lists directly from the results screen, immediately updating the card's badges and active filter counts.
- **FR23:** Clicking a series title or poster must navigate to that series's Series Profile page.

## Acceptance criteria

- **AC-01 (US1, US8, FR1, FR3, FR4):** Given an authenticated user on a Person Profile page, when they activate the "Explore Collaborations" action, then the Collaborations Explorer opens with that person pre-selected, the selection count shows `1 / 5`, and the Search button is disabled.
- **AC-02 (US2, FR2, FR5):** Given an authenticated user on any page, when they click the Collaborations Explorer link in the main navigation bar, then the Collaborations Explorer opens with 0 people selected and the Search button disabled.
- **AC-03 (US8, FR1, FR2, FR3):** Given an unauthenticated visitor, when they view the navigation bar, then the Collaborations Explorer nav link is not shown; and when they navigate directly to the Collaborations Explorer URL (with or without a pre-selected person), then they are redirected to the Login page and returned to the Collaborations Explorer after signing in.
- **AC-04 (US3, FR6, FR7, FR8):** Given an authenticated user typing a person's name in the picker, when suggestions load, then each suggestion displays the person's photo (or fallback), name, country of origin (when available), and tags for every custom People list (`custom_list_people`) owned by that user containing that person, and already-selected people cannot be added a second time.
- **AC-05 (US4, FR10, FR11, FR12):** Given an authenticated user on the Collaborations Explorer, when fewer than 2 people are selected, then the Search button is disabled and no collaboration search request is sent to the backend; when a 2nd person is selected, then the Search button becomes enabled.
- **AC-06 (US4, FR10, FR12, FR13, FR14):** Given an authenticated user who has selected 5 people, when they attempt to add a 6th person, then the UI prevents adding more people and displays a localized 5-person limit message; when they remove one person, then adding another person is re-enabled.
- **AC-07 (US5, FR15, FR16, FR17, FR18):** Given 3 selected people where all 3 worked together on Series A (cast and/or crew) and 2 of the 3 worked together on Series B, when the user triggers the search, then both Series A and Series B are returned, Series A is ranked/grouped above Series B with a `3 of 3` match indicator vs. `2 of 3`, and each result lists the participating selected people with their respective cast/crew roles.
- **AC-08 (US5, FR19):** Given 2 to 5 selected people who share zero TV series credits, when the user triggers the search, then a clear localized empty state is displayed with no errors.
- **AC-09 (US6, FR20, FR21):** Given collaboration search results where Series A is in the user's `Watched` primary list and a custom list `"Sci-Fi Favorites"`, while Series B is in no lists, when the results render, then Series A displays both list badges, Series B displays no list membership badges, selecting the `"Not in my lists"` filter shows only Series B, and selecting `"In my lists"` shows only Series A.
- **AC-10 (US7, FR22, FR23):** Given collaboration search results, when the user adds Series B to `Want to Watch` or a custom Series list directly from the result card, then the change persists to the backend, the card's badges update immediately, and switching to the `"In my lists"` filter includes Series B.
- **AC-11 (FR1, FR12, FR20):** Given two distinct registered users (User A and User B) with different custom People lists and Series lists, when User A uses the Collaborations Explorer, then person suggestion tags and series list badges reflect exclusively User A's lists and never expose User B's lists.
- **AC-12 (Localization & Accessibility):** Given a user switching between `en` and `pt-BR` on desktop (`1280px+`) or mobile (`375px`), when they search, select people, run a collaboration search, filter results, and update list memberships, then all visible labels, tags, badges, empty states, and errors are localized accurately and all interactive controls (including autocomplete suggestions and removable chips) are fully keyboard-accessible with visible focus states.

## User experience

### User Profiles and Needs
- **Authenticated Regular Users (`USER`) and Administrators (`ADMIN`):** Want a fast, visual way to discover TV series shared by their favorite actors, directors, writers, or producers, while immediately seeing which people they already curated in custom People lists and which resulting shows they have already watched, are watching, or want to watch.
- **Unauthenticated Visitors:** Should experience clean, predictable navigation without seeing broken private controls, and be smoothly guided through Login if they follow a deep link or click the collaboration action on a Person Profile.

### Main Flows and Interactions
1. **Launch & Initial State:**
   - *From Person Profile:* User clicks "Explore Collaborations" → navigates to Collaborations Explorer with that person shown as the first selected chip (`1 / 5`) and focus ready on the person search input to add a second person.
   - *From Top Navigation:* User clicks "Collaborations" → opens Collaborations Explorer with an empty selection (`0 / 5`), brief helper copy explaining the 2–5 person rule, and the person search input ready.
2. **Search & Select People:**
   - User types a query into the person search input → dropdown displays matching people with thumbnail photo, name, country of origin, and pill tags for any of the user's custom People lists containing that person.
   - User clicks or presses Enter on a suggestion → person appears in the selected people tray; once 2 people are selected, the "Search Collaborations" button activates.
   - User may add up to 5 people or remove any selected person at any time.
3. **Run Search & Review Results:**
   - User clicks "Search Collaborations" → loading state appears → results render grouped or clearly badged by match count (e.g., `All 3 selected` first, then `2 of 3 selected`).
   - Each series card displays poster, title, year, rating, participating selected people with their cast/crew roles, and badges for the user's primary and custom Series lists.
4. **Filter & Act on Results:**
   - User toggles the list-status filter (`All` / `Not in my lists` / `In my lists`) to zero in on undiscovered shows.
   - User adds promising titles directly to `Want to Watch` or a custom Series list from the card, or clicks the title to open the full Series Profile.

### UI/UX and Accessibility Guidelines
- **Visual Consistency:** Reuse the existing **NEXT BINGE WATCH** design system (cards, badges, list-management controls, dark/light contrast tokens, and responsive grid) so the explorer feels native to Search, Person Profile, and My Lists.
- **Clarity of State:** Clearly distinguish the minimum requirement (`Select at least 2 people to search`), active count (`2 / 5 selected`), maximum reached (`Maximum of 5 people reached`), loading states, and empty/error states.
- **Responsive Layout:** Must adapt cleanly across desktop (`1280px+`) and mobile (`375px`) viewports without horizontal overflow or clipped badges/tags.
- **Accessibility (WCAG 2.1 Level AA):**
  - Person search autocomplete must follow ARIA combobox/listbox semantics (`role="combobox"`, `aria-expanded`, `aria-activedescendant`, `role="listbox"`, `role="option"`).
  - Removable person chips must have descriptive accessible labels (e.g., `Remove <Person Name>`).
  - Status updates (search completion, result counts, limit reached, list-add confirmation) must be announced via polite ARIA live regions.
  - All controls must be operable via keyboard alone with visible focus indicators and ≥ 4.5:1 text contrast.
- **Bilingual Support:** All labels, placeholders, role/credit labels, filter options, badges, tooltips, and error messages must be localized in both `en` (default) and `pt-BR`.

## High-level technical constraints

- **Catalog Integration:** All person searches and cast/crew credits must be retrieved exclusively through the backend's existing catalog integration (TVmaze API proxy/cache); the frontend must never call third-party catalog APIs directly.
- **Authentication & Multi-User Isolation:** All new backend endpoints must enforce existing session authentication and scope every database lookup (`custom_list_people`, primary Series lists, custom Series lists) strictly to the authenticated user's ID.
- **Input Validation & Abuse Prevention:** The backend must enforce the 2–5 distinct person ID bounds on collaboration queries and apply appropriate caching/throttling so querying up to 5 people's cast and crew credits stays resilient against upstream catalog rate limits.
- **Performance Targets:** Person autocomplete responses should target `< 600 ms` p95 (with input debouncing on the client), and multi-person collaboration aggregation should target `< 2.5 s` p95 locally when cached or under normal upstream latency.
- **Data Privacy:** Custom People list tags and Series list memberships are private per-user data and must never be cached globally across different users or exposed to unauthenticated callers.
- **Application Boundaries & Localization:** Maintain the strict separation between `frontend/` and `backend/`, follow existing bilingual (`en` and `pt-BR`) localization mechanisms, and maintain automated test coverage per project standards.

## Out of scope

- **Unauthenticated / Public Collaboration Search:** Anonymous visitors cannot use the Collaborations Explorer without signing in.
- **More than 5 People per Search:** Selecting 6 or more people in a single collaboration search is explicitly excluded.
- **Movies or Non-TV Catalogs:** Only TV series available in the existing catalog provider (TVmaze) are included; films, podcasts, or external providers (e.g., TMDB/IMDb) are out of scope.
- **Episode-Level Co-Appearance Verification:** Matching is performed at the TV series credit level (cast and crew credits on the same series), not whether two people appeared in the exact same episode or scene.
- **Saving or Sharing Collaboration Searches:** Persisting named collaboration queries or sharing collaboration result links publicly with other users is out of scope for this iteration.
- **Credit-Type Filtering (Cast-Only vs. Crew-Only Toggle):** Both cast and crew credits are included together; granular filtering by specific crew department (e.g., directors only) is deferred to a future iteration.
