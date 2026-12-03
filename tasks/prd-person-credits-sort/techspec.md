# Technical Specification

## Summary

This specification defines the backend architecture for sorting both `castCredits` and `crewCredits` returned by `PersonService.getPersonProfile` in descending order of series premiere recency, as defined in [prd.md](prd.md). Rather than embedding date parsing and comparator logic directly into `backend/src/services/personService.ts` (which is currently 91 lines and constrained to ≤ 100 lines per project standards), the solution introduces a small, pure helper module (`backend/src/services/personCreditSort.ts`) that normalizes TVmaze `show.premiered` values and performs a stable descending sort.

`PersonService` delegates `premieredYear` extraction and credit ordering to this module during cast and crew mapping, before `attachSeriesBadges` runs. The public `PersonProfile` and `PersonSeriesCredit` JSON contracts, HTTP routes, database schema, upstream TVmaze request count, and frontend rendering logic remain completely unchanged.

## System architecture

### Component overview

- **`backend/src/services/personCreditSort.ts` (new):** Pure domain helper responsible for validating and normalizing upstream `show.premiered` strings (`YYYY-MM-DD` or `YYYY`), extracting `premieredYear` (`string | null`), and stably sorting credit entries in descending recency order with undated/invalid entries placed at the end.
- **`backend/src/services/personService.ts` (modified):** Uses `extractPremieredYear` in `buildCredit` and passes mapped cast and crew entries through `sortPersonCredits` inside `mapCastCredits` and `mapCrewCredits`. Existing badge hydration (`loadBadges`, `attachSeriesBadges`) and partial-failure degradation (`safeLoadCastCredits`, `safeLoadCrewCredits`, `partialData`) remain unchanged.
- **`backend/src/routes/personRoutes.ts` (unchanged):** Exposes `GET /api/people/:id` and delegates directly to `personService.getPersonProfile(id, locale, userId)`.
- **`frontend/src/views/PersonProfileView.tsx` (unchanged consumer):** Renders `profile.castCredits` and `profile.crewCredits` in the order returned by the backend.

**High-level data flow:**

1. `GET /api/people/:id` invokes `PersonService.getPersonProfile(id, locale, userId)`.
2. `TvmazeClient` fetches person metadata, `castcredits` (`embed=show`), and `crewcredits` (`embed=show`) concurrently.
3. `mapCastCredits` and `mapCrewCredits` build `PersonSeriesCredit` objects (normalizing `premieredYear` via `extractPremieredYear`) paired with each show's raw `premiered` value, then call `sortPersonCredits`.
4. `loadBadges` and `attachSeriesBadges` hydrate user list badges onto the sorted credit arrays while preserving their order.
5. `PersonService` returns the `PersonProfile` JSON payload to `personRoutes`.

## Implementation design

### Primary interfaces

```ts
export type CreditSortInput = {
  credit: PersonSeriesCredit;
  premiered?: string | null;
};

export function extractPremieredYear(premiered?: string | null): string | null;

export function sortPersonCredits(entries: ReadonlyArray<CreditSortInput>): PersonSeriesCredit[];
```

```ts
export class PersonService {
  getPersonProfile(id: number, locale?: Locale, userId?: string): Promise<PersonProfile>;
}
```

**Sorting rules implemented by `sortPersonCredits`:**

1. Parse each entry's `premiered` string:
   - Accepts valid `YYYY-MM-DD` (4-digit year, valid calendar month `01`–`12` and valid day for that month/year) or valid year-only `YYYY` (4-digit year).
   - Treats `null`, `undefined`, empty strings, and malformed/non-calendar strings as undated (`null`).
2. Compare two entries `(a, b)`:
   - Dated entries always precede undated entries.
   - Higher 4-digit year precedes lower 4-digit year (e.g., `2026` before `2025`).
   - Within the same year, full `YYYY-MM-DD` dates compare lexicographically descending (e.g., `2026-09-15` before `2026-02-10`), and a full date precedes a year-only `YYYY` entry of the same year.
   - Equal sort keys (including two identical full dates, two year-only entries of the same year, or two undated entries) return `0`, preserving the original upstream order via ES2019+ stable `Array.prototype.sort` on a copied array.

