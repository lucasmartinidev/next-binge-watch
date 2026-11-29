# Technical Specification

## Summary

This specification defines the technical architecture for the **People Collaborations Explorer** described in [prd.md](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-people-collaborations/prd.md). The solution builds directly on the existing Express 5 + PostgreSQL backend, `TvmazeClient` TTL cache/in-flight deduplication layer, session-based authentication middleware (`requireAuth`), and `ListMembershipService`, requiring **no database schema migrations**. Two authenticated backend endpoints are added: `GET /api/collaborations/people` for debounced person autocomplete enriched with the logged-in user's custom People list tags (`custom_list_people`), and `POST /api/collaborations/search` for computing full and partial cast/crew series collaborations across 2 to 5 distinct people and enriching every matched series with the logged-in user's primary and custom Series list badges.

On the React 19 + TypeScript frontend, a new protected route `/collaborations` (`CollaborationsView`) integrates into `Header` (visible only when authenticated) and `PersonProfileView` (via `/collaborations?personId=<id>`, preserving post-login redirects for visitors). Modular components provide an ARIA-compliant autocomplete combobox, a 2-to-5 selected people tray with hard client-side and server-side guards, match-ranked collaboration results with graceful partial-data warnings, client-side list-status filtering (`All` / `Not in my lists` / `In my lists`), and in-place list management via the existing `ListMembershipModal` and `PUT /api/series/:seriesId/lists` endpoint.

## System architecture

### Component overview

The feature preserves the strict separation between `backend/` (`routes → services → data`) and `frontend/` (`views → components/hooks → services → backend`), introducing zero new database tables and reusing existing persistence, caching, authentication, and list-management primitives.

**Backend — New Modules**
- `backend/src/types/collaboration.ts`: Domain and HTTP contract types for person suggestions, collaboration search inputs/responses, contributors, and credits.
- `backend/src/services/collaborationValidation.ts`: Input parsing and validation for person autocomplete (`q`, `limit`) and collaboration search (`personIds` length 2–5, positive integers, uniqueness).
- `backend/src/services/collaborationAggregator.ts`: Pure aggregation, per-person credit deduplication, 2+ collaborator intersection/partial matching, and deterministic sorting (`matchCount` desc, `rating` desc, `seriesName` asc, `seriesId` asc).
- `backend/src/services/collaborationService.ts`: Orchestrates `TvmazeClient` lookups, per-person cast/crew error isolation (`partialData` / `failedPersonIds`), and user-scoped list badge hydration via `ListMembershipService`.
- `backend/src/routes/collaborationRoutes.ts`: Defines authenticated Express routes `GET /api/collaborations/people` and `POST /api/collaborations/search` behind `requireAuth`.

**Backend — Modified Modules**
- `backend/src/registerApiRouters.ts`: Wires `CollaborationService` and registers `createCollaborationRouter` under `/api`.
- `backend/src/types/error.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts`: Adds localized validation error keys (`collaborations.*`) for `en` and `pt-BR`.

**Frontend — New Modules**
- `frontend/src/types/collaboration.ts`: Frontend TypeScript contracts matching the backend JSON responses plus `CollaborationListFilter`.
- `frontend/src/services/collaborationService.ts`: HTTP client wrappers (`suggestCollaborationPeople`, `searchCollaborations`) using `apiRequest`.
- `frontend/src/hooks/usePersonSuggestions.ts`: Debounced (`300 ms`), abort-safe autocomplete state and fetch orchestration.
- `frontend/src/hooks/useCollaborations.ts`: Manages selected people (2–5 bounds, duplicate prevention, `?personId=` hydration), collaboration search execution, derived list-status filtering/counts, and in-place series list badge updates.
- `frontend/src/components/collaborations/PersonSearchCombobox.tsx`: ARIA combobox/listbox search input with keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`) and 5-person cap enforcement.
- `frontend/src/components/collaborations/PersonSuggestionOption.tsx`: Single suggestion option rendering person photo, name, country of origin, `custom_list_people` tags, and already-selected indicator.
- `frontend/src/components/collaborations/SelectedPeopleTray.tsx`: Selection counter (`N / 5`), removable person chips, "Clear all" action, and Search button (disabled below 2 people).
- `frontend/src/components/collaborations/CollaborationFilterBar.tsx`: Accessible filter buttons (`All`, `Not in my lists`, `In my lists`) with live counts.
- `frontend/src/components/collaborations/CollaborationResultCard.tsx`: Displays series metadata, match-count badge, participating contributors with cast/crew roles, `ListMembershipBadges`, and quick "Manage lists" button.
- `frontend/src/components/collaborations/CollaborationResultsSection.tsx`: Renders partial-data warning banner, filter bar, full vs. partial match grouping, cards grid, and empty states.
- `frontend/src/views/CollaborationsView.tsx`: Protected screen composing all collaboration components, `useLists({ type: 'series' })`, `ListMembershipModal`, and polite ARIA live announcements.
- `frontend/src/i18n/collaborationsEn.ts` & `frontend/src/i18n/collaborationsPtBR.ts`: Bilingual copy dictionaries.

**Frontend — Modified Modules**
- `frontend/src/App.tsx`: Registers `<Route path="/collaborations" element={<ProtectedRoute><CollaborationsView /></ProtectedRoute>} />`.
- `frontend/src/components/layout/Header.tsx`: Renders the Collaborations navigation link only when `isAuthenticated` is `true`.
- `frontend/src/components/person/PersonHeader.tsx` & `frontend/src/views/PersonProfileView.tsx`: Adds the "Explore Collaborations" CTA navigating to `/collaborations?personId=<id>`.
- `frontend/src/i18n/en.ts` & `frontend/src/i18n/ptBR.ts`: Merges collaboration dictionaries and `navCollaborations`.

**High-level Data Flow**
1. **Person Autocomplete:** `PersonSearchCombobox` → `usePersonSuggestions` (300 ms debounce + `AbortController`) → `GET /api/collaborations/people?q=...&limit=10` → `requireAuth` → `CollaborationService.suggestPeople` → `TvmazeClient.searchPeople` (5 min TTL cache) + `ListMembershipService.getPersonBadgesMap(userId, personIds)` → JSON response.
2. **Pre-selection Hydration:** `PersonProfileView` navigates to `/collaborations?personId=<id>` (with optional route state snapshot). If state is absent (deep link, refresh, or post-login redirect via `ProtectedRoute`), `useCollaborations` resolves the person via `GET /api/people/:id`.
3. **Collaboration Discovery:** User selects 2–5 people and clicks Search → `POST /api/collaborations/search` `{ personIds }` → `requireAuth` → `CollaborationService.findCollaborations` → parallel `TvmazeClient.getPerson`, `getPersonCastCredits`, `getPersonCrewCredits` → `aggregateCollaborations` → `ListMembershipService.getSeriesBadgesMap(userId, seriesIds, locale)` → JSON response.
4. **Quick List Mutation:** User opens `ListMembershipModal` from `CollaborationResultCard` → `PUT /api/series/:seriesId/lists` → returns updated `lists: ListBadgeSummary[]` → `useCollaborations.updateSeriesBadges` patches that series in local state immediately without re-querying TVmaze.

## Implementation design

### Primary interfaces

```ts
CollaborationValidation
  parseSuggestQuery(raw: unknown) -> string
  parseSuggestLimit(raw: unknown) -> number
  validateCollaborationPersonIds(raw: unknown) -> number[]
