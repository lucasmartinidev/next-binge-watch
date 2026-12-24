# Product Requirements Document (PRD)

## Overview

**NEXT BINGE WATCH** allows authenticated users to organize favorite actors, actresses, and crew members into custom people lists (for example, *Comedians*, *Favorite Directors*, or *Korean Drama Leads*). However, when a user opens a series profile and browses its **Cast** and **Crew** sections, there is currently no visual indication of which people already belong to the user's custom people lists. Users must click into each person's individual profile just to remember whether—and how—they have already categorized that person.

This feature (**Delivery 1 of the Series Profile Context & Smart Recommendations Roadmap**) adds a compact, color-coded **person list badge pill** to every **Cast** and **Crew** credit card on the Series Profile page for authenticated users. Each pill surfaces the shortest list name for that person (up to 16 characters, truncated cleanly with an ellipsis when needed) alongside a `+N` remainder counter when the person belongs to more than one custom list, plus an accessible tooltip listing all full list names. Changes to the user's people lists stay synchronized with cached series profiles so the displayed badges never go stale.

## Objectives

### Business and Product Goals
- Give authenticated users instant personal context while browsing a series's **Cast** and **Crew**, helping them immediately spot actors and crew members they already track in their custom people lists.
- Keep credit cards compact, readable, and visually scannable on desktop and mobile viewports by displaying at most one summarized pill per card while preserving full discovery via accessible tooltips.
- Ensure the new personal context respects existing per-user response caching guarantees by keeping person-list badges fresh whenever the user modifies people list memberships or people list metadata.

### Success Criteria and Key Metrics
- **Deterministic Badge Selection:** 100% of cast and crew cards for people belonging to 1 or more of the signed-in user's custom people lists select the list with the fewest characters in its name, breaking ties deterministically by the first matching list in alphabetical order.
- **Formatting & Truncation Accuracy:** 100% of rendered pills display `[ListName]` for 1 list, `[ListName +N]` (where `N = totalLists - 1`) for multiple lists, and truncate list names exceeding 16 characters to the first 13 characters plus `...` (total 16 characters for the name segment, e.g., `[Favoritos Ame... +1]`).
- **Authentication Isolation & Zero Leakage:** 100% of unauthenticated requests to a series profile return no personal list badges; authenticated users see strictly their own custom people lists and never another user's lists.
- **Cache Consistency:** 100% of mutations to a user's people list memberships (add/remove person) or custom people list metadata (rename, recolor, delete) are reflected immediately on the next series profile load for that user without serving stale badges.
- **Performance, Localization & Accessibility:** Adding person list badges adds less than 30 ms p95 overhead on cold series profile assembly (single batched lookup for all distinct cast/crew people); 100% of user-facing labels and accessible descriptions are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Recognize Tracked Cast & Crew Instantly):** As an authenticated user viewing a series profile, I want to see a compact badge on each cast and crew card indicating a custom people list that person belongs to so that I immediately recognize familiar actors and crew without leaving the series page.
- **US2 (Understand Multiple List Memberships at a Glance):** As an authenticated user who organizes a person into multiple lists (e.g., 4 lists), I want the badge to display the shortest list name together with `+3` so that the card stays uncluttered while still communicating how many lists include that person.
- **US3 (Avoid Unnecessary Truncation):** As an authenticated user with both short and long list names for the same person, I want the card to prioritize the shortest list name (and use the first matching list in case of a tie) so that the displayed name is readable without ellipsis whenever possible.
- **US4 (Inspect Full List Names):** As an authenticated user (including keyboard and screen-reader users), I want to inspect all full list names for a badged cast or crew member via a tooltip / accessible description so that I can see truncated names and the remaining `+N` lists without navigating away.
- **US5 (Keep Badges Fresh After List Changes):** As an authenticated user, when I add or remove a person from a custom list, rename or recolor a people list, or delete a people list, I want the badges on the series profile to reflect my changes immediately on my next visit.
- **US6 (Clean Unauthenticated Experience):** As an unauthenticated visitor viewing a series profile, I want the cast and crew grids to render cleanly without personal badges or authentication errors.

## Core features

### 1. Personal People-List Context on Series Cast & Crew
Enriches every cast member and crew member returned on a series profile with the signed-in user's custom people lists for that person.

