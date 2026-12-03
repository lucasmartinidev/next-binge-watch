# Technical Specification

## Summary

This specification defines the architecture for **Multi-Person Selection for Collaborations** and the expansion of `MAX_COLLABORATION_PEOPLE` from `5` to `8`, delivering the requirements in [prd.md](prd.md) without requiring any database migrations or new third-party dependencies. On the backend, the existing Collaborations API raises its upper bound to 8 unique person IDs, updates localized validation messages (`en` and `pt-BR`), and introduces a lightweight bounded-concurrency worker pool (`COLLABORATION_UPSTREAM_CONCURRENCY = 4`) inside `CollaborationService` so searching up to 8 uncached people stays within TVmaze's upstream rate limits while preserving TTL caching and graceful `partialData` degradation.

On the frontend, a single reusable selection hook (`useCollaborationSelection`) and a shared sticky toolbar component (`CollaborationSelectionBar`) power an identical opt-in card-by-card selection workflow on both `SeriesProfileView` (unifying Cast and Crew with person-ID deduplication, visible only to authenticated users) and `ListDetailView` (for `custom_list_people` lists, suppressing per-card removal while selecting). Clicking **Explore Collaborations** (enabled at `>= 1` selected person) navigates to `/collaborations?personIds=...` with `location.state.preselectedPeople` for zero-latency rendering, while maintaining full backward compatibility with `?personId=...`, surviving reloads and unauthenticated login redirects via parallel profile hydration, and never auto-executing the collaboration search on arrival.

## System architecture

### Component overview

The feature extends the existing **People Collaborations Explorer** (`prd-people-collaborations`) across independent `backend/` and `frontend/` applications:

#### Backend (Modified & New Modules)
- **`backend/src/services/collaborationValidation.ts` (Modified):** Raises `MAX_COLLABORATION_PEOPLE` from `5` to `8` while preserving `MIN_COLLABORATION_PEOPLE = 2`, positive-integer checks, and duplicate rejection.
- **`backend/src/services/collaborationConcurrency.ts` (New):** Pure, zero-dependency async concurrency limiter (`mapWithConcurrency`) exporting `COLLABORATION_UPSTREAM_CONCURRENCY = 4` to bound concurrent TVmaze HTTP requests per collaboration search.
- **`backend/src/services/collaborationService.ts` (Modified):** Routes `loadSelectedPeople` and flattened `(personId, creditType)` tasks in `loadAllCredits` through `mapWithConcurrency`, keeping in-flight TVmaze requests capped at 4 per search while preserving partial-failure degradation (`partialData`, `failedPersonIds`) and structured completion logs.
- **`backend/src/i18n/enMessages.ts` & `backend/src/i18n/ptBrMessages.ts` (Modified):** Updates `collaborations.maxPeopleExceeded` copy from `5` to `8` in both locales.

