# Technical Specification

## Summary

This specification defines the implementation of **Delivery 1 (`prd-series-cast-person-list-badges`)**: enriching Series Profile **Cast** and **Crew** entries with the authenticated viewer's custom people list memberships, rendering a compact color-coded summary pill (`[ShortestName]` or `[ShortestName +N]`, 16-character name cap with `...` truncation) with an accessible full-names tooltip on every badged credit card, and extending the Layer 2 PostgreSQL series profile cache (`user_series_profile_cache`) with GIN-indexed `referenced_person_ids` for surgical invalidation whenever personal people-list memberships change.

The design reuses existing batched membership queries (`ListMembershipService.getPersonBadgesMap`), existing list color tokens (`LIST_COLOR_STYLES`), and existing Layer 2 cache invalidation hooks (`PostgresUserCacheInvalidator`) without introducing any extra upstream TVmaze API requests or nested interactive DOM elements.

## System architecture

### Component overview

- **Database migration (`backend/migrations/1765600000000_series-cache-person-ids.ts`) [new]:** Adds `referenced_person_ids integer[] NOT NULL DEFAULT '{}'::integer[]` and a GIN index (`idx_user_series_cache_person_ids`) to `user_series_profile_cache`.
- **Series domain types (`backend/src/types/series.ts`, `frontend/src/types/series.ts`) [modified]:** Extends `CastMember` and `CrewMember` with `lists: ListBadgeSummary[]` (optional on the frontend for backward compatibility).
- **Series mappers (`backend/src/services/seriesMapper.ts`, `backend/src/services/seriesProfileMapper.ts`) [modified]:** Hydrates `lists` on each mapped cast and crew member from a batched `Map<number, ListBadgeSummary[]>`.
- **Series service (`backend/src/services/seriesService.ts`) [modified] + helper (`backend/src/services/seriesPersonIds.ts`) [new]:** Collects distinct person IDs across cast and crew, resolves personal people-list badges in one batched DB call for authenticated viewers, and persists `referencedPersonIds` when upserting `user_series_profile_cache`.
- **Layer 2 cache repository & queries (`backend/src/data/userResponseCacheQueries.ts`, `backend/src/data/userResponseCacheRepository.ts`) [modified]:** Stores `referenced_person_ids` on series cache upsert and extends `deletePersonBadgesForUser(userId, personId)` to also delete affected rows from `user_series_profile_cache` via `@> ARRAY[$2]::integer[]`. Existing `onUserListMetadataChanged(userId)` already executes `deleteAllForUser(userId)`, covering list rename, recolor, and deletion.
- **Frontend badge selection & formatting (`frontend/src/components/series/personListBadgeUtils.ts`) [new]:** Pure helper implementing shortest-name selection (alphabetical/first-match tie-breaker), 16-character truncation (`13` chars + `...`), and `+N` counter formatting.
- **Frontend pill & credit cards (`frontend/src/components/series/PersonListSummaryPill.tsx` [new], `PersonCreditCard.tsx`, `CastGrid.tsx`, `CrewGrid.tsx` [modified]):** Renders a non-interactive colored `<span>` pill with native `title` and localized `aria-label` listing all full list names.
- **Localization (`frontend/src/i18n/en.ts`, `frontend/src/i18n/pt-BR.ts`) [modified]:** Adds bilingual tooltip/accessible label strings.

High-level data flow:

```text
GET /api/series/:id
  -> SeriesService.getSeriesProfileWithCache
       -> HIT-USER: returns cached JSONB SeriesProfile (with cast[].lists & crew[].lists)
       -> MISS: fetches show + crew (L1 cache/TVmaze)
                collects distinct personIds from cast & crew
                if viewerId: ListMembershipService.getPersonBadgesMap(viewerId, personIds) (1 query)
                maps cast/crew with lists -> upserts user_series_profile_cache(referenced_person_ids)
  -> Frontend CastGrid / CrewGrid -> PersonCreditCard -> PersonListSummaryPill
```

## Implementation design

### Primary interfaces

```ts
// backend/src/services/seriesPersonIds.ts
collectSeriesPersonIds(show: TvmazeShow, crew: TvmazeCrewMember[] | null) -> number[]
collectProfilePersonIds(profile: SeriesProfile) -> number[]

// backend/src/data/userResponseCacheRepository.ts
upsertSeriesProfile(input: UpsertSeriesCacheInput) -> Promise<void>
deletePersonBadgesForUser(userId: string, personId: number) -> Promise<number>

// frontend/src/components/series/personListBadgeUtils.ts
selectPrimaryPersonList(lists: ListBadgeSummary[]) -> ListBadgeSummary | null
formatPersonListBadgeName(name: string) -> string
buildPersonListBadgeSummary(lists: ListBadgeSummary[]) -> PersonListBadgeSummary | null
```

