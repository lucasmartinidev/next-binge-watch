# Product Requirements Document (PRD)

## Overview

When viewing a person's profile in Next Binge Watch, their acting (`castCredits`) and production (`crewCredits`) credits are currently returned in the arbitrary order provided by the upstream TVmaze catalog. For actors and crew members with long careers, recent series are buried among older or undated titles, making it harder for users to quickly discover what a person is working on now or has appeared in recently.

This feature orders both `castCredits` and `crewCredits` returned by the Person Profile backend API from most recent to oldest premiere date, placing undated series at the end of each list. Because the frontend renders credits directly from the backend payload, users immediately see a person's most recent work first across all clients without extra clicks or client-side re-sorting.

## Objectives

- **Immediate visibility of recent work:** 100% of Person Profile responses return both `castCredits` and `crewCredits` ordered by descending premiere recency (e.g., `2026`, `2026`, `2025`, `2022`, `2018`, `2017`, followed by undated entries).
- **Deterministic tie-breaking:** 100% of same-year credits are ordered deterministically by full premiere date descending, falling back to the original upstream order when full premiere dates match or are absent.
- **Zero contract breakage:** Preserve the existing Person Profile response schema, list membership badges, and partial-data error handling with 0 breaking changes for API consumers and the frontend UI.
- **Negligible latency impact:** Add no extra upstream network requests and keep response-time overhead under 5 ms for profiles with up to 500 credits.

## User stories

- **US1:** As a TV fan browsing a person's profile, I want their cast credits to appear from most recent to oldest premiere year so that I can immediately spot their latest series without scanning their entire filmography.
- **US2:** As a TV fan exploring a creator's or producer's profile, I want their crew credits to follow the same most-recent-first order so that cast and crew sections behave consistently.
- **US3:** As a user inspecting a person who has multiple series premiering in the same year (e.g., two series in `2026`), I want the more recently premiered series within that year to appear first so that the chronological order feels accurate.
- **US4:** As a user viewing a person with announced or undated series (`premieredYear` is `null`), I want those undated credits to appear at the bottom of the list so that confirmed recent releases remain at the top.
- **US5:** As a user viewing a person's profile when one credit endpoint fails upstream, I want the available credit list to still be returned in most-recent-first order while preserving partial-data signaling.

## Core features

### 1. Recency-Ordered Person Credits

Orders a person's cast and crew credits returned by the Person Profile endpoint so the newest series appear first.

- **Why it matters:** Users typically visit a person's profile to check recent and current shows before exploring older catalog titles. Ordering at the backend ensures consistent behavior across all consumers and removes redundant sorting logic from the frontend.
- **How it works at a high level:** When assembling a person's profile, the backend sorts `castCredits` and `crewCredits` independently by descending premiere recency before returning the profile payload, while keeping all credit fields and user list badges intact.
- **Functional requirements:**
  - **FR1:** Sort `castCredits` in descending order by `premieredYear` (e.g., `2026`, `2026`, `2025`, `2022`, `2018`, `2017`).
  - **FR2:** Sort `crewCredits` using the exact same descending recency rules as `castCredits`.
  - **FR3:** Break ties between credits sharing the same `premieredYear` using the series' full premiere date (`premiered`) in descending order (most recent month/day first).
  - **FR4:** Preserve the original upstream order (stable ordering) when two credits have the exact same full premiere date, or when both lack a premiere date.
  - **FR5:** Place credits with a missing or invalid premiere date (`premieredYear: null`) at the end of their respective credit list, after all dated credits.
  - **FR6:** Preserve existing `null` credit list semantics and `partialData` behavior when upstream cast or crew credit retrieval fails.
  - **FR7:** Preserve all existing credit attributes (including `seriesId`, `seriesName`, `imageUrl`, `premieredYear`, `role`, `creditType`, and `lists` badges) without altering the public API response shape.

## Acceptance criteria

- **AC-01 (FR1, US1):** Given a person with cast credits whose series premiered in `2017`, `2026`, `2018`, `2025`, `2026`, and `2022`, when their person profile is requested, then `castCredits` is returned in descending `premieredYear` order: `2026`, `2026`, `2025`, `2022`, `2018`, `2017`.
- **AC-02 (FR2, US2):** Given a person with crew credits across multiple premiere years, when their person profile is requested, then `crewCredits` is returned in descending `premieredYear` order following the same rules as `castCredits`.
- **AC-03 (FR3, US3):** Given a person with two series that both have `premieredYear: "2026"`, one premiered on `2026-09-15` and another on `2026-02-10`, when their person profile is requested, then the `2026-09-15` credit appears before the `2026-02-10` credit.
- **AC-04 (FR4, US3):** Given a person with two credits that share the exact same full premiere date (e.g., `2026-05-01` and `2026-05-01`), when their person profile is requested, then their relative order from the upstream API is preserved.
- **AC-05 (FR5, US4):** Given a person with both dated series (e.g., `2024`, `2019`) and undated series (`premieredYear: null`), when their person profile is requested, then all dated credits appear first in descending order (`2024`, `2019`) and all undated credits appear at the end in their original relative order.
- **AC-06 (FR6, US5):** Given an upstream failure when loading `crewCredits` while `castCredits` succeeds (or vice versa), when the person profile is requested, then the failed list remains `null`, `partialData` is `true`, and the succeeded list is still returned sorted by descending premiere recency.
- **AC-07 (FR7, US1, US2):** Given an authenticated user with custom watchlists containing series from a person's credits, when that person's profile is requested, then each sorted credit retains its accurate `lists` badges and all existing response fields remain unchanged.

## User experience

- **User profiles and needs:** TV series viewers and catalog explorers (authenticated and anonymous) who navigate to a person's profile from search results, series cast/crew grids, custom people lists, or collaboration results.
- **Main flows and interactions:**
  1. User opens a person's profile page.
  2. The frontend fetches the person profile from the backend and renders the Cast and Crew credit sections in the order received.
  3. The user immediately sees the person's newest series at the top of both Cast and Crew sections, with older titles further down and undated titles at the bottom.
- **UI/UX and accessibility requirements:**
  - No new UI controls, filters, or layout changes are required.
  - Existing bilingual labels (`en` and `pt-BR`), keyboard navigation, screen-reader landmarks, and focus order on the Person Profile page remain unchanged and naturally follow the new recency order.

## High-level technical constraints

- **Existing systems & integrations:** Must operate on the existing TVmaze person cast and crew credit payloads without introducing additional TVmaze API calls or database schema changes.
- **API compatibility:** Must not change the Person Profile endpoint URL, HTTP status codes, query parameters, or JSON response schema (`PersonProfile` / `PersonSeriesCredit`).
- **Performance:** Sorting must be performed in-memory on the fetched credit arrays with negligible overhead (< 5 ms for typical profiles).
- **Data handling & privacy:** No new personal data is collected, stored, or logged.
- **Testing & quality standards:** Must comply with repository backend testing standards (automated unit/integration tests and ≥ 80% coverage).

## Out of scope

- User-selectable sort controls or sort direction toggles in the frontend UI (e.g., sort by A–Z, oldest first, or rating).
- Filtering credits by year, role, or watchlist membership.
- Changing the ordering of series search results, series cast/crew grids, custom lists, or collaboration results.
- Exposing the full `premiered` date string as a new field in the public `PersonSeriesCredit` API contract.
- Deduplicating multiple credits for the same series (e.g., different roles/types on the same show).