#### Frontend (Modified & New Modules)
- **`frontend/src/hooks/collaborationNavigation.ts` (New):** Pure URL/handoff helpers (`parseInitialPersonIds`, `buildCollaborationsHandoffTarget`, `countDistinctSeriesPeople`, `toCollaborationPersonSummary`) supporting `?personIds=1,2,3`, legacy `?personId=1`, deduplication, and capping at `MAX_COLLABORATION_PEOPLE = 8`.
- **`frontend/src/hooks/collaborationHookHelpers.ts` (Modified):** Raises `MAX_COLLABORATION_PEOPLE` from `5` to `8` and generalizes hydration into `useInitialPeopleHydration` to hydrate multiple missing IDs via `Promise.allSettled` against `getPersonProfile`, seeding exclusively from preselected people without triggering a search.
- **`frontend/src/hooks/useCollaborations.ts` (Modified):** Accepts `{ initialPersonIds, initialPeople }`, enforces the `2..8` search bounds (`MIN_COLLABORATION_PEOPLE = 2`, `MAX_COLLABORATION_PEOPLE = 8`), and ensures no automatic search runs upon arrival from selection handoffs.
- **`frontend/src/hooks/useCollaborationSelection.ts` (New):** Reusable selection-mode state hook shared by `SeriesProfileView` and `ListDetailView` managing mode toggle, deduplicated selection (`1..8` for handoff), 8-person cap attempt feedback, and clean cancel/reset.
- **`frontend/src/components/collaborations/CollaborationSelectionBar.tsx` (New):** Reusable selection trigger and sticky active toolbar (`X / 8`, **Cancel**, **Explore Collaborations**, disabled empty-state hint, limit-reached banner, and polite `aria-live` status region) guaranteeing identical UX across both screens.
- **`frontend/src/components/series/PersonCreditCard.tsx`, `CastGrid.tsx`, & `CrewGrid.tsx` (Modified):** Accept optional selection props so Cast and Crew cards switch seamlessly from `<Link>` navigation to accessible `<button aria-pressed>` selection toggles sharing one unified person-ID set.
- **`frontend/src/views/SeriesProfileView.tsx` (Modified):** Mounts `useCollaborationSelection` and renders `CollaborationSelectionBar` directly above `CastGrid` and `CrewGrid` for authenticated users only (`isAuthenticated === true`).
- **`frontend/src/components/lists/PersonListCard.tsx` (Modified):** Accepts optional selection props; in selection mode switches to an accessible selection toggle card matching `PersonCreditCard`'s visual affordance and hides the destructive per-card **Remove** button.
- **`frontend/src/views/ListDetailView.tsx` (Modified):** For `entityType === 'person'` lists (`custom_list_people`), mounts `useCollaborationSelection` and renders `CollaborationSelectionBar` directly below `ListDetailHeader` and above the `PersonListCard` list.
- **`frontend/src/views/CollaborationsView.tsx` (Modified):** Parses `personIds` (and legacy `personId`) plus `location.state` (`preselectedPeople` or legacy `preselectedPerson`) and passes them to `useCollaborations`.
- **`frontend/src/i18n/collaborationsEn.ts` & `frontend/src/i18n/collaborationsPtBR.ts` (Modified):** Updates `5` → `8` references and adds localized strings for selection mode, disabled hints, limit notices, ARIA labels, and multi-person hydration.

#### High-Level Data Flow
```text
[SeriesProfileView (auth only)] ──┐
  Cast + Crew (dedup by personId) │
                                  ├──► useCollaborationSelection (1..8)
[ListDetailView (person list)] ───┘      └─► CollaborationSelectionBar (sticky)
                                               │ click "Explore Collaborations"
                                               ▼
                         navigate('/collaborations?personIds=1,2,3',
                           { state: { preselectedPeople } })
                                               │
            ┌──────────────────────────────────┴──────────────────────────────────┐
            ▼ (unauthenticated deep link)                                         ▼ (authenticated)
   ProtectedRoute → /login (preserves pathname+search)                 CollaborationsView
            │ post-login redirect                                         ├─ seed from location.state (instant)
            └────────────────────────────────────────────────────────────►├─ hydrate missing IDs via GET /api/people/:id
                                                                          ├─ render tray (N / 8), NO auto-search
                                                                          └─ user clicks "Search Collaborations" (2..8)
                                                                               └─► POST /api/collaborations/search
                                                                                     └─► CollaborationService (concurrency=4)
                                                                                           └─► TvmazeClient (TTL cache + retry)
```

## Implementation design

### Primary interfaces

```ts
// backend/src/services/collaborationConcurrency.ts
export const COLLABORATION_UPSTREAM_CONCURRENCY = 4;

export function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]>;
```

```ts
// frontend/src/hooks/collaborationNavigation.ts
export type CollaborationsLocationState = {
  preselectedPerson?: CollaborationPersonSummary;
  preselectedPeople?: CollaborationPersonSummary[];
} | null;

export function parseInitialPersonIds(searchParams: URLSearchParams): number[];
export function buildCollaborationsHandoffTarget(people: CollaborationPersonSummary[]): {
  url: string;
  state: { preselectedPeople: CollaborationPersonSummary[] };
};
export function countDistinctSeriesPeople(cast: CastMember[], crew: CrewMember[] | null): number;
```

```ts
// frontend/src/hooks/useCollaborationSelection.ts
export type CollaborationSelectionState = {
  isSelecting: boolean;
  selectedPeople: CollaborationPersonSummary[];
  selectedCount: number;
  maxPeople: number;
  isAtLimit: boolean;
  limitAttempted: boolean;
  canStart: boolean;
  canExplore: boolean;
  isSelected: (personId: number) => boolean;
  startSelection: () => void;
  cancelSelection: () => void;
  togglePerson: (person: CollaborationPersonSummary) => void;
};

export function useCollaborationSelection(availableCount: number): CollaborationSelectionState;
```