```

```ts
CollaborationAggregator
  aggregateCollaborations(input: {
    selectedPeople: CollaborationPersonSummary[];
    creditsByPersonId: Map<number, PersonCreditsBundle>;
  }) -> CollaborationSeriesItem[]
```

```ts
CollaborationService
  suggestPeople(input: CollaborationSuggestInput) -> Promise<CollaborationPeopleSuggestResponse>
  findCollaborations(input: CollaborationSearchInput) -> Promise<CollaborationSearchResponse>
```

```ts
FrontendCollaborationClient
  suggestCollaborationPeople(input: { query: string; limit?: number; locale: Locale; signal?: AbortSignal }) -> Promise<CollaborationPeopleSuggestResponse>
  searchCollaborations(input: { personIds: number[]; locale: Locale; signal?: AbortSignal }) -> Promise<CollaborationSearchResponse>
```

### Data models

All backend-to-UI JSON contracts are ready for direct display. Optional or missing fields from TVmaze are normalized to `null` (or `[]` for arrays), matching the existing project convention across `SearchService`, `PersonService`, and `SeriesService`.

#### `CollaborationPersonSuggestion` - enriched person candidate for autocomplete

| Field       | Type                 | Required | Description                                                                 |
| ----------- | -------------------- | -------- | --------------------------------------------------------------------------- |
| `id`        | `number`             | yes      | Positive TVmaze person identifier.                                          |
| `name`      | `string`             | yes      | Person full display name.                                                   |
| `imageUrl`  | `string \| null`     | yes      | Person portrait URL (`medium` preferred, fallback `original`, else `null`). |
| `country`   | `string \| null`     | yes      | Country of origin display name, or `null` when absent at TVmaze.            |
| `tvmazeUrl` | `string`             | yes      | Canonical TVmaze profile URL.                                               |
| `lists`     | `ListBadgeSummary[]` | yes      | Logged-in user's custom People lists (`custom_list_people`) containing this person. |

```text
{
  "id": 18501,
  "name": "Bryan Cranston",
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
  "country": "United States",
  "tvmazeUrl": "https://www.tvmaze.com/people/18501/bryan-cranston",
  "lists": [
    {
      "id": "list-people-1",
      "name": "Favorite Actors",
      "icon": "star",
      "color": "amber",
      "isSystem": false,
      "systemKey": null
    }
  ]
}
```

#### `CollaborationPeopleSuggestResponse` - response envelope for person autocomplete

| Field   | Type                              | Required | Description                                                    |
| ------- | --------------------------------- | -------- | -------------------------------------------------------------- |
| `query` | `string`                          | yes      | Trimmed search query executed against the catalog.             |
| `total` | `number`                          | yes      | Number of returned suggestions (at most `limit`, max `10`).    |
| `items` | `CollaborationPersonSuggestion[]` | yes      | Ordered list of suggested people ranked by TVmaze match score. |

```text
{
  "query": "bryan",
  "total": 1,
  "items": [
    {
      "id": 18501,
      "name": "Bryan Cranston",
      "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
      "country": "United States",
      "tvmazeUrl": "https://www.tvmaze.com/people/18501/bryan-cranston",
      "lists": []
    }
  ]
}
```

#### `CollaborationSearchRequest` - request body for collaboration discovery

| Field       | Type       | Required | Description                                                            |
| ----------- | ---------- | -------- | ---------------------------------------------------------------------- |
| `personIds` | `number[]` | yes      | Array of 2 to 5 distinct positive integer TVmaze person IDs.           |

```text
{
  "personIds": [18501, 18502, 18505]
}
```

#### `CollaborationPersonSummary` - resolved summary of each selected person

| Field       | Type             | Required | Description                                                          |
| ----------- | ---------------- | -------- | -------------------------------------------------------------------- |
| `id`        | `number`         | yes      | TVmaze person ID.                                                    |
| `name`      | `string`         | yes      | Person display name.                                                 |
| `imageUrl`  | `string \| null` | yes      | Person portrait URL (`medium` preferred, fallback `original`, else `null`). |
| `country`   | `string \| null` | yes      | Country of origin name, or `null`.                                   |
| `tvmazeUrl` | `string`         | yes      | Canonical TVmaze profile URL.                                        |

```text
{
  "id": 18501,
  "name": "Bryan Cranston",
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
  "country": "United States",
  "tvmazeUrl": "https://www.tvmaze.com/people/18501/bryan-cranston"
}
```

#### `CollaborationContributor` & `CollaborationCreditEntry` - per-person credits on a shared series

| Field               | Type                         | Required | Description                                                           |
| ------------------- | ---------------------------- | -------- | --------------------------------------------------------------------- |
| `personId`          | `number`                     | yes      | TVmaze person ID of the matching selected person.                     |
| `personName`        | `string`                     | yes      | Display name of the matching selected person.                         |
| `imageUrl`          | `string \| null`             | yes      | Portrait thumbnail URL or `null`.                                     |
| `credits`           | `CollaborationCreditEntry[]` | yes      | Deduplicated cast and/or crew credits held by this person on the series. |
| `credits[].creditType` | `'cast' \| 'crew'`        | yes      | Credit category (`cast` for acting/character, `crew` for production). |
| `credits[].role`    | `string`                     | yes      | Character name (for `cast`, empty string if omitted) or crew role title (for `crew`). |

```text
{
  "personId": 18501,
  "personName": "Bryan Cranston",
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
  "credits": [
    { "creditType": "cast", "role": "Walter White" },
    { "creditType": "crew", "role": "Producer" }
  ]
}
```

#### `CollaborationSeriesItem` - shared TV series enriched with user list badges

| Field           | Type                         | Required | Description                                                                   |
| --------------- | ---------------------------- | -------- | ----------------------------------------------------------------------------- |
| `seriesId`      | `number`                     | yes      | TVmaze show ID.                                                               |
| `seriesName`    | `string`                     | yes      | Series display title.                                                         |
| `imageUrl`      | `string \| null`             | yes      | Poster image URL (`medium` preferred, fallback `original`, else `null`).      |
| `premieredYear` | `string \| null`             | yes      | Four-digit premiere year (`YYYY`), or `null` when unavailable.                |
| `rating`        | `number \| null`             | yes      | Average TVmaze rating (0–10), or `null` when unrated.                         |
| `genres`        | `string[]`                   | yes      | Genre names (empty array if none).                                            |
| `tvmazeUrl`     | `string`                     | yes      | Canonical TVmaze show URL.                                                    |
| `matchCount`    | `number`                     | yes      | Number of selected people credited on this series (`2 <= matchCount <= totalSelected`). |
| `totalSelected` | `number`                     | yes      | Total number of selected people in the query (`2..5`).                        |
| `isFullMatch`   | `boolean`                    | yes      | `true` when `matchCount === totalSelected`; `false` for partial matches.      |
| `contributors`  | `CollaborationContributor[]` | yes      | Matching selected people ordered by the input `personIds` order.              |
| `lists`         | `ListBadgeSummary[]`         | yes      | Logged-in user's primary Series list (first, if present) and custom Series lists. |

```text
{
  "seriesId": 169,
  "seriesName": "Breaking Bad",
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/501/1253519.jpg",
  "premieredYear": "2008",
  "rating": 9.3,
  "genres": ["Drama", "Crime", "Thriller"],
  "tvmazeUrl": "https://www.tvmaze.com/shows/169/breaking-bad",
  "matchCount": 3,
  "totalSelected": 3,
  "isFullMatch": true,
  "contributors": [
    {
      "personId": 18501,
      "personName": "Bryan Cranston",
      "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
      "credits": [{ "creditType": "cast", "role": "Walter White" }]
    },
    {
      "personId": 18502,
      "personName": "Aaron Paul",
      "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/1/3097.jpg",
      "credits": [{ "creditType": "cast", "role": "Jesse Pinkman" }]
    },
    {
      "personId": 18505,
      "personName": "Vince Gilligan",
      "imageUrl": null,
      "credits": [{ "creditType": "crew", "role": "Creator" }]
    }
  ],
  "lists": [
    {
      "id": "primary-watched-user1",
      "name": "Watched",
      "icon": "check-circle",
      "color": "emerald",
      "isSystem": true,
      "systemKey": "watched"
    }
  ]
}
```

#### `CollaborationSearchResponse` - aggregate collaboration discovery payload

| Field             | Type                           | Required | Description                                                               |
| ----------------- | ------------------------------ | -------- | ------------------------------------------------------------------------- |
| `selectedPeople`  | `CollaborationPersonSummary[]` | yes      | Resolved metadata for all requested `personIds`, preserving input order.  |
| `total`           | `number`                       | yes      | Total count of matched series (`items.length`).                           |
| `items`           | `CollaborationSeriesItem[]`    | yes      | Ranked list of shared series (`matchCount` desc, `rating` desc, `seriesName` asc). |
| `partialData`     | `boolean`                      | yes      | `true` if one or more cast/crew credit calls failed while others succeeded. |
| `failedPersonIds` | `number[]`                     | yes      | Deduplicated list of person IDs whose cast and/or crew credit fetch failed. |

> **Partial upstream degradation:** When some cast or crew credit fetches fail (timeout, 5xx, or 429) while at least one credit fetch succeeds across the selected people, the backend still returns `200 OK` with `partialData: true`, lists the affected IDs in `failedPersonIds`, and returns all collaborations computable from the available credits. The UI displays a polite warning banner informing the user that some credits could not be loaded. If **all** credit fetches fail, the backend returns the upstream error envelope (`429`, `502`, or `504`).

```text
{
  "selectedPeople": [
    { "id": 18501, "name": "Bryan Cranston", "imageUrl": null, "country": "United States", "tvmazeUrl": "https://www.tvmaze.com/people/18501/bryan-cranston" },
    { "id": 18502, "name": "Aaron Paul", "imageUrl": null, "country": "United States", "tvmazeUrl": "https://www.tvmaze.com/people/18502/aaron-paul" }
  ],
  "total": 1,
  "items": [],
  "partialData": true,
  "failedPersonIds": [18502]
}
```

#### `ApiErrorResponse` - error envelope

| Code                    | HTTP | Meaning                                                                                     |
| ----------------------- | ---- | ------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`      | `400`| Empty/overlong `q`, invalid `limit`, non-array/invalid `personIds`, `< 2` or `> 5` people, or duplicate person IDs. |
| `UNAUTHORIZED`          | `401`| Missing, expired, or invalid session cookie.                                                |
| `NOT_FOUND`             | `404`| One or more requested `personIds` does not exist in TVmaze.                                 |
| `UPSTREAM_RATE_LIMITED` | `429`| TVmaze returned HTTP 429 after retry and no usable credit data could be retrieved.          |
| `UPSTREAM_UNAVAILABLE`  | `502`| TVmaze returned a network error or non-OK response and no usable credit data could be retrieved. |
| `UPSTREAM_TIMEOUT`      | `504`| TVmaze exceeded `timeoutMs` and no usable credit data could be retrieved.                   |

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Select at least 2 people to search collaborations."
  }
}
```

#### TVmaze to contract mapping

| Source (TVmaze API)                                   | Destination (contract)                                            |
| ----------------------------------------------------- | ----------------------------------------------------------------- |
| `TvmazePerson.id`                                     | `CollaborationPersonSuggestion.id` / `CollaborationPersonSummary.id` |
| `TvmazePerson.name`                                   | `CollaborationPersonSuggestion.name` / `CollaborationPersonSummary.name` |
| `TvmazePerson.image.medium ?? image.original ?? null` | `imageUrl`                                                        |
| `TvmazePerson.country.name ?? null`                   | `country`                                                         |
| `TvmazePerson.url`                                    | `tvmazeUrl`                                                       |
| `TvmazeCastCredit._embedded.show`                     | `CollaborationSeriesItem` (`seriesId`, `seriesName`, `imageUrl`, `premieredYear`, `rating`, `genres`, `tvmazeUrl`) |
| `TvmazeCastCredit._embedded.character.name ?? ''`     | `CollaborationCreditEntry` (`creditType: 'cast'`, `role`)         |
| `TvmazeCrewCredit._embedded.show`                     | `CollaborationSeriesItem`                                         |
| `TvmazeCrewCredit.type`                               | `CollaborationCreditEntry` (`creditType: 'crew'`, `role`)         |
| `ListMembershipService.getPersonBadgesMap(userId)`    | `CollaborationPersonSuggestion.lists` (`custom_list_people`)      |
| `ListMembershipService.getSeriesBadgesMap(userId)`    | `CollaborationSeriesItem.lists` (primary + custom Series lists)   |

#### Fixed parameters at the source

| API        | Main parameters                                                                     |
| ---------- | ----------------------------------------------------------------------------------- |
| **TVmaze** | `GET /search/people?q=<encoded>` (5-minute TTL cache)                               |
| **TVmaze** | `GET /people/:id` (5-minute TTL cache, `allowNotFound = true`)                      |
| **TVmaze** | `GET /people/:id/castcredits?embed[]=show&embed[]=character` (5-minute TTL cache)   |
| **TVmaze** | `GET /people/:id/crewcredits?embed=show` (5-minute TTL cache)                       |

### API endpoints

#### Overview

| Method | Route                        | Description                                                                                  |
| ------ | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `GET`  | `/api/collaborations/people` | Authenticated person autocomplete enriched with the user's `custom_list_people` tags.        |
| `POST` | `/api/collaborations/search` | Authenticated search for cast/crew collaborations across 2–5 people, enriched with Series list badges. |

> Existing endpoints reused without contract changes: `GET /api/people/:id` (pre-selected person hydration on direct URL/reload), `GET /api/lists?type=series` (loading Series lists for quick-add modal), and `PUT /api/series/:seriesId/lists` (persisting quick-add/list updates directly from collaboration results).

---

#### `GET /api/collaborations/people`

Searches TVmaze people for autocomplete suggestions and enriches each person with the authenticated user's custom People list tags (`custom_list_people`). Requires an active authenticated session (`requireAuth`).

**Query parameters**

| Parameter | Type     | Default | Rules                                                                 |
| --------- | -------- | ------- | --------------------------------------------------------------------- |
| `q`       | `string` | -       | Required; trimmed length 1–100 characters (`search.queryRequired` / `search.queryTooLong`). |
| `limit`   | `number` | `10`    | Optional; integer between `1` and `10` (`collaborations.invalidLimit`). |
| `lang`    | `string` | `en`    | Optional locale (`en` or `pt-BR`) used for localized error responses. |

**Responses**

| Status | Body                                 | When                                                      |
| ------ | ------------------------------------ | --------------------------------------------------------- |
| `200`  | `CollaborationPeopleSuggestResponse` | Valid authenticated query (including zero matches).       |
| `400`  | `ApiErrorResponse`                   | Missing/empty/overlong `q` or invalid `limit`.            |
| `401`  | `ApiErrorResponse`                   | Caller is not authenticated.                              |
| `429`  | `ApiErrorResponse`                   | TVmaze rate limit exceeded after retry.                   |
| `502`  | `ApiErrorResponse`                   | TVmaze unavailable or invalid upstream payload.           |
| `504`  | `ApiErrorResponse`                   | TVmaze request timed out.                                 |

**Example - success**

```http
GET /api/collaborations/people?q=bryan&limit=5
```

See `CollaborationPeopleSuggestResponse` under Data models.

**Example - no matches**

```http
GET /api/collaborations/people?q=zzzznotaperson
```

```text
{
  "query": "zzzznotaperson",
  "total": 0,
  "items": []
}
```

> The frontend debounces keystrokes by `300 ms`, cancels prior in-flight requests via `AbortController`, and skips calling this endpoint when the input is blank or 5 people are already selected.

**Example - validation error**

```http
GET /api/collaborations/people?q=
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please enter a search term with at least 1 character."
  }
}
```

**Example - unauthenticated error**

```http
GET /api/collaborations/people?q=bryan
```

```text
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication is required."
  }
}
```

---

#### `POST /api/collaborations/search`

Computes all TV series where 2 or more of the 2–5 selected people share cast and/or crew credits, ordered by match count descending, and cross-referenced with the authenticated user's primary and custom Series lists. Requires an active authenticated session (`requireAuth`).

**Body**

| Parameter   | Type       | Default | Rules                                                                                           |
| ----------- | ---------- | ------- | ----------------------------------------------------------------------------------------------- |
| `personIds` | `number[]` | -       | Required; array of `2` to `5` distinct positive safe integers (`collaborations.invalidPersonIds`, `collaborations.minPeopleRequired`, `collaborations.maxPeopleExceeded`, `collaborations.duplicatePeople`). |

**Query parameters**

| Parameter | Type     | Default | Rules                                                                              |
| --------- | -------- | ------- | ---------------------------------------------------------------------------------- |
| `lang`    | `string` | `en`    | Optional locale (`en` or `pt-BR`) used to localize primary list badge names and error messages. |

**Responses**

| Status | Body                          | When                                                                             |
| ------ | ----------------------------- | -------------------------------------------------------------------------------- |
| `200`  | `CollaborationSearchResponse` | Valid search completed (including zero collaborations or `partialData: true`).   |
| `400`  | `ApiErrorResponse`            | Missing/invalid `personIds`, fewer than 2, more than 5, or duplicate IDs.        |
| `401`  | `ApiErrorResponse`            | Caller is not authenticated.                                                     |
| `404`  | `ApiErrorResponse`            | Any requested person ID does not exist in TVmaze (`person.notFound`).            |
| `429`  | `ApiErrorResponse`            | TVmaze rate limit exceeded for person metadata or all credit requests.           |
| `502`  | `ApiErrorResponse`            | TVmaze unavailable for person metadata or all credit requests.                   |
| `504`  | `ApiErrorResponse`            | TVmaze timed out for person metadata or all credit requests.                     |

**Example - success**

```http
POST /api/collaborations/search?lang=en
Content-Type: application/json