### Data models

JSON contracts between backend and frontend remain ready for display; missing optional fields normalize to `null` or `[]` per project conventions.

#### `CastMember` - cast entry in `SeriesProfile`

| Field           | Type                 | Required | Description                                                          |
| --------------- | -------------------- | -------- | -------------------------------------------------------------------- |
| `personId`      | `number`             | yes      | TVmaze person identifier                                             |
| `name`          | `string`             | yes      | Person full name                                                     |
| `imageUrl`      | `string \| null`     | yes      | Person portrait URL or `null`                                        |
| `characterName` | `string`             | yes      | Character portrayed in the series                                    |
| `lists`         | `ListBadgeSummary[]` | yes      | Viewer's custom people lists containing this person (`[]` if none/anon) |

```text
{
  "personId": 14245,
  "name": "Bryan Cranston",
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
  "characterName": "Walter White",
  "lists": [
    {
      "id": "list-uuid-1",
      "name": "Comediantes",
      "icon": "star",
      "color": "amber",
      "isSystem": false,
      "systemKey": null
    },
    {
      "id": "list-uuid-2",
      "name": "Favoritos Americanos",
      "icon": "heart",
      "color": "pink",
      "isSystem": false,
      "systemKey": null
    }
  ]
}
```

#### `CrewMember` - crew entry in `SeriesProfile`

| Field      | Type                 | Required | Description                                                          |
| ---------- | -------------------- | -------- | -------------------------------------------------------------------- |
| `personId` | `number`             | yes      | TVmaze person identifier                                             |
| `name`     | `string`             | yes      | Person full name                                                     |
| `imageUrl` | `string \| null`     | yes      | Person portrait URL or `null`                                        |
| `role`     | `string`             | yes      | Crew role (e.g., `Creator`, `Executive Producer`)                    |
| `lists`    | `ListBadgeSummary[]` | yes      | Viewer's custom people lists containing this person (`[]` if none/anon) |

```text
{
  "personId": 29873,
  "name": "Vince Gilligan",
  "imageUrl": null,
  "role": "Creator",
  "lists": []
}
```

> **Unauthenticated requests:** When `req.auth` is absent, `cast[].lists` and `crew[].lists` are always returned as `[]` without querying `custom_list_people`.

#### `PersonListBadgeSummary` - frontend display projection

| Field            | Type               | Required | Description                                                 |
| ---------------- | ------------------ | -------- | ----------------------------------------------------------- |
| `primary`        | `ListBadgeSummary` | yes      | Selected shortest-name list (first match on equal length)   |
| `displayName`    | `string`           | yes      | Formatted name (`<= 16` chars, `13` chars + `...` when > 16) |
| `remainderCount` | `number`           | yes      | `lists.length - 1` (`0` when single list)                   |
| `pillText`       | `string`           | yes      | `displayName` or `${displayName} +${remainderCount}`        |
| `allNames`       | `string`           | yes      | Comma-separated full names of all lists in deterministic order |

```text
{
  "primary": { "id": "list-uuid-2", "name": "Favoritos Americanos", "icon": "heart", "color": "pink", "isSystem": false, "systemKey": null },
  "displayName": "Favoritos Ame...",
  "remainderCount": 1,
  "pillText": "Favoritos Ame... +1",
  "allNames": "Favoritos Americanos, Grandes Atores de Drama"
}
```

#### Database schema delta - `user_series_profile_cache`

| Column                  | Type        | Required | Default           | Index                                         |
| ----------------------- | ----------- | -------- | ----------------- | --------------------------------------------- |
| `referenced_person_ids` | `integer[]` | yes      | `'{}'::integer[]` | `idx_user_series_cache_person_ids` (`GIN`)    |

```text
ALTER TABLE user_series_profile_cache
  ADD COLUMN referenced_person_ids integer[] NOT NULL DEFAULT '{}'::integer[];
CREATE INDEX idx_user_series_cache_person_ids
  ON user_series_profile_cache USING gin (referenced_person_ids);
```

### API endpoints

#### Overview

| Method | Route            | Description                                                                   |
| ------ | ---------------- | ----------------------------------------------------------------------------- |
| `GET`  | `/api/series/:id` | Existing Series Profile endpoint; `cast[]` and `crew[]` now include `lists[]` |

---

#### `GET /api/series/:id`

Returns the series profile with `cast[].lists` and `crew[].lists` populated for authenticated users and empty (`[]`) for anonymous visitors. No new query parameters, error codes, or breaking changes are introduced.

**Responses**