```ts
// frontend/src/components/collaborations/CollaborationSelectionBar.tsx
export type CollaborationSelectionBarProps = {
  selection: CollaborationSelectionState;
  onExplore: () => void;
};
```

### Data models

#### `CollaborationSearchRequest` - updated payload contract for collaboration search

| Field       | Type       | Required | Description                                                                                 |
| ----------- | ---------- | -------- | ------------------------------------------------------------------------------------------- |
| `personIds` | `number[]` | yes      | Array of `2` to `8` distinct positive integer TVmaze person IDs (`MAX_COLLABORATION_PEOPLE = 8`). |

```text
{
  "personIds": [101, 202, 303, 404, 505, 606]
}
```

#### `CollaborationSearchResponse` - unchanged display-ready response envelope

Reuses the existing contract from `tasks/prd-people-collaborations/techspec.md` (`selectedPeople`, `total`, `items`, `partialData`, `failedPersonIds`), now supporting up to 8 entries in `selectedPeople` and `matchCount` up to `totalSelected <= 8`.

> **Partial credit degradation:** If one or more upstream cast/crew credit requests fail (for example due to transient TVmaze errors on one of 8 people), `CollaborationService` returns `200 OK` with `partialData: true` and lists affected IDs in `failedPersonIds`. Only if **all** credit requests fail (`2 * personIds.length`) does the endpoint propagate the upstream error (`502`/`503`/`504`).

```text
{
  "selectedPeople": [
    { "id": 101, "name": "Bryan Cranston", "imageUrl": "https://...", "country": "United States", "tvmazeUrl": "https://..." }
  ],
  "total": 1,
  "items": [],
  "partialData": true,
  "failedPersonIds": [606]
}
```

#### `CollaborationsHandoffQuery` - frontend route query & navigation state contract

| Field                         | Type                           | Required | Description                                                                                                       |
| ----------------------------- | ------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------- |
| `personIds` (query param)     | `string`                       | no       | Comma-separated positive integer IDs (e.g., `101,202,303`); invalid tokens ignored, deduplicated, capped at `8`. |
| `personId` (legacy param)     | `string`                       | no       | Single positive integer ID preserved for backward compatibility with `PersonProfileView`.                         |
| `state.preselectedPeople`     | `CollaborationPersonSummary[]` | no       | In-memory person summaries passed via React Router `location.state` to avoid redundant profile fetches on handoff. |
| `state.preselectedPerson`     | `CollaborationPersonSummary`   | no       | Legacy single-person state preserved for `PersonProfileView`.                                                     |

```text
/collaborations?personIds=101,202,303
state = {
  "preselectedPeople": [
    { "id": 101, "name": "Bryan Cranston", "imageUrl": "https://...", "country": null, "tvmazeUrl": "" },
    { "id": 202, "name": "Aaron Paul", "imageUrl": "https://...", "country": null, "tvmazeUrl": "" },
    { "id": 303, "name": "Vince Gilligan", "imageUrl": "https://...", "country": null, "tvmazeUrl": "" }
  ]
}
```

> **Cast/Crew summary normalization:** `CastMember` and `CrewMember` on `SeriesProfile` do not include `country` or `tvmazeUrl`. When constructing `CollaborationPersonSummary` during handoff from `SeriesProfileView`, `country` is normalized to `null` and `tvmazeUrl` to `""`. `SelectedPeopleTray` displays only `id`, `name`, and `imageUrl`, while `POST /api/collaborations/search` returns canonical `selectedPeople` from the backend; on a browser reload, `useInitialPeopleHydration` fetches full `PersonProfile` data via `GET /api/people/:id`.

#### `AppErrorEnvelope` - updated validation error envelope