### Data models

The backend-to-UI JSON contracts remain unchanged. Missing or invalid upstream `premiered` values are normalized to `null` for `premieredYear`.

#### `PersonSeriesCredit` - single cast or crew credit item

| Field           | Type                 | Required | Description                                                                   |
| --------------- | -------------------- | -------- | ----------------------------------------------------------------------------- |
| `seriesId`      | `number`             | yes      | TVmaze show identifier                                                        |
| `seriesName`    | `string`             | yes      | Series display title                                                          |
| `imageUrl`      | `string \| null`     | yes      | Medium or original poster URL, or `null`                                      |
| `premieredYear` | `string \| null`     | yes      | Valid 4-digit premiere year (`"YYYY"`), or `null` when missing or invalid     |
| `role`          | `string`             | yes      | Character name (for `cast`) or crew role type (for `crew`)                    |
| `creditType`    | `'cast' \| 'crew'`   | yes      | Credit category                                                               |
| `lists`         | `ListBadgeSummary[]` | yes      | Authenticated user's list badges for the series (`[]` for anonymous requests) |

```text
{
  "seriesId": 501,
  "seriesName": "New Horizon",
  "imageUrl": "https://static.tvmaze.com/uploads/images/medium_portrait/501.jpg",
  "premieredYear": "2026",
  "role": "Lead Detective",
  "creditType": "cast",
  "lists": []
}
```

#### `PersonProfile` - aggregate person profile response

| Field         | Type                           | Required | Description                                                                 |
| ------------- | ------------------------------ | -------- | --------------------------------------------------------------------------- |
| `id`          | `number`                       | yes      | TVmaze person identifier                                                    |
| `name`        | `string`                       | yes      | Person full name                                                            |
| `imageUrl`    | `string \| null`               | yes      | Original or medium portrait URL, or `null`                                  |
| `country`     | `string \| null`               | yes      | Country name, or `null`                                                     |
| `birthday`    | `string \| null`               | yes      | ISO birth date, or `null`                                                   |
| `deathday`    | `string \| null`               | yes      | ISO death date, or `null`                                                   |
| `gender`      | `string \| null`               | yes      | Gender label, or `null`                                                     |
| `tvmazeUrl`   | `string`                       | yes      | Canonical TVmaze profile URL                                                |
| `lists`       | `ListBadgeSummary[]`           | yes      | Authenticated user's list badges for the person (`[]` when anonymous)       |
| `castCredits` | `PersonSeriesCredit[] \| null` | yes      | Cast credits sorted by descending premiere recency, or `null` on failure    |
| `crewCredits` | `PersonSeriesCredit[] \| null` | yes      | Crew credits sorted by descending premiere recency, or `null` on failure    |
| `partialData` | `boolean`                      | yes      | `true` when either cast or crew upstream credit retrieval failed            |

```text
{
  "id": 14229,
  "name": "Bryan Cranston",
  "imageUrl": "https://static.tvmaze.com/uploads/images/original_untouched/14229.jpg",
  "country": "United States",
  "birthday": "1956-03-07",
  "deathday": null,
  "gender": "Male",
  "tvmazeUrl": "https://www.tvmaze.com/people/14229/bryan-cranston",
  "lists": [],
  "castCredits": [
    {
      "seriesId": 501,
      "seriesName": "New Horizon",
      "imageUrl": null,
      "premieredYear": "2026",
      "role": "Lead",
      "creditType": "cast",
      "lists": []
    },
    {
      "seriesId": 169,
      "seriesName": "Breaking Bad",
      "imageUrl": null,
      "premieredYear": "2008",
      "role": "Walter White",
      "creditType": "cast",
      "lists": []
    }
  ],
  "crewCredits": [],
  "partialData": false
}
```

> **Partial degradation:** When either TVmaze `castcredits` or `crewcredits` fails, the failed field is `null`, `partialData` is `true`, and the surviving credit array is still sorted by descending premiere recency.