{
  "personIds": [18501, 18502, 18505]
}
```

See `CollaborationSearchResponse` and `CollaborationSeriesItem` under Data models.

**Example - no shared series**

```http
POST /api/collaborations/search
Content-Type: application/json

{
  "personIds": [18501, 99999]
}
```

```text
{
  "selectedPeople": [
    { "id": 18501, "name": "Bryan Cranston", "imageUrl": null, "country": "United States", "tvmazeUrl": "https://www.tvmaze.com/people/18501/bryan-cranston" },
    { "id": 99999, "name": "Jane Doe", "imageUrl": null, "country": "Canada", "tvmazeUrl": "https://www.tvmaze.com/people/99999/jane-doe" }
  ],
  "total": 0,
  "items": [],
  "partialData": false,
  "failedPersonIds": []
}
```

> The frontend keeps the Search button disabled while fewer than 2 people are selected and guards `runSearch()` so this endpoint is never invoked with `< 2` or `> 5` people. The backend enforces the same bounds independently.

**Example - validation error (< 2 people)**

```http
POST /api/collaborations/search
Content-Type: application/json

{
  "personIds": [18501]
}
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Select at least 2 people to search collaborations."
  }
}
```

---

## Integration points

- **TVmaze Public API (via `TvmazeClient`):**
  - Endpoints consumed: `/search/people?q=...`, `/people/:id`, `/people/:id/castcredits?embed[]=show&embed[]=character`, and `/people/:id/crewcredits?embed=show`.
  - All catalog requests stay inside `TvmazeClient` / `TvmazeHttp`, which already provides a 5-minute in-memory `TtlCache`, in-flight request deduplication (preventing duplicate concurrent calls for the same person), 5-second `AbortSignal.timeout`, and automatic single-retry with `Retry-After` backoff on HTTP 429.
  - Up to 5 selected people require at most 5 person-profile lookups + 10 credit lookups on a cold cache. Executing person lookups first (catching 404 early), followed by parallel `Promise.all` of per-person cast/crew loads with per-call error isolation, keeps latency well within the 2.5 s target while honoring graceful degradation (`partialData: true`).
- **Session Authentication (`authMiddleware` & `ProtectedRoute`):**
  - Backend routes use `requireAuth` (reading `req.auth` populated by `attachOptionalAuth` from the HTTP-only session cookie).
  - Frontend route `/collaborations` is wrapped in `ProtectedRoute`, redirecting unauthenticated visitors to `/login` with `state={{ from: pathname + search }}` so `?personId=<id>` survives sign-in.
- **PostgreSQL Personal Lists (via `ListMembershipService`):**
  - `getPersonBadgesMap(userId, personIds)` reads `custom_list_people` joined with `user_lists` filtered strictly by `user_id = $1`.
  - `getSeriesBadgesMap(userId, seriesIds, locale)` reads `watchlist_items`, `custom_list_series`, and `user_lists` filtered strictly by `user_id = $1`.
  - Quick list actions reuse existing `PUT /api/series/:seriesId/lists` via `updateSeriesLists(...)`.
  - Personal list membership data is **never** cached in `TtlCache` (only public TVmaze catalog payloads are cached globally).

## Testing approach

Follow the testing pyramid and rules in `.agents/rules/tests.md`, keeping **≥ 80%** Vitest coverage across statements, branches, functions, and lines in both `backend/` and `frontend/`.

### Unit tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                     |
| ----- | --------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `collaborationValidation` rejects non-array, `< 2`, `> 5`, non-integer, and duplicate `personIds` | AC-05, AC-06, AC-11 | Throws `AppError('VALIDATION_ERROR', ...)` with the exact localized message key for each invalid case. |
| UT-02 | `collaborationValidation` parses `q` and `limit` (default 10, bounds 1–10)        | AC-04               | Trims valid `q`, defaults `limit` to 10, rejects empty/overlong `q` and out-of-range `limit`.       |
| UT-03 | `collaborationAggregator` computes full and partial matches across cast and crew  | AC-07               | Includes only series with `>= 2` selected people; sets `matchCount`, `totalSelected`, `isFullMatch`, and deduplicates identical credits per person while keeping distinct cast+crew roles. |
| UT-04 | `collaborationAggregator` sorts by `matchCount` desc, `rating` desc, `seriesName` asc | AC-07               | Full matches (`3/3`) always precede partial matches (`2/3`); ties break deterministically by rating (`null` last) then title. |
| UT-05 | `collaborationAggregator` returns empty list when selected people share no series | AC-08               | Returns `[]` without errors.                                                                        |
| UT-06 | `CollaborationService.suggestPeople` caps suggestions and attaches user `custom_list_people` tags | AC-04, AC-11        | Returns at most `limit` people with normalized `country` and badges scoped exclusively to `userId`. |
| UT-07 | `CollaborationService.findCollaborations` degrades gracefully on partial TVmaze failure | AC-07, AC-08        | Returns `partialData: true` and `failedPersonIds` with available collaborations when one credit call fails; rethrows upstream error when all fail; throws `404` when a person is missing. |
| UT-08 | `useCollaborations` enforces 2–5 bounds, duplicate prevention, and `?personId=` hydration | AC-01, AC-05, AC-06 | Prevents duplicates and 6th person; never calls `searchCollaborations` with `< 2` people; hydrates pre-selected person from URL query param. |
| UT-09 | `useCollaborations` filters results (`all` / `not_in_lists` / `in_lists`) and updates badges in place | AC-09, AC-10        | Derives accurate filtered lists and counts; `updateSeriesBadges` updates card badges and filter membership immediately. |
| UT-10 | `PersonSearchCombobox` & `SelectedPeopleTray` keyboard navigation, tags, and limit UI | AC-04, AC-05, AC-06, AC-12 | Renders photo, name, country, and custom People list tags; supports Arrow/Enter/Escape; disables Search below 2 and blocks adding at 5 with accessible status message. |
| UT-11 | `CollaborationsView` renders grouped results, partial warning, filter switching, and quick list modal | AC-07, AC-08, AC-09, AC-10, AC-12 | Displays match badges, cast/crew roles, list badges, empty states, and persists `updateSeriesLists` from `ListMembershipModal` in `en` and `pt-BR`. |
| UT-12 | `Header` & `PersonProfileView` entry points for authenticated vs. guest users     | AC-01, AC-02, AC-03 | Hides Collaborations nav link for guests, shows it for signed-in users, and navigates from Person Profile to `/collaborations?personId=<id>`. |

**Unit testing strategy:**
- Mock only external boundaries (`fetchFn` / `TvmazeClient` stubs in backend unit tests; `collaborationService` / `listService` / `personService` in frontend component/hook tests).
- Use Vitest fake timers when testing the `300 ms` autocomplete debounce in `usePersonSuggestions`.
- Test pure functions (`collaborationValidation`, `collaborationAggregator`) with zero mocks.

### Integration tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                     |
| ----- | --------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| IT-01 | `GET /api/collaborations/people` rejects unauthenticated callers (`401`) and invalid params (`400`) | AC-03, AC-04, AC-11 | Returns `401 UNAUTHORIZED` without cookie and `400 VALIDATION_ERROR` for empty `q` or `limit=11`.   |
| IT-02 | `GET /api/collaborations/people` returns user-isolated `custom_list_people` tags from PostgreSQL | AC-04, AC-11        | User A sees only User A's custom People list badges; User B sees only User B's badges for the same TVmaze person. |
| IT-03 | `POST /api/collaborations/search` rejects unauthenticated (`401`), `< 2`, `> 5`, duplicates (`400`), and missing person (`404`) | AC-03, AC-05, AC-06 | Enforces exact status codes and localized error messages in `en` and `pt-BR`.                       |
| IT-04 | `POST /api/collaborations/search` returns full + partial cast/crew collaborations cross-referenced with PostgreSQL primary and custom Series lists | AC-07, AC-09, AC-11 | Persists primary (`watched`) and custom Series lists for User A vs. User B in `TEST_DATABASE_URL`, calls endpoint with mocked TVmaze `fetchFn`, and verifies ranking, contributor roles, and zero cross-user leakage. |
| IT-05 | `POST /api/collaborations/search` handles partial upstream credit failure (`200` with `partialData: true`) and total failure (`502`/`504`) | AC-07, AC-08        | Verifies both graceful degradation and upstream error propagation through `errorMiddleware`.         |

**Integration testing strategy:**
- Run Express app via `createApp({ db, fetchFn })` against isolated PostgreSQL `TEST_DATABASE_URL` (`next_binge_watch_test`) with real `UserRepository`, `SessionRepository`, `UserListRepository`, `ListMembershipRepository`, and `WatchlistRepository` (matching `listRoutes.test.ts` and `catalogRoutes.test.ts`).

### E2E tests

| ID     | Test case name                                                                   | Acceptance criteria | Expected result                                                                                     |
| ------ | -------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| E2E-01 | Unauthenticated visitor redirect from `/collaborations` and Person Profile CTA   | AC-03               | Collaborations nav link is hidden while logged out; visiting `/collaborations?personId=...` or clicking "Explore Collaborations" redirects to `/login` and returns to `/collaborations?personId=...` after sign-in with that person pre-selected. |
| E2E-02 | Full collaboration flow from empty nav entry: search with `custom_list_people` tags, 2–5 bounds, and full/partial cast+crew results | AC-02, AC-04, AC-05, AC-06, AC-07 | User signs in, opens Collaborations from nav, sees custom People list tags on autocomplete suggestions, verifies Search unlocks at 2 people and caps at 5, runs search, and sees full matches ranked above partial matches with contributor roles. |
| E2E-03 | Cross-referenced list badges, list-status filtering (`Not in my lists` / `In my lists`), and quick-adding a series to a list | AC-09, AC-10        | User filters out already-tracked shows, adds an untracked result to `Want to Watch` and a custom Series list via the modal, observes immediate badge and filter-count updates, and confirms persistence across reload. |
| E2E-04 | Bilingual (`en` ↔ `pt-BR`), mobile (`375px`), and keyboard accessibility check   | AC-08, AC-12        | Switching language updates all labels/badges/empty states; combobox works via keyboard; mobile layout renders without horizontal overflow. |

**E2E execution:**
- Add `e2e/people-collaborations.spec.ts` using Playwright with mocked TVmaze responses (or deterministic upstream stubs as configured in `e2e/`) and `e2e/helpers/authHelper.ts` against the isolated `next_binge_watch_test` database.

## Development sequencing

### Build order

1. **Backend contracts, error keys & pure domain logic** (`types/collaboration.ts`, `types/error.ts`, `i18n/enMessages.ts`, `i18n/ptBrMessages.ts`, `collaborationValidation.ts`, `collaborationAggregator.ts` + unit tests): Establishes validated contracts and deterministic ranking/deduplication rules with zero I/O dependencies.
2. **Backend service, routes & app wiring** (`collaborationService.ts`, `collaborationRoutes.ts`, `registerApiRouters.ts` + unit & PostgreSQL integration tests): Delivers both authenticated endpoints ready for frontend integration.
3. **Frontend contracts, API service, i18n & hooks** (`types/collaboration.ts`, `services/collaborationService.ts`, `i18n/collaborationsEn.ts`, `i18n/collaborationsPtBR.ts`, `usePersonSuggestions.ts`, `useCollaborations.ts` + unit tests): Encapsulates all HTTP calls, debouncing, 2–5 selection rules, and derived filtering before building UI.
4. **Frontend UI components, view & navigation entry points** (`components/collaborations/*`, `views/CollaborationsView.tsx`, `App.tsx`, `Header.tsx`, `PersonHeader.tsx`, `PersonProfileView.tsx` + component/view tests): Delivers full accessible, responsive UI and both entry points.
5. **End-to-end Playwright suite & full validation** (`e2e/people-collaborations.spec.ts` + `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` in `backend/` and `frontend/`, and `npx playwright test` in `e2e/`).

### Technical dependencies

- PostgreSQL 18.7 (`backend/compose.yaml`) running with existing migrations applied (`user_lists`, `custom_list_people`, `custom_list_series`, `watchlist_items`, `users`, `sessions`). No new migrations are required.
- TVmaze API reachability in development/production (mocked via `fetchFn` in Vitest and Playwright tests).
- Existing authenticated session infrastructure (`authMiddleware`, `ProtectedRoute`, `AuthContext`).

## Monitoring and observability

- **Health checks:** Existing `GET /health` endpoint continues probing live PostgreSQL connectivity; no new health endpoints are needed.
- **Structured logging (via `backend/src/config/logger.ts`):**
  - `logger.warn('Failed to load collaboration person credits', { personId, creditType, error })` when an individual cast or crew TVmaze call fails during graceful degradation.
  - `logger.info('Completed collaboration search', { userId, selectedCount, resultCount, partialData, failedCount, durationMs })` on successful searches (never logging cookies, tokens, or credentials).
  - Existing `errorMiddleware` automatically logs `4xx` as `warn` and `5xx` as `error` with route and error code.

## Technical considerations

### Key decisions

- **Dedicated `GET /api/collaborations/people` endpoint instead of reusing `GET /api/search?type=person`:** Gives an explicit `country: string | null` contract (instead of overloading generic `subtitle`), enforces `requireAuth` at the route boundary, and applies a server-side suggestion cap (`limit <= 10`) tailored to autocomplete dropdown performance.
- **`POST /api/collaborations/search` with JSON body `{ personIds }` instead of `GET` query params:** Provides clean, structured array validation for 2–5 person IDs, avoids URL parsing ambiguity for repeated/comma-delimited query keys, and avoids browser/proxy query caching of user-specific list badge payloads.
- **Graceful partial degradation (`partialData: true`, `failedPersonIds`):** Aligns with existing `PersonService` resilience so a single flaky TVmaze credit call for 1 of 5 people does not blank out valid collaborations among the remaining 4 people, while total failure still surfaces an explicit upstream error.
- **In-place badge patching after `PUT /api/series/:seriesId/lists`:** Reuses the exact `lists: ListBadgeSummary[]` returned by `updateSeriesLists` to update result cards and filter counts immediately, avoiding unnecessary repeat TVmaze credit fetches.
- **Zero database migrations:** `custom_list_people`, `custom_list_series`, `watchlist_items`, and `user_lists` already store all required user-scoped metadata and indexes; `ListMembershipService` already exposes batch `getPersonBadgesMap` and `getSeriesBadgesMap` queries.
- **No nested links inside combobox options:** `PersonSuggestionOption` renders `custom_list_people` tags as non-interactive styled pill `<span>` badges (reusing `ListIcon` and `LIST_COLOR_STYLES`) rather than `<Link>` elements so keyboard/pointer selection inside `role="option"` stays strictly WCAG-compliant.

### Known risks

- **TVmaze rate limiting (`429`) when searching 5 cold-cached people concurrently:** A cold 5-person search triggers 5 profile calls followed by 10 credit calls. *Mitigation:* `TvmazeHttp` already caches every TVmaze URL for 5 minutes (`TtlCache`), deduplicates concurrent identical requests (`inFlight`), and retries HTTP `429` once with `Retry-After` backoff; additionally, per-call error isolation degrades gracefully to `partialData: true` if a subset of credit calls fails.
- **Large credit payloads for prolific actors/crew:** Some TVmaze people have hundreds of credits, and a person can appear multiple times on the same show (e.g., multiple character names or cast + crew). *Mitigation:* `collaborationAggregator` deduplicates per-person credits per series via normalized `(creditType, role)` keys and runs in linear $O(C)$ time over credits without blocking the event loop; `getSeriesBadgesMap` is called only once with the deduplicated matched `seriesIds`.
- **Stale autocomplete responses arriving out of order:** Rapid typing can cause an earlier slow search to resolve after a later fast search. *Mitigation:* `usePersonSuggestions` debounces by `300 ms` and cancels previous requests with `AbortController`.

### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read in full. Key constraints applied to this specification:
- **Code standards:** Every non-test `.ts`/`.tsx` file stays `<= 100` lines; every function/component stays `<= 30` lines with `<= 3` parameters (grouping related inputs into named objects); zero blank lines inside functions; zero unnecessary comments; extracted named constants (`MIN_COLLABORATION_PEOPLE`, `MAX_COLLABORATION_PEOPLE`, `DEFAULT_SUGGEST_LIMIT`, `SUGGEST_DEBOUNCE_MS`); guard clauses with max nesting depth `<= 3`.
- **JavaScript/TypeScript:** Strict `const` preference, `===`/`!==`, zero `any`, explicit named types, immutable collection operations (`[...items].sort(...)`), and `npm run lint` + `npm run typecheck` validation.
- **Node.js:** Non-blocking `async/await` I/O, centralized `logger`, acyclic module direction (`routes → services → data`, shared contracts in `types/`), and independent `backend/` and `frontend/` `package-lock.json` files (no root `package.json`).
- **Folder structure:** Backend routes/services/types under `backend/src/`; frontend views/components/hooks/services/types under `frontend/src/`; Playwright E2E specs under `e2e/`.
- **Testing:** Automated Vitest tests with `>= 80%` coverage across statements, branches, functions, and lines plus Playwright E2E tests following FIRST and AAA/Given-When-Then.

### Skill compliance

- **`react` (`.agents/skills/react/SKILL.md`):** Applicable to all new and modified frontend files. Enforces small single-responsibility components (`<= 30` lines), explicit props (zero `{...props}` spreading), custom hooks prefixed with `use` (`usePersonSuggestions`, `useCollaborations`), `useEffect` restricted strictly to external synchronization (debounced fetch and URL person hydration — zero `useEffect` for derived filter lists/counts), HTTP access isolated in `frontend/src/services/collaborationService.ts`, full ARIA combobox/listbox/live-region semantics, and Tailwind CSS utility styling.
- No deviations from applicable skills are planned.

### Relevant and dependent files

**Backend**
- [registerApiRouters.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/registerApiRouters.ts) (modified)
- [tvmazeClient.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/data/tvmazeClient.ts) (reused)
- [tvmazeHttp.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/data/tvmazeHttp.ts) (reused)
- [listMembershipService.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/services/listMembershipService.ts) (reused)
- [listMembershipRepository.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/data/listMembershipRepository.ts) (reused)
- [authMiddleware.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/routes/authMiddleware.ts) (reused)
- [errorMiddleware.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/routes/errorMiddleware.ts) (reused)
- [error.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/types/error.ts) (modified)
- [enMessages.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/i18n/enMessages.ts) (modified)
- [ptBrMessages.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/backend/src/i18n/ptBrMessages.ts) (modified)
- `backend/src/types/collaboration.ts` (new)
- `backend/src/services/collaborationValidation.ts` (new)
- `backend/src/services/collaborationAggregator.ts` (new)
- `backend/src/services/collaborationService.ts` (new)
- `backend/src/routes/collaborationRoutes.ts` (new)

**Frontend**
- [App.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/App.tsx) (modified)
- [Header.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/components/layout/Header.tsx) (modified)
- [PersonHeader.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/components/person/PersonHeader.tsx) (modified)
- [PersonProfileView.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/views/PersonProfileView.tsx) (modified)
- [ProtectedRoute.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/components/auth/ProtectedRoute.tsx) (reused)
- [ListMembershipModal.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/components/lists/ListMembershipModal.tsx) (reused)
- [ListMembershipBadges.tsx](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/components/lists/ListMembershipBadges.tsx) (reused)
- [useLists.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/hooks/useLists.ts) (reused)
- [listService.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/services/listService.ts) (reused)
- [personService.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/services/personService.ts) (reused)
- [en.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/i18n/en.ts) (modified)
- [ptBR.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/frontend/src/i18n/ptBR.ts) (modified)
- `frontend/src/types/collaboration.ts` (new)
- `frontend/src/services/collaborationService.ts` (new)
- `frontend/src/hooks/usePersonSuggestions.ts` (new)
- `frontend/src/hooks/useCollaborations.ts` (new)
- `frontend/src/components/collaborations/*` (new)
- `frontend/src/views/CollaborationsView.tsx` (new)
- `frontend/src/i18n/collaborationsEn.ts` & `frontend/src/i18n/collaborationsPtBR.ts` (new)

**E2E**
- `e2e/people-collaborations.spec.ts` (new)
- [authHelper.ts](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/e2e/helpers/authHelper.ts) (reused)