At a high level, when assembling a series profile for an authenticated viewer, the backend gathers all distinct person identifiers across the series's cast and crew and resolves their custom people list memberships in a single batched query, returning each person's list metadata (identifier, name, color, and icon) alongside the existing credit details.

- **FR1:** For authenticated viewers, every entry in the series profile's **Cast** and **Crew** collections must include the viewer's custom people lists containing that person (empty list when the person belongs to none).
- **FR2:** For unauthenticated viewers, cast and crew entries must contain no personal people list badges (empty list), and no error or degraded experience may occur.
- **FR3:** If the same person appears in multiple roles (for example, as both a cast member and a crew member, or multiple crew roles), each card for that person must consistently reflect their current people list memberships.
- **FR4:** List memberships returned for each person must be ordered deterministically (case-insensitive / alphabetical order matching existing people-list queries) so tie-breaking is reproducible across requests.

### 2. Shortest-Name Selection, `+N` Counter & 16-Character Truncation
Defines the exact presentation rule for the single summary pill displayed on each badged cast or crew card.

At a high level, when a cast or crew member belongs to one or more custom lists, the UI picks the single list with the shortest name, truncates that name only if it exceeds 16 characters, and appends `+{total - 1}` when there are additional lists.

- **FR5 (Selection & Tie-Breaking):** Given a person's non-empty list of custom people lists, the displayed primary list must be the one with the fewest characters in its name (`length`). When two or more lists tie for the minimum length, the first list encountered in the deterministic list order must be selected.
- **FR6 (Truncation Rule):** The displayed list name has a maximum length of **16 characters**.
  - If `name.length <= 16`, display the full name without ellipsis.
  - If `name.length > 16`, display the first **13 characters** (trimmed of trailing whitespace immediately before the ellipsis if applicable, or exact 13-character slice) followed by `...`, producing a maximum of 16 characters for the name portion (e.g., `Favoritos Americanos` -> `Favoritos Ame...`).
- **FR7 (Remainder Counter):**
  - If the person belongs to exactly **1** list, render only the formatted list name (e.g., `[Comediantes]`).
  - If the person belongs to **more than 1** list (`total > 1`), render the formatted list name followed by a space and `+{total - 1}` (e.g., `[Comediantes +3]`, `[Favoritos Ame... +1]`).
- **FR8 (Visual Palette):** The pill must use the color styling token of the selected (displayed) custom list, remaining visually consistent with the platform's existing list badge palette and readable against dark surfaces.
- **FR9 (Tooltip & Accessibility):** Every rendered pill must expose the complete, untruncated names of all custom people lists for that person (separated by commas, in order) via tooltip on pointer hover and accessible text/description for keyboard and screen-reader users. Clicking anywhere on the credit card continues to navigate to `/people/:personId` (or toggle collaboration selection while collaboration selection mode is active) without nested interactive controls inside links or buttons.

### 3. Per-User Series Profile Cache Synchronization
Ensures the platform's per-user series profile cache stays accurate when people list memberships or people list metadata change.

At a high level, cached per-user series profiles track which cast and crew person identifiers they contain so that personal people-list mutations invalidate only the affected cached series profiles for that user.

- **FR10:** Updating a person's custom list memberships (adding/removing lists for a person) or removing a person from a custom list must invalidate any cached series profile belonging to that user that features that person in its cast or crew.
- **FR11:** Renaming, changing the color of, or deleting a custom **people** list must invalidate affected cached series profiles for that user so stale list names, colors, or counts are never served.
- **FR12:** Cache invalidation must remain strictly scoped to the mutating user and must not clear other users' cached series profiles or platform-wide catalog cache entries.

## Acceptance criteria