| Code               | HTTP  | Meaning                                                                             |
| ------------------ | ----- | ----------------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | `400` | `personIds` has `< 2` items, `> 8` items, duplicates, or non-positive/non-integer values. |
| `UNAUTHORIZED`     | `401` | Caller is not authenticated.                                                        |
| `NOT_FOUND`        | `404` | One of the requested `personIds` does not exist in the catalog.                     |
| `UPSTREAM_*`       | `429`/`502`/`504` | All upstream credit calls failed or catalog rate-limited/timed out.         |

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "You can select at most 8 people per collaboration search."
  }
}
```

### API endpoints

No new HTTP endpoints are introduced. The existing authenticated endpoint `POST /api/collaborations/search` is updated to allow up to 8 people, and `GET /api/people/:id` is reused for URL reload/deep-link hydration.

#### Overview

| Method | Route                       | Description                                                                        |
| ------ | --------------------------- | ---------------------------------------------------------------------------------- |
| `POST` | `/api/collaborations/search`| Finds shared TV series across `2` to `8` distinct people (updated from max `5`).   |
| `GET`  | `/api/people/:id`           | Existing endpoint reused to hydrate preselected IDs when `location.state` is empty.|

---

#### `POST /api/collaborations/search`

Finds TV series where at least 2 of the `2..8` selected people share cast and/or crew credits, cross-referenced against the authenticated user's primary and custom Series lists.

**Request body**

| Parameter   | Type       | Default | Rules                                                                            |
| ----------- | ---------- | ------- | -------------------------------------------------------------------------------- |
| `personIds` | `number[]` | -       | Required. Array of `2` to `8` distinct positive safe integers (`MAX_COLLABORATION_PEOPLE = 8`). |

**Responses**

| Status | Body                          | When                                                                      |
| ------ | ----------------------------- | ------------------------------------------------------------------------- |
| `200`  | `CollaborationSearchResponse` | Valid `2..8` distinct person IDs (including empty `items: []` or `partialData: true`). |
| `400`  | `AppErrorEnvelope`            | Fewer than 2 IDs, more than 8 IDs, duplicate IDs, or invalid ID types.    |
| `401`  | `AppErrorEnvelope`            | Unauthenticated caller.                                                   |
| `404`  | `AppErrorEnvelope`            | Any person ID is not found in TVmaze.                                     |
| `502`  | `AppErrorEnvelope`            | Upstream catalog unreachable for all credit lookups.                      |

**Example - success (6 people)**

```http
POST /api/collaborations/search
Content-Type: application/json
Accept-Language: en
```

```text
{
  "personIds": [101, 202, 303, 404, 505, 606]
}
```

> Returns `200 OK` with `CollaborationSearchResponse` (see Data models), prioritizing `6 of 6` down to `2 of 6` matches.

**Example - validation error (> 8 people)**

```http
POST /api/collaborations/search
Content-Type: application/json
Accept-Language: pt-BR
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Você pode selecionar no máximo 8 pessoas por busca de colaborações."
  }
}
```

---

## Integration points

- **TVmaze Catalog API (via existing `TvmazeClient` / `TvmazeHttp`):**
  - TVmaze enforces a soft limit of 20 requests per 10 seconds per IP. An uncached 8-person search requires up to 8 person lookups plus 16 cast/crew credit lookups (24 requests total).
  - **Mitigation:** `CollaborationService` executes `loadSelectedPeople` and flattened credit fetches through `mapWithConcurrency(..., 4)`, reusing `TvmazeHttp`'s in-flight request deduplication, 5-minute TTL cache, single 429 retry with `Retry-After` backoff, and `partialData` degradation so partial upstream failures never discard valid results.
- **Session Authentication & `ProtectedRoute`:**
  - `SeriesProfileView` checks `useRequireAuthAction().isAuthenticated` to completely hide `CollaborationSelectionBar` for unauthenticated visitors (AC-02).
  - `ListDetailView` and `CollaborationsView` remain wrapped in `ProtectedRoute`, which preserves `${location.pathname}${location.search}` (including `?personIds=1,2,3`) across login redirects (AC-09).
- **Database Persistence:**
  - Zero schema changes and zero migrations required. Existing user-scoped list queries in `ListMembershipService` remain unchanged.

## Testing approach

Follow the testing pyramid and `>= 80%` minimum coverage thresholds across statements, branches, functions, and lines in both `backend/` and `frontend/` (Vitest) plus Playwright E2E coverage in `e2e/`. External network calls (TVmaze) are mocked in unit/integration tests and intercepted via Playwright route stubs where needed in E2E tests.

### Unit tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                           |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| UT-01 | `collaborationValidation` accepts 2 through 8 unique IDs and rejects 1, 9, and duplicate IDs       | AC-01               | `validateCollaborationPersonIds` passes for lengths `2..8` and throws `collaborations.maxPeopleExceeded` for 9 IDs. |
| UT-02 | `mapWithConcurrency` bounds active workers to limit and preserves result order                     | AC-01               | Peak in-flight executions never exceed `4` for 16 tasks and output array matches input ordering.          |
| UT-03 | `CollaborationService` supports 8 people with bounded concurrency and `partialData` degradation    | AC-01               | 8-person search succeeds; single failed credit yields `partialData: true` + `failedPersonIds`; all-fail throws. |
| UT-04 | `parseInitialPersonIds` and `buildCollaborationsHandoffTarget` normalize, deduplicate, and cap at 8| AC-08, AC-09        | Parses `personIds=1,2,2,3..10` to 8 unique IDs; supports legacy `personId=42`; ignores non-numeric tokens.|
| UT-05 | `countDistinctSeriesPeople` deduplicates people across Cast and Crew (including `crew: null`)      | AC-03, AC-05        | Returns unique person count across cast+crew; returns `0` when both are empty or `crew` is `null`.        |
| UT-06 | `useCollaborationSelection` lifecycle: disabled at 0, enables Explore at `>= 1`, caps at 8, cancels| AC-03, AC-04, AC-06 | `canStart` is false at 0; `canExplore` flips true at 1 and false at 0; 9th toggle sets `limitAttempted`; cancel resets state. |
| UT-07 | `CollaborationSelectionBar` renders idle/disabled/active states, counter `X / 8`, limit notice, ARIA| AC-03, AC-04, AC-06, AC-10 | Disabled button + hint when `availableCount === 0`; sticky toolbar with `X / 8`, Cancel, Explore, and `aria-live` updates in `en` & `pt-BR`. |
| UT-08 | `useCollaborations` pre-populates exclusively from `initialPersonIds`/`initialPeople` without auto-search | AC-01, AC-08, AC-09 | Seeds tray with 1 or 3 people, enforces 8-person cap, hydrates missing IDs via `getPersonProfile`, and does not invoke `searchCollaborations` automatically. |

### Integration tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                           |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| IT-01 | `POST /api/collaborations/search` accepts 8 people and returns localized 400 error for 9 people    | AC-01               | Returns `200` for 8 valid IDs and `400` with `en` / `pt-BR` 8-person message for 9 IDs.                   |
| IT-02 | `SeriesProfileView` hides selection controls for visitors and disables start button when 0 people  | AC-02, AC-03        | Unauthenticated render omits button; authenticated render with empty cast/crew shows disabled button.     |
| IT-03 | `SeriesProfileView` unifies Cast & Crew selection with deduplication and navigates to `/collaborations` | AC-04, AC-05, AC-06, AC-08 | Selecting a multi-role person toggles both Cast and Crew cards and counts once; clicking Explore navigates with `?personIds=...` and `preselectedPeople`. |
| IT-04 | `ListDetailView` (`custom_list_people`) provides identical selection mode and suppresses Remove button | AC-03, AC-06, AC-07, AC-08 | Empty people list disables start button; active selection hides card Remove buttons, enforces 8-person cap, and navigates with selected people; series lists do not show selection bar. |
| IT-05 | `CollaborationsView` + `ProtectedRoute` handles 1-person vs multi-person handoff, reload hydration, and login redirect | AC-08, AC-09, AC-10 | 1 person disables Search (`1 / 8`); 3 people enables Search (`3 / 8`) with zero auto-search; deep link redirects unauthenticated user to `/login` and restores `?personIds=...` after login. |

### E2E tests

| ID     | Test case name                                                                                    | Acceptance criteria          | Expected result                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| E2E-01 | Series Profile Cast & Crew selection (with deduplication) handoff to Collaborations (no auto-search) | AC-02, AC-04, AC-05, AC-08 | Visitor sees no button; signed-in user selects across Cast & Crew, navigates to `/collaborations` showing only selected people (`N / 8`), Search enabled with no auto-query, then triggers search successfully. |
| E2E-02 | Custom People List (`custom_list_people`) selection handoff (1 person & multi-person) and Cancel  | AC-03, AC-07, AC-08          | Empty list disables start button; populated list hides Remove during selection; 1-person handoff keeps Search disabled (`1 / 8`); Cancel restores normal navigation and Remove buttons. |
| E2E-03 | 8-person cap enforcement, deep-link reload hydration, and unauthenticated redirect preservation   | AC-01, AC-06, AC-09          | Selecting 8 people shows `8 / 8` and blocks 9th with localized notice; reloading `/collaborations?personIds=...` restores people; visiting URL signed out redirects to Login and returns to restored selection. |
| E2E-04 | Bilingual (`en` / `pt-BR`), keyboard navigation, and mobile (`375px`) responsiveness              | AC-10                        | Full selection workflow works via keyboard (`Tab`/`Enter`/`Space`), displays localized `en`/`pt-BR` copy, and renders without horizontal overflow on `375px` and `1280px`. |

## Development sequencing

### Build order

1. **Backend limit expansion & bounded concurrency:** Update `MAX_COLLABORATION_PEOPLE` to `8`, update `enMessages`/`ptBrMessages`, add `collaborationConcurrency.ts`, wire bounded concurrency into `CollaborationService`, and update backend unit/integration tests (`UT-01`–`UT-03`, `IT-01`).
2. **Frontend collaboration core & multi-person handoff:** Update `MAX_COLLABORATION_PEOPLE` to `8`, add `collaborationNavigation.ts`, update `collaborationHookHelpers.ts`, `useCollaborations.ts`, `CollaborationsView.tsx`, and bilingual i18n dictionaries (`en`/`pt-BR`), plus tests (`UT-04`, `UT-05`, `UT-08`, `IT-05`).
3. **Reusable selection hook & sticky toolbar:** Implement `useCollaborationSelection.ts` and `CollaborationSelectionBar.tsx` with full keyboard/ARIA support and unit tests (`UT-06`, `UT-07`).
4. **Series Profile & Custom People List integrations:** Integrate selection mode into `PersonCreditCard`, `CastGrid`, `CrewGrid`, `SeriesProfileView`, `PersonListCard`, and `ListDetailView`, plus integration tests (`IT-02`, `IT-03`, `IT-04`).
5. **E2E verification & regression validation:** Add Playwright E2E scenarios (`E2E-01`–`E2E-04`) in `e2e/` and run full backend, frontend (`test`, `lint`, `typecheck`, `build`), and E2E suites.

### Technical dependencies

- Existing PostgreSQL 18.7 dev/test containers (`backend/compose.yaml`) for backend integration and Playwright E2E runs.
- Existing People Collaborations Explorer (`prd-people-collaborations`) and Custom Watchlists (`prd-custom-watchlists`) endpoints and UI views.
- Existing TVmaze API proxy/cache (`TvmazeClient` / `TvmazeHttp`) — no external credentials or new infrastructure needed.

## Monitoring and observability

- **Existing Structured Logging:** Reuse `backend/src/config/logger.ts`. `CollaborationService.findCollaborations` already logs `Completed collaboration search` (`info`) with `userId`, `selectedCount` (now `2..8`), `resultCount`, `partialData`, `failedCount`, and `durationMs`, and `safeLoadCredit` logs per-person credit failures at `warn` level.
- **Health Check:** Existing `GET /health` remains unchanged.
- **No Sensitive Data Logged:** Logs contain only internal IDs, counts, and timings—never session tokens or user credentials.

## Technical considerations

### Key decisions

- **URL + `location.state` Dual Handoff (`?personIds=1,2,3` + `preselectedPeople`):**
  - *Rationale:* Combining `location.state.preselectedPeople` with `?personIds=...` delivers instant rendering during in-app navigation (0 extra HTTP calls) while remaining resilient across browser refreshes, shared/bookmarked URLs, and `ProtectedRoute` login redirects (which preserve `pathname + search` but not `state`). Preserving legacy `?personId=` avoids breaking existing Person Profile links or bookmarks.
  - *Rejected alternatives:* `location.state` alone fails AC-09 on reload/login redirect; query-only without state causes unnecessary loading flashes for up to 8 `GET /api/people/:id` calls on every normal transition.
- **Shared `useCollaborationSelection` Hook + `CollaborationSelectionBar` Component:**
  - *Rationale:* Guarantees 100% behavioral, visual, and accessibility parity between `SeriesProfileView` and `ListDetailView` with zero duplicated selection logic and keeps every component within the 30-line / 100-line rules.
  - *Placement:* Rendering the bar immediately above the people list on both screens with `sticky top-16 z-20` when active keeps the `X / 8` counter, **Cancel**, and **Explore Collaborations** always reachable while scrolling long Cast/Crew grids or large Custom People Lists without obscuring mobile bottom navigation or overlapping headers.
- **Bounded Upstream Concurrency (`COLLABORATION_UPSTREAM_CONCURRENCY = 4`):**
  - *Rationale:* Prevents bursting 16–24 simultaneous requests against TVmaze's 20 req/10s rate limit when searching 6–8 uncached people, keeping latency low while dramatically reducing `429` risk.
  - *Rejected alternative:* Unrestricted `Promise.all` risks cascading `429` failures and unnecessary `partialData` degradation on 7–8 person searches.
- **Per-Card Remove Action Suppression in `PersonListCard` During Selection Mode:**
  - *Rationale:* Prevents accidental destructive removals from `custom_list_people` while users click cards to toggle collaboration selection, and makes `PersonListCard` visually and behaviorally consistent with `PersonCreditCard`.

### Known risks

- **TVmaze Cold-Cache Latency for 8 Uncached People:** Searching 8 completely uncached people requires up to 24 upstream HTTP calls; at concurrency 4 with ~200 ms average TVmaze RTT, cold latency is ~1.2 s (well under the 3.5 s p95 target), though slow upstream spikes could trigger `partialData`. *Mitigation:* 5-minute TTL cache, in-flight deduplication, 1 automatic `429` retry, and non-blocking `partialData` banner.
- **Hydrating Up to 8 People on Cold Reload of `/collaborations?personIds=...`:** Browser reload without `location.state` triggers up to 8 `GET /api/people/:id` calls. *Mitigation:* Backend TTL cache serves repeated visits instantly, `AbortController` cancels stale loads on unmount, and `Promise.allSettled` ensures one failed ID does not break the remaining valid people.
- **File & Function Size Limits on Modified Views (`SeriesProfileView.tsx`, `ListDetailView.tsx`, `PersonListCard.tsx`):** Adding selection state directly inline could exceed the 30-line function or 100-line file limits. *Mitigation:* Extract selection state (`useCollaborationSelection`), URL helpers (`collaborationNavigation`), toolbar (`CollaborationSelectionBar`), and small subcomponents (`SelectablePersonCard` / `SelectionCheckboxBadge`) so every file stays `<= 100` lines and every function `<= 30` lines.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule file under `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `tests.md`, `folder-structure.md`) were read in full and govern this specification:
- **Application Separation:** Preserves independent `backend/`, `frontend/`, and `e2e/` directories (no root `package.json`, separate `package-lock.json` files).
- **Code Standards (`code-standards.md`, `javascript-typescript.md`):** Strict `<= 100` lines per `.ts`/`.tsx` file, `<= 30` lines per function/component, `<= 3` parameters (parameter objects for multi-field inputs), zero blank lines inside functions, zero unnecessary comments, `const` by default, strict `===`/`!==`, zero `any`, named constants (`MAX_COLLABORATION_PEOPLE = 8`, `COLLABORATION_UPSTREAM_CONCURRENCY = 4`).
- **Node.js Rules (`node.md`):** Async/await only, non-blocking bounded concurrency, centralized `logger`, strict one-way module flow (`routes → services → data`, no circular dependencies).
- **Testing Rules (`tests.md`):** Vitest unit & integration tests alongside source files (`>= 80%` coverage across statements, branches, functions, and lines), Playwright E2E tests in `e2e/`, FIRST principle, meaningful behavioral assertions.
- **Localization:** All new and updated copy and backend validation errors localized in both `en` and `pt-BR`.