| Status | Body            | When                                          |
| ------ | --------------- | --------------------------------------------- |
| `200`  | `SeriesProfile` | Series found; `cast`/`crew` include `lists[]` |
| `404`  | `ErrorResponse` | Series ID does not exist in TVmaze            |

**Example - authenticated response fragment**

```http
GET /api/series/169
```

```text
{
  "id": 169,
  "name": "Breaking Bad",
  "cast": [
    {
      "personId": 14245,
      "name": "Bryan Cranston",
      "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/195/488839.jpg",
      "characterName": "Walter White",
      "lists": [
        { "id": "u1", "name": "Emmy", "icon": "trophy", "color": "amber", "isSystem": false, "systemKey": null },
        { "id": "u2", "name": "Comediantes", "icon": "star", "color": "cyan", "isSystem": false, "systemKey": null }
      ]
    }
  ],
  "crew": [
    {
      "personId": 29873,
      "name": "Vince Gilligan",
      "imageUrl": null,
      "role": "Creator",
      "lists": []
    }
  ]
}
```

> Existing `X-Cache` semantics (`HIT-USER`, `HIT-CATALOG`, `MISS`, `STALE`) remain unchanged. Updating any person's custom lists invalidates only `user_series_profile_cache` rows for that user whose `referenced_person_ids` array contains `personId`.

---

## Integration points

- **Existing `ListMembershipService.getPersonBadgesMap(userId, personIds)`:** Executes a single SQL query (`queryPersonMemberships`, already ordered `ORDER BY ul.name ASC`) across all distinct cast and crew person IDs.
- **Existing `PostgresUserCacheInvalidator`:** `onPersonListMembershipChanged` delegates to `UserResponseCacheRepository.deletePersonBadgesForUser`, which now invalidates `user_person_profile_cache`, `user_search_response_cache`, and `user_series_profile_cache` in parallel. `onUserListMetadataChanged` already deletes all three user cache tables for that user.

## Testing approach