```text
{
  "castCredits": [
    {
      "seriesId": 501,
      "seriesName": "New Horizon",
      "imageUrl": null,
      "premieredYear": "2026",
      "role": "Lead",
      "creditType": "cast",
      "lists": []
    }
  ],
  "crewCredits": null,
  "partialData": true
}
```

#### `ErrorEnvelope` - error envelope (unchanged)

| Code              | HTTP | Meaning                                     |
| ----------------- | ---- | ------------------------------------------- |
| `INVALID_REQUEST` | 400  | Path parameter `:id` is not a positive int  |
| `NOT_FOUND`       | 404  | Person does not exist in TVmaze             |
| `UPSTREAM_ERROR`  | 502  | TVmaze failed while fetching person profile |

```text
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Person not found."
  }
}
```

#### TVmaze to contract mapping

| Source (TVmaze `TvmazeShow`) | Destination (`PersonSeriesCredit` / sort key)                              |
| ---------------------------- | -------------------------------------------------------------------------- |
| `show.premiered`             | `premieredYear` (`"YYYY"` or `null`) + internal descending recency sort key |

### API endpoints

#### Overview

| Method | Route             | Description                                                                        |
| ------ | ----------------- | ---------------------------------------------------------------------------------- |
| `GET`  | `/api/people/:id` | Returns a person's profile with `castCredits` and `crewCredits` sorted by recency. |

---

#### `GET /api/people/:id`

Returns person metadata, optional authenticated list badges, and recency-ordered `castCredits` and `crewCredits`.

**Query parameters**

| Parameter | Type   | Default | Rules                                      |
| --------- | ------ | ------- | ------------------------------------------ |
| `lang`    | `enum` | `en`    | Optional locale (`en` or `pt-BR`) for i18n |

**Responses**

| Status | Body            | When                                         |
| ------ | --------------- | -------------------------------------------- |
| `200`  | `PersonProfile` | Person found (full or partial credit data)   |
| `400`  | `ErrorEnvelope` | `:id` is not a positive integer              |
| `404`  | `ErrorEnvelope` | Person not found in TVmaze                   |
| `502`  | `ErrorEnvelope` | Upstream TVmaze error on primary person call |

**Example - success**

```http
GET /api/people/14229?lang=en
```

See `PersonProfile` example under **Data models** above.

**Example - partial degradation (crew credits upstream failure)**

```http
GET /api/people/14229?lang=en
```

See **Partial degradation** example under **Data models** above.

> Frontend consumers (`PersonProfileView`) render `castCredits` and `crewCredits` directly in the order received from this endpoint; no frontend code changes are required.

**Example - not found**

```http
GET /api/people/999999?lang=en
```

```text
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Person not found."
  }
}
```

---

## Integration points

- **TVmaze REST API (via `TvmazeClient`):** Consumes existing `/people/:id`, `/people/:id/castcredits?embed=show`, and `/people/:id/crewcredits?embed=show` endpoints. No new upstream calls, query parameters, or timeout changes are introduced.
- **PostgreSQL list membership (via `ListMembershipService`):** Existing optional authenticated badge hydration operates identically on the sorted credit lists.
- **Error-handling strategy:** Unchanged (`safeLoadCastCredits` and `safeLoadCrewCredits` isolate credit endpoint failures and log warnings via `logger.warn`).

## Testing approach

Target coverage: ≥ 80% statements, branches, functions, and lines across `backend/` (per `AGENTS.md` and `.agents/rules/tests.md`).

### Unit tests