### Skill compliance

- **`.agents/skills/react/SKILL.md` (`$react`):** Applicable to all frontend components, views, and hooks in this specification. Enforces small single-responsibility components (`<= 30` lines), explicit props (zero `{...props}` JSX spreading), `useEffect` restricted strictly to external synchronization (URL hydration only — all selection derived flags like `canStart`, `canExplore`, `isAtLimit` computed during render), service separation (`getPersonProfile` in `services/`), semantic buttons + `aria-pressed`/`aria-live`/`aria-describedby`, and Tailwind CSS utility classes.
- **Other project skills (`create-prd`, `create-techspec`, `create-tasks`, `execute-task`, `execute-qa`, `execute-review`):** Workflow skills; not runtime code rules.

### Relevant and dependent files

#### Backend
- `backend/src/services/collaborationValidation.ts` (modify: `MAX_COLLABORATION_PEOPLE = 8`)
- `backend/src/services/collaborationValidation.test.ts` (modify: update limit tests to 8/9)
- `backend/src/services/collaborationConcurrency.ts` (new: bounded concurrency helper)
- `backend/src/services/collaborationConcurrency.test.ts` (new: concurrency unit tests)
- `backend/src/services/collaborationService.ts` (modify: apply bounded concurrency)
- `backend/src/services/collaborationService.test.ts` (modify: 8-person & concurrency tests)
- `backend/src/routes/collaborationRoutes.test.ts` (modify: 8 accepted / 9 rejected tests)
- `backend/src/i18n/enMessages.ts` (modify: `collaborations.maxPeopleExceeded`)
- `backend/src/i18n/ptBrMessages.ts` (modify: `collaborations.maxPeopleExceeded`)