Target coverage: `>= 80%` statements, branches, functions, and lines across backend and frontend (`AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                | Acceptance criteria | Expected result                                                                                     |
| ----- | ----------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `selectPrimaryPersonList` picks shortest name and breaks ties by first match  | AC-02, AC-03        | Returns `Emmy` over longer names; returns `Drama` over `Humor` (both 5 chars)                       |
| UT-02 | `formatPersonListBadgeName` caps at 16 chars (`13` + `...`)                   | AC-04               | `Favoritos Americanos` -> `Favoritos Ame...`; 16-char name remains untruncated                      |
| UT-03 | `buildPersonListBadgeSummary` formats single vs multiple lists & comma tooltip | AC-01, AC-02, AC-06 | 1 list -> `[Drama]`; 4 lists -> `[Emmy +3]`; `allNames` lists all full names                        |
| UT-04 | `SeriesService` hydrates cast and crew `lists` in a single batched lookup     | AC-01, AC-05, AC-08 | Calls `getPersonBadgesMap` once with deduplicated cast+crew IDs; skips call when unauthenticated    |
| UT-05 | `PersonCreditCard` / `CastGrid` / `CrewGrid` render pill, tooltip, and link   | AC-01, AC-05, AC-06 | Renders colored non-interactive `<span>` pill with tooltip/aria-label; works in selection mode too  |
| UT-06 | Migration `1765600000000_series-cache-person-ids` `up` and `down`             | AC-07               | Adds `referenced_person_ids` column + GIN index on `up` and cleanly drops them on `down`            |

### Integration tests

| ID    | Test case name                                                                       | Acceptance criteria | Expected result                                                                                    |
| ----- | ------------------------------------------------------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------- |
| IT-01 | `GET /api/series/:id` returns hydrated `cast[].lists` and `crew[].lists` for user    | AC-01, AC-05, AC-08 | Authenticated user receives their own people lists; unauthenticated and other users receive `[]`   |
| IT-02 | Person list membership mutation surgically invalidates `user_series_profile_cache`   | AC-07               | Adding/removing a cast or crew person invalidates only that user's matching series cache rows      |
| IT-03 | Renaming, recoloring, or deleting a custom people list refreshes cached series profile | AC-07             | Next `GET /api/series/:id` returns `HIT-CATALOG` with updated pill name/color or empty `lists`     |

### E2E tests

| ID     | Test case name                                                                    | Acceptance criteria          | Expected result                                                                                   |
| ------ | --------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------- |
| E2E-01 | Series profile displays shortest-name `+N` and truncated pills on cast and crew   | AC-01, AC-02, AC-04, AC-05, AC-06, AC-07 | User adds cast/crew to multiple lists, verifies `[Name +N]`, truncation, tooltip, and live refresh after rename/removal |

## Development sequencing

### Build order

1. **Migration & Layer 2 cache invalidation:** Add `1765600000000_series-cache-person-ids.ts`, update `userResponseCacheQueries.ts` and `userResponseCacheRepository.ts`, and verify migration + repository tests.
2. **Backend Series Profile hydration:** Update `types/series.ts`, `seriesPersonIds.ts`, `seriesMapper.ts`, `seriesProfileMapper.ts`, and `seriesService.ts` with unit and integration tests.
3. **Frontend badge utilities, pill component & grids:** Implement `personListBadgeUtils.ts`, `PersonListSummaryPill.tsx`, update `PersonCreditCard.tsx`, `CastGrid.tsx`, `CrewGrid.tsx`, types, and i18n (`en` + `pt-BR`) with component tests.
4. **End-to-end verification:** Add Playwright E2E spec validating cast/crew badges, truncation, tooltips, and cache refresh.

### Technical dependencies

- PostgreSQL 18.7 (`next_binge_watch` and `next_binge_watch_test`) running via `backend/compose.yaml` for migration and integration tests.
- Existing `custom_list_people`, `user_lists`, and `user_series_profile_cache` tables.

## Monitoring and observability

- Reuse existing structured `logger.info('User response cache invalidated', { scope: 'person_membership', userId, personId, deletedCount })` in `PostgresUserCacheInvalidator`; `deletedCount` now includes invalidated `user_series_profile_cache` rows as well.
- No new PII or sensitive fields are logged.

## Technical considerations

### Key decisions

- **GIN-indexed `referenced_person_ids` on `user_series_profile_cache` vs flushing all series cache on person edit:** Storing `referenced_person_ids` mirrors the proven pattern already used on `user_search_response_cache` and `user_person_profile_cache`, keeping invalidation surgical and preserving cache hit ratios for unrelated series.
- **Pure frontend selection/truncation utility instead of pre-formatted strings from backend:** Returning raw `ListBadgeSummary[]` keeps the API contract reusable and locale-agnostic while letting the frontend format `[Name +N]`, color tokens, and localized tooltips deterministically.
- **Non-interactive `<span>` pill inside `PersonCreditCard`:** Avoids invalid nested interactive HTML (`<a>` or `<button>` inside `<Link>`/`<button>`), preserving keyboard accessibility and collaboration selection mode.

### Known risks

- **Pre-existing cached rows created before migration:** Existing rows in `user_series_profile_cache` will have `referenced_person_ids = '{}'` (and old payloads without `cast[].lists`). Mitigation: migration `up()` can safely `TRUNCATE TABLE user_series_profile_cache` (ephemeral cache table) so the first request after deploy populates fresh payloads with `lists` and `referenced_person_ids`.
- **Trailing whitespace before ellipsis on 13-character slice:** e.g. a name whose 13th character is a space. Mitigation: apply `.slice(0, 13).trimEnd() + '...'` so the result is always clean and `<= 16` characters.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rule files in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and applied:
- Every new/modified `.ts`/`.tsx` file stays `<= 100` lines; functions `<= 30` lines; `<= 3` parameters; zero comments, zero blank lines inside functions, zero `any`, named constants for limits (`16`, `13`).
- Backend schema change delivered via reversible `node-pg-migrate` TypeScript migration in `backend/migrations/`.
- Tests follow FIRST principles and `>= 80%` coverage thresholds in `backend/` and `frontend/`, with Playwright E2E in `e2e/`.

### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Applies to all frontend components (`PersonListSummaryPill.tsx`, `PersonCreditCard.tsx`, `CastGrid.tsx`, `CrewGrid.tsx`), accessibility semantics, Tailwind tokens, and frontend unit tests.

### Relevant and dependent files

- `backend/migrations/1765600000000_series-cache-person-ids.ts` (new)
- `backend/src/types/series.ts`
- `backend/src/services/seriesPersonIds.ts` (new)
- `backend/src/services/seriesMapper.ts`
- `backend/src/services/seriesProfileMapper.ts`
- `backend/src/services/seriesService.ts`
- `backend/src/data/userResponseCacheQueries.ts`
- `backend/src/data/userResponseCacheRepository.ts`
- `frontend/src/types/series.ts`
- `frontend/src/components/series/personListBadgeUtils.ts` (new)
- `frontend/src/components/series/PersonListSummaryPill.tsx` (new)
- `frontend/src/components/series/PersonCreditCard.tsx`
- `frontend/src/components/series/CastGrid.tsx`
- `frontend/src/components/series/CrewGrid.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
- `e2e/series-cast-person-list-badges.spec.ts` (new)