| ID    | Test case name                                                                    | Acceptance criteria | Expected result                                                                                     |
| ----- | --------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `sortPersonCredits` sorts credits by descending `premieredYear`                   | AC-01, AC-02        | Input `[2017, 2026, 2018, 2025, 2026, 2022]` returns `[2026, 2026, 2025, 2022, 2018, 2017]`         |
| UT-02 | `sortPersonCredits` breaks same-year ties by full `premiered` date descending     | AC-03               | `2026-09-15` precedes `2026-02-10`, which precedes year-only `2026`                                 |
| UT-03 | `sortPersonCredits` preserves original order for identical dates                  | AC-04               | Credits with identical `premiered` (`2026-05-01`) keep their original relative order                |
| UT-04 | `sortPersonCredits` places `null`, empty, and invalid `premiered` values last     | AC-05               | Dated credits appear first descending; `null`, `""`, `"TBD"`, `"2026-13-45"` appear last in order   |
| UT-05 | `extractPremieredYear` validates `YYYY-MM-DD` and `YYYY` and rejects invalid text | AC-05               | Returns `"2026"` for `"2026-09-15"` and `"2026"`; returns `null` for `null`, `""`, `"2026-02-30"`   |
| UT-06 | `PersonService.getPersonProfile` sorts both `castCredits` and `crewCredits`       | AC-01, AC-02, AC-03 | Both arrays return in descending recency order with full-date tie-breaking and undated items last   |
| UT-07 | `PersonService.getPersonProfile` preserves partial degradation when one list fails| AC-06               | Failed credit list is `null`, `partialData` is `true`, and surviving credit list is sorted          |
| UT-08 | `PersonService.getPersonProfile` retains accurate `lists` badges after sorting    | AC-07               | Authenticated request attaches each series' watchlist badges to the right sorted credit item        |

**Unit testing strategy:**

- Test `backend/src/services/personCreditSort.ts` purely with no mocks (`personCreditSort.test.ts`).
- Test `PersonService` (`personService.test.ts`) mocking only `TvmazeClient` and repository/service boundaries as in the existing suite; verify immutability of input arrays and full branch coverage.

### Integration tests

| ID    | Test case name                                                                              | Acceptance criteria        | Expected result                                                                                      |
| ----- | ------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- |
| IT-01 | `GET /api/people/:id` returns recency-sorted `castCredits` and `crewCredits` with badges    | AC-01, AC-02, AC-03, AC-05, AC-07 | HTTP 200 payload has both arrays ordered descending by premiere date, undated last, and DB badges intact |

**Integration testing details:**

- Extend `backend/src/routes/catalogRoutes.test.ts` using `supertest`, `createApp`, `openTestDatabase` (PostgreSQL `TEST_DATABASE_URL`), and a mocked `fetchFn` returning out-of-order cast and crew credits (including same-year tie-breaker and `null` premiere date).

### E2E tests

Not applicable. This feature is a pure backend ordering change with zero UI or API contract changes; existing Playwright E2E tests (`e2e/people-collaborations.spec.ts` and `e2e/collaborations-person-selection.spec.ts`) remain valid and require no new E2E specs.

## Development sequencing

### Build order

1. **Create `backend/src/services/personCreditSort.ts` and `personCreditSort.test.ts`:** Implement and verify `extractPremieredYear` and `sortPersonCredits` in isolation first, ensuring all date parsing, tie-breaking, and stability rules are covered.
2. **Integrate into `backend/src/services/personService.ts` and update `personService.test.ts`:** Wire `extractPremieredYear` and `sortPersonCredits` into `buildCredit`, `mapCastCredits`, and `mapCrewCredits`, and verify `PersonService.getPersonProfile` behavior (both credit types, partial degradation, and badge hydration).
3. **Extend HTTP integration test in `backend/src/routes/catalogRoutes.test.ts`:** Verify end-to-end backend HTTP behavior for `GET /api/people/:id` against PostgreSQL.
4. **Run full backend validation (`npm test` and `npm run build`):** Confirm ≥ 80% coverage, zero TypeScript errors, and all existing tests passing.

### Technical dependencies

- Local PostgreSQL 18.7 (`cd backend && npm run db:up`) for running `catalogRoutes.test.ts` integration tests.
- No new npm packages, environment variables, or database migrations required.

## Monitoring and observability

- **Health checks:** Existing `GET /health` endpoint remains unchanged.
- **Logging:** Existing `logger.warn('Failed to load person cast credits', ...)` and `logger.warn('Failed to load person crew credits', ...)` in `PersonService` remain unchanged. Sorting is a pure in-memory operation and does not emit noisy per-request logs.