- **AC-01 (US1, FR1, FR7):** Given an authenticated user who has added actor *Bryan Cranston* to a single custom people list named `Drama`, when the user opens a series profile where *Bryan Cranston* is in the cast, then his cast card displays the pill `Drama` styled with the list's color and without a `+N` suffix.
- **AC-02 (US2, US3, FR5, FR7):** Given an authenticated user who has added a cast member to 4 custom people lists named `Atores Favoritos`, `Comediantes`, `Premiados`, and `Emmy`, when the user views the series profile, then the card displays `Emmy +3` (shortest name `Emmy`, plus total minus 1).
- **AC-03 (US3, FR4, FR5):** Given an authenticated user who has added a cast member to two lists of equal shortest length (`Drama` and `Humor`, 5 characters each), when the user views the series profile, then the card deterministically selects the first one encountered in alphabetical order (`Drama +1`).
- **AC-04 (US2, FR6, FR7):** Given an authenticated user who has added a person to two lists whose shortest name is `Favoritos Americanos` (20 characters), when the user views the series profile, then the card displays `Favoritos Ame... +1` (13 characters + `...`, max 16 chars for the name, followed by `+1`).
- **AC-05 (US1, FR1):** Given an authenticated user who has added a crew member (e.g., creator/director) to a custom people list, when the user views the series profile's **Crew** section, then the crew card displays the same summary pill rule (`[Name]` or `[Name +N]`) as cast cards.
- **AC-06 (US4, FR9):** Given a cast or crew card displaying a pill (truncated and/or with `+N`), when the user hovers over the pill or inspects it with assistive technology, then all full custom list names for that person are available separated by commas, and activating the card still navigates to `/people/:id` (or toggles selection in collaboration selection mode).
- **AC-07 (US5, FR10, FR11, FR12):** Given a cached series profile for User A, when User A adds a cast member to a people list, removes them, renames/recolors that list, or deletes that list, then User A's next request for that series profile reflects the updated pill immediately while User B's cached series profile remains unaffected.
- **AC-08 (US6, FR2):** Given an unauthenticated visitor opening a series profile, when the page renders cast and crew grids, then no people-list pills are shown and no authentication errors occur.

## User experience

### User Profiles and Needs
- **Curators & Heavy Watchers:** Maintain curated people lists (favorite comedians, actors to follow, directors) and want instant recognition when exploring a new or familiar series's cast and crew.
- **Bilingual Users (`en` / `pt-BR`):** Expect accessible labels, tooltips, and any status copy to follow the active UI language cleanly.

### Main Flows and Interactions
1. Authenticated user opens `/series/:id` and scrolls to **Cast** or **Crew**.
2. Credit cards for people not in any custom people list look unchanged (avatar, name, character/role).
3. Credit cards for people in one or more custom people lists display a compact colored pill inside the card's text column (below the character/role line) showing `[ShortestName]` or `[ShortestName +N]`.
4. Hovering over the pill reveals a tooltip with all full list names (e.g., `Lists: Emmy, Drama, Comedians, Favorites` / `Listas: Emmy, Drama, Comediantes, Favoritos`).
5. When collaboration selection mode is active, the pill remains visible alongside the existing "Selected" indicator without overflowing or breaking the card layout.

### UI/UX and Accessibility Requirements
- **Layout stability:** Pills must never wrap awkwardly or overflow card boundaries on mobile (`375px`) or multi-column desktop grids (`sm:grid-cols-2`, `lg:grid-cols-3`).
- **No nested interactive elements:** Because the card itself is a `<Link>` (normal mode) or `<button>` (collaboration selection mode), the pill must be non-interactive (`<span>`) so HTML semantics and keyboard navigation remain valid.
- **Contrast & Semantics:** Pill text and background combinations must meet WCAG 2.1 AA contrast ratios; screen readers must receive a clear localized description of the person's list memberships (e.g., `aria-label` or `title` + visually clear semantics).
- **Bilingual Copy:** All tooltip prefixes and accessible labels must be localized in both `en` and `pt-BR`.

## High-level technical constraints

- **Existing Platform Integration:** Must integrate with the existing Series Profile API, people custom lists domain, and the Layer 2 per-user PostgreSQL JSONB response cache (`user_series_profile_cache`) without introducing extra upstream TVmaze calls.
- **Privacy & Security:** People list memberships are strictly private to the owning authenticated user on series profiles; unauthenticated or cross-user leakage is prohibited.
- **Performance:** Person list membership hydration for cast and crew must execute as a single batched database lookup per uncached series profile build (no N+1 queries per cast/crew member).
- **Backwards Compatibility:** Existing API consumers expecting `cast` and `crew` fields must remain compatible (adding an optional/default-empty `lists` property per member).
- **Schema Governance:** Any database index or column additions to the per-user cache table must be managed via reversible migrations.

## Out of scope

- Managing (adding/removing) a person's list memberships inline directly from the cast/crew card on the Series Profile page (users continue to manage a person's lists from `/people/:id` or `/lists`).
- Displaying other users' or friends' shared people lists on cast/crew cards.
- Filtering or sorting the Cast/Crew grids by people list membership.
- Displaying people list badges on search results or recommendation cards (already supported where applicable on person cards).