#### Frontend
- `frontend/src/hooks/collaborationNavigation.ts` (new: URL/state handoff & distinct count helpers)
- `frontend/src/hooks/collaborationNavigation.test.ts` (new: unit tests)
- `frontend/src/hooks/collaborationHookHelpers.ts` (modify: `MAX_COLLABORATION_PEOPLE = 8`, multi-person hydration)
- `frontend/src/hooks/useCollaborations.ts` (modify: accept `initialPersonIds` / `initialPeople`, no auto-search)
- `frontend/src/hooks/useCollaborations.test.tsx` (modify: 8-person cap & multi-person pre-population tests)
- `frontend/src/hooks/useCollaborationSelection.ts` (new: shared selection-mode state hook)
- `frontend/src/hooks/useCollaborationSelection.test.tsx` (new: selection state unit tests)
- `frontend/src/components/collaborations/CollaborationSelectionBar.tsx` (new: shared trigger & sticky selection toolbar)
- `frontend/src/components/collaborations/CollaborationSelectionBar.test.tsx` (new: toolbar unit tests)
- `frontend/src/components/series/PersonCreditCard.tsx` (modify: optional selection toggle mode)
- `frontend/src/components/series/CastGrid.tsx` (modify: forward selection props)
- `frontend/src/components/series/CrewGrid.tsx` (modify: forward selection props)
- `frontend/src/views/SeriesProfileView.tsx` (modify: auth-gated unified Cast & Crew selection)
- `frontend/src/views/SeriesProfileView.test.tsx` (modify: visitor hiding, empty disable, deduplication & handoff tests)
- `frontend/src/components/lists/PersonListCard.tsx` (modify: optional selection toggle mode, suppress Remove button)
- `frontend/src/views/ListDetailView.tsx` (modify: `custom_list_people` selection bar & handoff)
- `frontend/src/views/ListDetailView.test.tsx` (modify: empty disable, selection mode, Remove suppression & handoff tests)
- `frontend/src/views/CollaborationsView.tsx` (modify: parse `personIds` + `preselectedPeople`)
- `frontend/src/views/CollaborationsView.test.tsx` (modify: 8-person cap, 1-person & multi-person handoff, deep-link hydration tests)
- `frontend/src/components/collaborations/PersonSearchCombobox.test.tsx` (modify if referencing 5-person copy)
- `frontend/src/i18n/collaborationsEn.ts` (modify: 8-person copy + selection mode keys)
- `frontend/src/i18n/collaborationsPtBR.ts` (modify: 8-person copy + selection mode keys)

#### E2E
- `e2e/people-collaborations.spec.ts` (modify if referencing 5-person limit)
- `e2e/collaborations-person-selection.spec.ts` (new: `E2E-01`–`E2E-04` full Playwright coverage)