## Technical considerations

### Key decisions

- **Dedicated helper module (`personCreditSort.ts`):** Extracted from `personService.ts` to keep every file ≤ 100 lines and every function ≤ 30 lines while enabling isolated, fast unit testing of date validation and sorting edge cases.
- **Sort before `attachSeriesBadges`, using raw `show.premiered`:** `PersonSeriesCredit` only exposes `premieredYear` (`YYYY`), whereas tie-breaking requires the full `show.premiered` (`YYYY-MM-DD`). Sorting during mapping avoids expanding the public API contract (`PersonSeriesCredit`) with an unwanted `premiered` field.
- **Strict calendar validation for `YYYY-MM-DD` and support for `YYYY`:** Prevents malformed strings (e.g. `"TBD"`, `""`, `"2026-13-45"`) from producing nonsensical `premieredYear` strings or misplacing entries ahead of valid dates; valid year-only strings (`"2026"`) remain supported and sort beneath full dates of the same year.
- **Non-mutating stable sort:** Copying the input array before calling `Array.prototype.sort` avoids mutating caller-owned arrays and guarantees stable tie ordering on Node.js (V8).

### Known risks

- **Upstream date format anomalies:** TVmaze occasionally omits `premiered` or provides non-standard values for unreleased shows. Mitigated by validating `YYYY` / `YYYY-MM-DD` strictly and gracefully falling back to `null` (placed at the end of the list) without throwing.
- **File size limit in `personService.ts`:** Currently at 91 lines; keeping the sorting logic in `personCreditSort.ts` ensures `personService.ts` stays well under the 100-line ceiling.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `tests.md`, `folder-structure.md`) were reviewed and applied:

- **Code standards (`code-standards.md`):** Every production file ≤ 100 lines, every function ≤ 30 lines, ≤ 3 parameters per function, no comments in code, no blank lines inside functions, camelCase file names under `backend/src/services/`.
- **TypeScript (`javascript-typescript.md`):** Strict TypeScript types, `const` by default, strict equality (`===`), no `any`, clean named helpers.
- **Node.js (`node.md`):** Synchronous pure in-memory sort with O(n log n) complexity (< 1 ms for typical credit lists), zero event-loop blocking, no new external dependencies.
- **Testing (`tests.md`):** FIRST-compliant unit and integration tests in `backend/src/`, mocking only external boundaries (`TvmazeClient` / `fetch`), maintaining ≥ 80% coverage.
- **Folder structure (`folder-structure.md`):** Service helper and co-located test placed in `backend/src/services/`; route integration test updated in `backend/src/routes/catalogRoutes.test.ts`.

### Skill compliance

No frontend files are modified, so `.agents/skills/react/SKILL.md` does not apply to this specification. No other implementation skills apply.

### Relevant and dependent files

- `tasks/prd-person-credits-sort/prd.md` — Source PRD.
- `backend/src/services/personCreditSort.ts` — New pure credit date-normalization and sorting helper.
- `backend/src/services/personCreditSort.test.ts` — New unit tests for `personCreditSort`.
- `backend/src/services/personService.ts` — Integrates `extractPremieredYear` and `sortPersonCredits` into `getPersonProfile`.
- `backend/src/services/personService.test.ts` — Updated unit tests for `PersonService`.
- `backend/src/routes/catalogRoutes.test.ts` — Updated HTTP integration tests for `GET /api/people/:id`.
- `backend/src/routes/personRoutes.ts` — Unchanged HTTP route calling `PersonService.getPersonProfile`.
- `backend/src/types/person.ts` — Unchanged `PersonProfile` and `PersonSeriesCredit` contracts.
- `backend/src/types/tvmaze.ts` — Unchanged upstream `TvmazeShow`, `TvmazeCastCredit`, and `TvmazeCrewCredit` types.
- `frontend/src/views/PersonProfileView.tsx` — Unchanged UI consumer rendering `castCredits` and `crewCredits` in backend order.
