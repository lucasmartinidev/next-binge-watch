# Technical Specification

## Summary

This specification defines the full-stack technical architecture for the **Collaborative Series Streaming Availability Catalog** (Delivery 4 / Use Case 2B of the Streaming Platform Roadmap), derived from [prd.md](prd.md) and building on Deliveries 1–3 ([prd-streaming-services-catalog/techspec.md](../prd-streaming-services-catalog/techspec.md), [prd-user-streaming-subscriptions/techspec.md](../prd-user-streaming-subscriptions/techspec.md), [prd-user-series-watch-streamings/techspec.md](../prd-user-series-watch-streamings/techspec.md)). It introduces a shared PostgreSQL `series_streaming_availability` table via a reversible `node-pg-migrate` migration with `ON DELETE RESTRICT` links to `streaming_services(id)`, `ON DELETE SET NULL` contributor audit foreign keys to `users(id)` (preserving community records even if a contributor account is deleted), date-order check constraints (`available_to >= available_from`), and a partial unique index preventing duplicate open-ended availability listings per `(series_id, streaming_service_id, country_code) WHERE available_to IS NULL`.

The backend exposes public read and authenticated collaborative write routes at `/api/series/:seriesId/streaming-availability` (`GET` public, `POST` any authenticated user verifying show existence via cached `TvmazeClient.getShowWithEmbeds`, `PATCH`/`DELETE` strictly restricted to original creator or `ADMIN`), and also hydrates `streamingAvailability` directly inside `GET /api/series/:id` with server-computed `availabilityStatus` (`current` | `upcoming` | `past`), `isSubscribed` (from Delivery 2 active subscriptions when signed in), and `canManage` (true for creator or `ADMIN`). On `SeriesProfileView`, a clearly separated public **"Where to Watch / Availability"** section displays currently available platforms (prioritizing the signed-in user's active subscriptions), upcoming arrivals, and a collapsible past-availability list, clearly distinct from the private **"My Streaming Watch Log"** card from Delivery 3.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1764800000000_series-streaming-availability.ts` (new):** Reversible migration creating `series_streaming_availability`, `ON DELETE RESTRICT` service FK, `ON DELETE SET NULL` creator/updater FKs, ISO-2 `country_code` check (default `'BR'`), date-order check `chk_series_availability_date_order`, partial unique index `idx_series_availability_open_unique`, and lookup indexes.
- **`backend/src/data/testDatabase.ts` (modified):** Adds `series_streaming_availability` to `TRUNCATE TABLE ... CASCADE` inside `resetTestDatabase`.
- **`backend/src/types/seriesAvailability.ts` (new) & `backend/src/types/series.ts` (modified):** Defines `AvailabilityStatus`, `SeriesStreamingAvailability`, `CreateSeriesAvailabilityInput`, `UpdateSeriesAvailabilityInput`, response envelopes, and adds `streamingAvailability: SeriesStreamingAvailability[]` to `SeriesProfile`.
- **`backend/src/types/messageKey.ts`, `backend/src/i18n/enMessages.ts`, `backend/src/i18n/ptBrMessages.ts` (modified):** Adds localized `seriesAvailability.*` error keys in `en` and `pt-BR`.
- **`backend/src/data/seriesAvailabilityRowMapper.ts` (new):** Pure mapper converting joined rows (`series_streaming_availability` + `streaming_services` + `LEFT JOIN users` for `created_by_username` only + `EXISTS` active subscription flag) into stored/display DTOs using `TO_CHAR(..., 'YYYY-MM-DD')` dates.
- **`backend/src/data/seriesAvailabilityRepository.ts` (new):** PostgreSQL repository implementing `SeriesAvailabilityStore` (`listBySeries`, `findByIdForSeries`, `create`, `update`, `deleteById`) and translating SQLSTATE `23505` on `idx_series_availability_open_unique` into `AppError('CONFLICT', 'seriesAvailability.duplicateOpenEntry')`.
- **`backend/src/services/seriesAvailabilityValidation.ts` (new):** Pure validation helpers reusing `calendarDate.ts` (`parseCalendarDate`) and `validateUuid`, validating optional past/present/future `availableFrom`/`availableTo`, `availableTo >= availableFrom`, and ISO 3166-1 alpha-2 `countryCode` (default `'BR'`).
- **`backend/src/services/seriesAvailabilityOrdering.ts` (new):** Pure helper deriving `availabilityStatus` (`current` | `upcoming` | `past`) against `getTodayCalendarDate(now, timeZone)`, computing `canManage`, and sorting deterministically (`current` with subscribed first → `upcoming` by soonest `availableFrom` → `past` by most recent `availableTo`).
- **`backend/src/services/seriesAvailabilityService.ts` (new):** Domain service orchestrating public listing, authenticated creation (validating show existence via cached `TvmazeClient.getShowWithEmbeds` and active streaming service), creator/`ADMIN`-gated updates and deletes, and structured audit logging, with injectable `now` clock and `APP_TIMEZONE`.
- **`backend/src/services/seriesService.ts`, `backend/src/services/seriesProfileMapper.ts`, `backend/src/routes/seriesRoutes.ts` (modified):** Passes optional `viewer: { id, role }` into `SeriesService.getSeriesProfile` and hydrates `streamingAvailability` concurrently alongside crew/AKAs/watchStreamings so opening `SeriesProfileView` requires zero extra HTTP requests.
- **`backend/src/routes/seriesAvailabilityRoutes.ts` (new) & `backend/src/registerApiRouters.ts` (modified):** Exposes public `GET /api/series/:seriesId/streaming-availability` and `requireAuth`-protected `POST`, `PATCH /:entryId`, `DELETE /:entryId`, and wires `SeriesAvailabilityService` into `SeriesService` and Express.

#### Frontend (`frontend/`)

- **`frontend/src/types/seriesAvailability.ts` (new) & `frontend/src/types/series.ts` (modified):** Frontend DTO types matching backend contracts and adding `streamingAvailability` to `SeriesProfile`.
- **`frontend/src/services/seriesAvailabilityApi.ts` (new):** HTTP client encapsulating `/api/series/:seriesId/streaming-availability*` calls via `apiRequest`.
- **`frontend/src/i18n/seriesAvailabilityEn.ts`, `frontend/src/i18n/seriesAvailabilityPtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete `en` and `pt-BR` dictionaries (including `"Available now"`, `"Upcoming"`, `"Past"`, `"Leaving on"`, `"Former user"`, sign-in prompt, and form/validation strings).
- **`frontend/src/components/series/seriesAvailabilityUtils.ts` (new):** Pure helpers validating availability dates client-side (`availableTo >= availableFrom`, allowing future dates), partitioning entries into `current`, `upcoming`, and `past`, and detecting future `"Leaving on"` callouts.
- **`frontend/src/hooks/useSeriesAvailability.ts` (new):** Custom hook managing availability entries initialized from `SeriesProfile.streamingAvailability`, lazy-loading active catalog options (`listActiveStreamingServices`) when opening the Add/Edit modal, and handling `createEntry`, `updateEntry`, and `deleteEntry`.
- **`frontend/src/components/series/SeriesAvailabilityRow.tsx` (new):** Renders a single availability row reusing `StreamingServiceLogo`, safe external link (`websiteUrl`), country pill (`BR`), derived status badge / `"Leaving on"` highlight, `"Subscribed"` neon pill (when `isSubscribed`), contributor username (or localized `"Former user"` fallback), and conditional **Edit** / **Delete** actions when `canManage` is true.
- **`frontend/src/components/series/SeriesAvailabilityModal.tsx` & `SeriesAvailabilityFormFields.tsx` (new):** Accessible Add/Edit modal with active service selector, optional `availableFrom` / `availableTo` calendar inputs (allowing future dates, setting `min = availableFrom`), default `BR` country badge, inline validation, and `role="alert"` error feedback.
- **`frontend/src/components/series/SeriesAvailabilitySection.tsx` (new):** Dedicated public **"Where to Watch / Availability"** card on `SeriesProfileView` showing Currently Available, Upcoming, a collapsible Past Availability toggle (`aria-expanded`), empty state with **Add Availability** (authenticated) or **Sign in to add availability** link (anonymous), clearly titled and visually separated from `SeriesWatchStreamingsSection` (Delivery 3).
- **`frontend/src/views/SeriesProfileView.tsx` (modified):** Mounts `SeriesAvailabilitySection` prominently for all visitors (public + authenticated), visually distinct from the private `SeriesWatchStreamingsSection`.

#### E2E (`e2e/`)

- **`e2e/series-streaming-availability.spec.ts` (new):** Playwright suite testing public visitor reading, authenticated creation (including future removal/arrival dates), open-ended duplicate rejection, creator/`ADMIN` edit & delete vs. non-creator `403`, subscribed platform highlighting alongside Delivery 3 private watch logs, deleted contributor resilience, and bilingual responsive layout.

**High-level data flow:**

1. **Public / authenticated `SeriesProfileView` load:** `GET /api/series/:id` (with optional session cookie via `attachOptionalAuth`) → `SeriesService.getSeriesProfile` concurrently calls `seriesAvailabilityService.listForSeries({ seriesId, viewer })` → returns `SeriesProfile` with pre-sorted `streamingAvailability` (`availabilityStatus`, `isSubscribed`, `canManage`, `createdByUsername`).
2. **Collaborative mutations:** Authenticated user adds/edits/deletes via `SeriesAvailabilitySection` → `seriesAvailabilityApi` → `/api/series/:seriesId/streaming-availability*` (`requireAuth`) → `SeriesAvailabilityService` (show validation on create, active catalog check, creator/`ADMIN` authorization on edit/delete, date validation, PG `23505` conflict handling) → PostgreSQL `series_streaming_availability`.

## Implementation design

### Primary interfaces

```ts
export type SeriesAvailabilityStore = {
  listBySeries(seriesId: number, viewerUserId?: string, countryCode?: string): Promise<StoredSeriesAvailability[]>;
  findByIdForSeries(seriesId: number, entryId: string): Promise<StoredSeriesAvailability | null>;
  create(input: CreateStoredSeriesAvailabilityInput): Promise<StoredSeriesAvailability>;
  update(input: UpdateStoredSeriesAvailabilityInput): Promise<StoredSeriesAvailability | null>;
  deleteById(seriesId: number, entryId: string): Promise<boolean>;
};
```

```ts
export class SeriesAvailabilityService {
  listForSeries(input: ListSeriesAvailabilityCommand): Promise<SeriesStreamingAvailability[]>;
  create(input: CreateSeriesAvailabilityCommand): Promise<SeriesStreamingAvailability>;
  update(input: UpdateSeriesAvailabilityCommand): Promise<SeriesStreamingAvailability>;
  delete(input: DeleteSeriesAvailabilityCommand): Promise<void>;
}
```

```ts
export function listSeriesAvailability(seriesId: number, locale: Locale, countryCode?: string): Promise<SeriesStreamingAvailability[]>;
export function createSeriesAvailability(seriesId: number, input: CreateSeriesAvailabilityInput, locale: Locale): Promise<SeriesStreamingAvailability>;
export function updateSeriesAvailability(seriesId: number, entryId: string, patch: UpdateSeriesAvailabilityInput, locale: Locale): Promise<SeriesStreamingAvailability>;
export function deleteSeriesAvailability(seriesId: number, entryId: string, locale: Locale): Promise<void>;
```

### Data models

All backend-to-UI contracts return camelCase display-ready JSON objects with calendar dates serialized strictly as `YYYY-MM-DD` (or `null` when omitted). Public responses never include contributor email addresses or internal credentials—only `createdByUsername` (`string | null`).

#### `SeriesStreamingAvailability` - single shared platform availability entry

| Field                | Type                             | Required | Description                                                                          |
| -------------------- | -------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `id`                 | `string`                         | yes      | Auto-generated UUID v4 identifier                                                    |
| `seriesId`           | `number`                         | yes      | TVmaze series identifier                                                             |
| `streamingServiceId` | `string`                         | yes      | Referenced streaming service UUID                                                    |
| `service`            | `SubscriptionServiceSummary`     | yes      | Joined display metadata (`id`, `name`, `websiteUrl`, `logoUrl`, `isActive`)          |
| `countryCode`        | `string`                         | yes      | Uppercase ISO 3166-1 alpha-2 country code (default `"BR"`)                           |
| `availableFrom`      | `string \| null`                 | yes      | Optional calendar date (`YYYY-MM-DD`, past/present/future), or `null`                |
| `availableTo`        | `string \| null`                 | yes      | Optional calendar date (`YYYY-MM-DD`, past/present/future, `>= availableFrom`), or `null` |
| `availabilityStatus` | `'current' \| 'upcoming' \| 'past'` | yes   | Derived server-side against today in `APP_TIMEZONE`                                  |
| `isSubscribed`       | `boolean`                        | yes      | `true` iff authenticated viewer actively subscribes to this service (`false` if anonymous) |
| `canManage`          | `boolean`                        | yes      | `true` iff authenticated viewer is the original creator or an `ADMIN`                |
| `createdByUsername`  | `string \| null`                 | yes      | Contributor's public username, or `null` if contributor account was later deleted    |
| `createdAt`          | `string`                         | yes      | ISO-8601 UTC creation timestamp                                                      |
| `updatedAt`          | `string`                         | yes      | ISO-8601 UTC last-update timestamp                                                   |

```text
{
  "id": "e7a2b1c0-4d3e-4f5a-8b9c-0123456789ab",
  "seriesId": 34512,
  "streamingServiceId": "550e8400-e29b-41d4-a716-446655440000",
  "service": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Netflix",
    "websiteUrl": "https://www.netflix.com",
    "logoUrl": null,
    "isActive": true
  },
  "countryCode": "BR",
  "availableFrom": "2026-01-01",
  "availableTo": "2027-06-30",
  "availabilityStatus": "current",
  "isSubscribed": true,
  "canManage": true,
  "createdByUsername": "lucas",
  "createdAt": "2026-12-07T22:00:00.000Z",
  "updatedAt": "2026-12-07T22:00:00.000Z"
}
```

#### `CreateSeriesAvailabilityInput` & `UpdateSeriesAvailabilityInput`

| Type                            | Field                | Type             | Required | Rules                                                                              |
| ------------------------------- | -------------------- | ---------------- | -------- | ---------------------------------------------------------------------------------- |
| `CreateSeriesAvailabilityInput` | `streamingServiceId` | `string`         | yes      | Valid UUID referencing an existing active (`isActive = true`) streaming service    |
| `CreateSeriesAvailabilityInput` | `countryCode`        | `string`         | no       | Optional 2-letter uppercase ISO 3166-1 alpha-2 code; defaults to `"BR"`            |
| `CreateSeriesAvailabilityInput` | `availableFrom`      | `string \| null` | no       | Optional valid `YYYY-MM-DD` (past, today, or future); blank normalizes to `null`   |
| `CreateSeriesAvailabilityInput` | `availableTo`        | `string \| null` | no       | Optional valid `YYYY-MM-DD` (past, today, or future); if both set, `>= availableFrom` |
| `UpdateSeriesAvailabilityInput` | `streamingServiceId` | `string`         | no       | If changed, must reference an active service (`isActive = true`); keeping existing deactivated service allowed |
| `UpdateSeriesAvailabilityInput` | `countryCode`        | `string`         | no       | Valid 2-letter uppercase ISO-2 code                                                |
| `UpdateSeriesAvailabilityInput` | `availableFrom`      | `string \| null` | no       | Valid `YYYY-MM-DD` or `null`/blank to clear                                        |
| `UpdateSeriesAvailabilityInput` | `availableTo`        | `string \| null` | no       | Valid `YYYY-MM-DD` or `null`/blank to clear; merged dates must satisfy `availableTo >= availableFrom` |

#### Extended `SeriesProfile` contract

| Contract        | Added field             | Type                            | Description                                                                   |
| --------------- | ----------------------- | ------------------------------- | ----------------------------------------------------------------------------- |
| `SeriesProfile` | `streamingAvailability` | `SeriesStreamingAvailability[]` | Sorted shared availability entries for this series (public + viewer-enriched) |

#### `ApiErrorResponse` - error envelope

| Code               | HTTP | Message key(s)                                                                                                                                                     | Meaning                                                                             |
| ------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | `common.invalidId`, `seriesAvailability.serviceInactive`, `seriesAvailability.invalidCountryCode`, `seriesAvailability.invalidAvailableFrom`, `seriesAvailability.invalidAvailableTo`, `seriesAvailability.availableToBeforeFrom`, `seriesAvailability.invalidUpdate` | Invalid field, malformed date, `availableTo < availableFrom`, inactive service, or empty patch |
| `UNAUTHORIZED`     | 401  | `auth.unauthorized`                                                                                                                                                | Unauthenticated mutation request                                                    |
| `FORBIDDEN`        | 403  | `seriesAvailability.forbidden`                                                                                                                                     | Authenticated non-`ADMIN` attempting to edit/delete another user's entry            |
| `NOT_FOUND`        | 404  | `seriesAvailability.notFound`, `series.notFound`, `streamingServices.notFound`                                                                                     | Entry not found, nonexistent TVmaze series ID, or unknown streaming service         |
| `CONFLICT`         | 409  | `seriesAvailability.duplicateOpenEntry`                                                                                                                            | Open-ended (`availableTo: null`) entry already exists for `(series, service, country)` |

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "An open-ended availability entry already exists for this series and streaming service in this country."
  }
}
```

#### Database schema: `series_streaming_availability`

| Column                 | PostgreSQL Type | Nullable | Default             | Constraints / Indexes                                                        |
| ---------------------- | --------------- | -------- | ------------------- | ---------------------------------------------------------------------------- |
| `id`                   | `uuid`          | no       | `gen_random_uuid()` | `PRIMARY KEY`                                                                |
| `series_id`            | `integer`       | no       | -                   | `CHECK (series_id > 0)`                                                      |
| `streaming_service_id` | `uuid`          | no       | -                   | `REFERENCES streaming_services(id) ON DELETE RESTRICT`                       |
| `country_code`         | `text`          | no       | `'BR'`              | `CHECK (country_code ~ '^[A-Z]{2}$')`                                        |
| `available_from`       | `date`          | yes      | `NULL`              | `CHECK (available_from IS NULL OR available_to IS NULL OR available_to >= available_from)` |
| `available_to`         | `date`          | yes      | `NULL`              | Partial unique index `WHERE available_to IS NULL`                            |
| `created_by_user_id`   | `uuid`          | yes      | `NULL`              | `REFERENCES users(id) ON DELETE SET NULL`                                    |
| `updated_by_user_id`   | `uuid`          | yes      | `NULL`              | `REFERENCES users(id) ON DELETE SET NULL`                                    |
| `created_at`           | `timestamptz`   | no       | `NOW()`             | -                                                                            |
| `updated_at`           | `timestamptz`   | no       | `NOW()`             | -                                                                            |

```sql
CREATE TABLE series_streaming_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id integer NOT NULL CHECK (series_id > 0),
  streaming_service_id uuid NOT NULL REFERENCES streaming_services(id) ON DELETE RESTRICT,
  country_code text NOT NULL DEFAULT 'BR' CHECK (country_code ~ '^[A-Z]{2}$'),
  available_from date,
  available_to date,
  created_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_series_availability_date_order CHECK (
    available_from IS NULL OR available_to IS NULL OR available_to >= available_from
  )
);

CREATE UNIQUE INDEX idx_series_availability_open_unique
  ON series_streaming_availability (series_id, streaming_service_id, country_code)
  WHERE available_to IS NULL;

CREATE INDEX idx_series_availability_series_country
  ON series_streaming_availability (series_id, country_code);

CREATE INDEX idx_series_availability_service_id
  ON series_streaming_availability (streaming_service_id);
```

### API endpoints

#### Overview

| Method   | Route                                                        | Access                       | Description                                                             |
| -------- | ------------------------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------- |
| `GET`    | `/api/series/:id` *(extended)*                               | Public (optional auth)       | Returns `SeriesProfile` including sorted `streamingAvailability`        |
| `GET`    | `/api/series/:seriesId/streaming-availability`               | Public (optional auth)       | List sorted availability entries for a series (optional `?country=BR`)  |
| `POST`   | `/api/series/:seriesId/streaming-availability`               | Authenticated (`USER`/`ADMIN`) | Add a collaborative availability entry (validates series via TVmaze)  |
| `PATCH`  | `/api/series/:seriesId/streaming-availability/:entryId`      | Creator or `ADMIN`           | Update service, country, or availability dates on an entry              |
| `DELETE` | `/api/series/:seriesId/streaming-availability/:entryId`      | Creator or `ADMIN`           | Permanently remove an availability entry                                |

---

#### `GET /api/series/:seriesId/streaming-availability`

Lists all availability entries for `seriesId`, enriched with `availabilityStatus`, viewer `isSubscribed` (`false` when anonymous), `canManage` (`false` when anonymous), and `createdByUsername`.

**Query parameters**

| Parameter | Type     | Default | Rules                                                      |
| --------- | -------- | ------- | ---------------------------------------------------------- |
| `country` | `string` | -       | Optional 2-letter ISO 3166-1 alpha-2 filter (e.g., `BR`)   |

**Responses**

| Status | Body                                            | When                                       |
| ------ | ----------------------------------------------- | ------------------------------------------ |
| `200`  | `{ entries: SeriesStreamingAvailability[] }`    | Sorted entries returned (or empty `[]`)    |
| `400`  | `ApiErrorResponse`                              | Invalid `seriesId` or invalid `country`    |

> Ordering: `current` (subscribed first, then earliest `availableTo`, then alphabetical service name) → `upcoming` (earliest `availableFrom`, then alphabetical) → `past` (latest `availableTo`, then alphabetical).

---

#### `POST /api/series/:seriesId/streaming-availability`

Registers a new shared availability period for `seriesId`. Validates that `seriesId` exists in TVmaze via cached `TvmazeClient.getShowWithEmbeds(seriesId)` and that `streamingServiceId` is an active service from Delivery 1.

**Body**

See `CreateSeriesAvailabilityInput` under **Data models**.

**Responses**

| Status | Body                                          | When                                                                  |
| ------ | --------------------------------------------- | --------------------------------------------------------------------- |
| `201`  | `{ entry: SeriesStreamingAvailability }`      | Entry created with generated UUID and `createdByUserId = actor.id`    |
| `400`  | `ApiErrorResponse`                            | Invalid dates, `availableTo < availableFrom`, bad country, inactive service |
| `401`  | `ApiErrorResponse`                            | Unauthenticated caller                                                |
| `404`  | `ApiErrorResponse`                            | Nonexistent TVmaze `seriesId` (`series.notFound`) or unknown service  |
| `409`  | `ApiErrorResponse`                            | Open-ended duplicate already exists (`seriesAvailability.duplicateOpenEntry`) |

---

#### `PATCH /api/series/:seriesId/streaming-availability/:entryId`

Updates `streamingServiceId`, `countryCode`, `availableFrom`, and/or `availableTo`, setting `updatedByUserId = actor.id`. Permitted strictly for the entry's original creator or an `ADMIN`.

**Responses**

| Status | Body                                          | When                                                             |
| ------ | --------------------------------------------- | ---------------------------------------------------------------- |
| `200`  | `{ entry: SeriesStreamingAvailability }`      | Entry updated                                                    |
| `400`  | `ApiErrorResponse`                            | Invalid UUID, empty patch, invalid dates, or `availableTo < availableFrom` |
| `401`  | `ApiErrorResponse`                            | Unauthenticated caller                                           |
| `403`  | `ApiErrorResponse`                            | Authenticated non-`ADMIN` who is not the entry creator           |
| `404`  | `ApiErrorResponse`                            | Availability entry not found for `seriesId`                      |
| `409`  | `ApiErrorResponse`                            | Update creates a duplicate open-ended entry for `(series, service, country)` |

---

#### `DELETE /api/series/:seriesId/streaming-availability/:entryId`

Permanently deletes an availability entry. Permitted strictly for the entry's original creator or an `ADMIN`.

**Responses**

| Status | Body               | When                                                   |
| ------ | ------------------ | ------------------------------------------------------ |
| `204`  | empty              | Entry deleted                                          |
| `400`  | `ApiErrorResponse` | Invalid `seriesId` or `entryId` UUID                   |
| `401`  | `ApiErrorResponse` | Unauthenticated caller                                 |
| `403`  | `ApiErrorResponse` | Authenticated non-`ADMIN` who is not the entry creator |
| `404`  | `ApiErrorResponse` | Availability entry not found for `seriesId`            |

---

## Integration points

- **Delivery 1 (`prd-streaming-services-catalog`):** `series_streaming_availability.streaming_service_id` declares `REFERENCES streaming_services(id) ON DELETE RESTRICT`, protecting services referenced by community availability records from physical deletion (`409 streamingServices.inUse`). Frontend reuses `StreamingServiceLogo` and `listActiveStreamingServices`.
- **Delivery 2 (`prd-user-streaming-subscriptions`):** Reuses `calendarDate.ts` + `APP_TIMEZONE` for deriving `current`/`upcoming`/`past`; joins `user_streaming_subscriptions` (`WHERE status = 'active'`) in SQL when a viewer is authenticated to return accurate `isSubscribed` flags.
- **Delivery 3 (`prd-user-series-watch-streamings`):** Coexists cleanly on `SeriesProfileView` with clear visual and semantic separation (`"Where to Watch / Availability"` vs. `"My Streaming Watch Log"`).
- **TVmaze Client (`backend/src/data/tvmazeClient.ts`):** `SeriesAvailabilityService.create` calls `tvmaze.getShowWithEmbeds(seriesId)` (cached for 5 minutes in `TtlCache`) to reject nonexistent series IDs with `404 series.notFound` without adding latency after viewing `SeriesProfileView`.

## Testing approach

Follows the project testing pyramid (`Vitest` unit/integration tests enforcing `>= 80%` coverage across `backend/` and `frontend/`, plus `Playwright` E2E tests in `e2e/`).

### Unit tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `seriesAvailabilityValidation`: validates optional past/present/future dates, `availableTo >= availableFrom`, and ISO-2 `countryCode` | AC-02 | Defaults `countryCode` to `"BR"`; accepts future dates; rejects `availableTo < availableFrom` and bad codes |
| UT-02 | `seriesAvailabilityOrdering`: derives `current`/`upcoming`/`past`, computes `canManage`, and sorts subscribed-first | AC-01, AC-04, AC-05 | Places `current` (subscribed first) → `upcoming` (soonest first) → `past` (latest first); sets `canManage` accurately |
| UT-03 | `SeriesAvailabilityService.create`: verifies TVmaze show + active catalog service and rejects duplicates | AC-02, AC-03  | Creates entry with UUID & creator ID; rejects unknown show (`404`), inactive service (`400`), duplicate open entry (`409`) |
| UT-04 | `SeriesAvailabilityService.update` & `delete`: enforces creator/`ADMIN` authorization (`403` for other `USER`) | AC-04, AC-06 | Allows creator & `ADMIN` (updating `updatedByUserId`); rejects non-creator `USER` (`403`); preserves deactivated service unless switched |
| UT-05 | `seriesAvailabilityApi`: sends expected endpoints, HTTP methods, query params, and locale headers  | AC-01–AC-04         | Invokes public `GET` and authenticated `POST`/`PATCH`/`DELETE` routes accurately                    |
| UT-06 | `seriesAvailabilityUtils`: partitions `current`/`upcoming`/`past`, flags future `"Leaving on"`, validates dates | AC-01, AC-02 | Cleanly separates sections and rejects `availableTo < availableFrom` inline                         |
| UT-07 | `SeriesAvailabilitySection`: public read-only state vs. authenticated add/edit/delete & `canManage` gating | AC-01, AC-04, AC-05, AC-06, AC-07 | Shows sign-in prompt to anonymous visitors; shows Edit/Delete only when `canManage`; renders `"Former user"` fallback and collapsible past history in `en`/`pt-BR` |

### Integration tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| IT-01 | Public read via `GET /api/series/:id` and `GET /api/series/:id/streaming-availability` across `current`/`upcoming`/`past` | AC-01 | Succeeds unauthenticated (`200`) with `isSubscribed: false`, `canManage: false`, sorted order, and zero sensitive user fields |
| IT-02 | Authenticated `POST /api/series/:id/streaming-availability`: default `"BR"`, future dates, validation & unknown show (`404`) | AC-02, AC-07 | Persists entry with UUID & `createdByUsername`; rejects `availableTo < availableFrom`, bad country, inactive service (`400`), unknown TVmaze ID (`404`) |
| IT-03 | Partial unique index blocks duplicate open-ended entry and allows second period after setting `availableTo` | AC-03     | Returns `409 seriesAvailability.duplicateOpenEntry` for second open-ended row; succeeds once first row has `availableTo` set |
| IT-04 | Creator & `ADMIN` edit/delete vs. other `USER` `403 Forbidden` & anonymous `401 Unauthorized`      | AC-04               | Creator and `ADMIN` succeed (updating `updated_by_user_id`); another `USER` gets `403`; anonymous gets `401` |
| IT-05 | Authenticated viewer sees `isSubscribed: true` matching Delivery 2 active subscriptions alongside Delivery 3 `watchStreamings` | AC-05 | `GET /api/series/:id` highlights `Netflix` (`isSubscribed: true`) in `streamingAvailability` independently from `watchStreamings` (`Viki Rakuten`) |
| IT-06 | Resilience after contributor deletion (`ON DELETE SET NULL`) and admin service deactivation + `409` delete guard | AC-06 | Deleting contributor preserves entry with `createdByUsername: null`; deactivating service preserves entry; admin service delete returns `409 streamingServices.inUse` |
| IT-07 | Migration `up` / `down` reversibility and PostgreSQL check/unique/FK constraints                   | AC-02, AC-03, AC-06 | DB rejects `available_to < available_from` and duplicate open-ended rows; `down` drops table cleanly |

Integration tests live in `backend/src/routes/seriesAvailabilityRoutes.test.ts` executing against isolated `TEST_DATABASE_URL` with mocked `fetchFn` for TVmaze.

### E2E tests

| ID     | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| E2E-01 | Public visitor sees sorted `"Where to Watch / Availability"` on `SeriesProfileView` with sign-in prompt | AC-01         | `Current`, `Upcoming`, and collapsible `Past` entries display publicly with zero Edit/Delete buttons |
| E2E-02 | Authenticated user adds Netflix (future removal date) + KOCOWA, duplicate open entry blocked, subscribed badge distinct from private Watch Log | AC-02, AC-03, AC-05 | Entries persist, `"Leaving on"` badge renders, duplicate open entry shows conflict alert, `"Where to Watch"` stays distinct from `"My Streaming Watch Log"` |
| E2E-03 | Creator edits/deletes own entry; another `USER` sees no Edit/Delete; `ADMIN` moderates any entry; deleted contributor falls back cleanly | AC-04, AC-06 | Role/ownership UI gating and API enforcement match PRD; `"Former user"` renders after contributor deletion |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`1280×720` & `375×812`) layout and keyboard accessibility | AC-07            | 100% localized UI, accessible collapsible toggle and modal Escape close, zero horizontal overflow   |

E2E tests live in `e2e/series-streaming-availability.spec.ts` running against the isolated Playwright test stack.

## Development sequencing

### Build order

1. **Migration & test-DB reset (`1764800000000_series-streaming-availability.ts`, `testDatabase.ts`):** Establishes `series_streaming_availability` schema, `ON DELETE SET NULL` contributor FKs, `ON DELETE RESTRICT` service FK, and open-ended partial unique index (`IT-07`).
2. **Backend types, i18n messages, validation & ordering (`types/seriesAvailability.ts`, `types/series.ts`, `messageKey.ts`, `i18n/*`, `seriesAvailabilityValidation.ts`, `seriesAvailabilityOrdering.ts`):** Implements contracts, error messages, and pure validation/derivation logic (`UT-01`–`UT-02`).
3. **Backend repository, service, `SeriesService` hydration & routes (`seriesAvailabilityRowMapper.ts`, `seriesAvailabilityRepository.ts`, `seriesAvailabilityService.ts`, `seriesAvailabilityRoutes.ts`, `seriesService.ts`, `seriesProfileMapper.ts`, `seriesRoutes.ts`, `registerApiRouters.ts`):** Completes backend with unit (`UT-03`–`UT-04`) and PostgreSQL integration tests (`IT-01`–`IT-06`).
4. **Frontend types, API client, i18n, utils & hook (`types/seriesAvailability.ts`, `types/series.ts`, `seriesAvailabilityApi.ts`, `i18n/seriesAvailability*.ts`, `seriesAvailabilityUtils.ts`, `useSeriesAvailability.ts`):** Builds typed client and pure partitioning/validation (`UT-05`–`UT-06`).
5. **Frontend UI components & `SeriesProfileView` integration (`SeriesAvailabilityRow`, `SeriesAvailabilityFormFields`, `SeriesAvailabilityModal`, `SeriesAvailabilitySection`, `SeriesProfileView`):** Implements public/collaborative Cyber-Neon section with component tests (`UT-07`) and lint/typecheck/build checks.
6. **Playwright E2E suite & full regression (`e2e/series-streaming-availability.spec.ts`):** Validates end-to-end journeys (`E2E-01`–`E2E-04`) across `backend/`, `frontend/`, and `e2e/`.

### Technical dependencies

- **Prerequisites:** Deliveries 1, 2, and 3 (`prd-streaming-services-catalog`, `prd-user-streaming-subscriptions`, `prd-user-series-watch-streamings`) provide `streaming_services`, `user_streaming_subscriptions`, `calendarDate.ts`, `StreamingServiceLogo`, and the sibling `SeriesWatchStreamingsSection` on `SeriesProfileView`.
- Running PostgreSQL 18.7 (`backend/compose.yaml`) with `DATABASE_URL` and `TEST_DATABASE_URL`.

## Monitoring and observability

- **Structured logging (`backend/src/config/logger.ts`):**
  - `logger.info` on collaborative mutations: `'User added series streaming availability'`, `'User updated series streaming availability'`, `'User deleted series streaming availability'` with `{ actorUserId, actorRole, seriesId, entryId, streamingServiceId, countryCode }`.
  - `logger.warn` on `403` unauthorized edit/delete attempts and `409` duplicate open-ended conflicts via `errorMiddleware`.

## Technical considerations

### Key decisions

- **Hydrating `streamingAvailability` inside `GET /api/series/:id` + dedicated CRUD routes:** Eliminates a waterfall request when opening `SeriesProfileView` (for both anonymous and authenticated users) while keeping mutations and optional country-filtered reads cleanly isolated under `/api/series/:seriesId/streaming-availability*`.
- **Reusing cached `TvmazeClient.getShowWithEmbeds` on create:** Guarantees invalid/arbitrary series IDs are rejected with `404 series.notFound` while costing ~0 ms in the primary UI flow because `SeriesProfileView` has just warmed the 5-minute `TtlCache` entry.
- **`ON DELETE SET NULL` on contributor FKs + username-only public projection:** Ensures deleting a user account never wipes out community-curated catalog availability data and guarantees public endpoints never expose user emails or private attributes.
- **Server-computed `canManage` & `availabilityStatus`:** Centralizes authorization and `APP_TIMEZONE` date classification on the backend so UI controls and server checks can never drift out of sync.

### Known risks

- **Upstream TVmaze outage blocking new availability creation:** Validating `seriesId` via `TvmazeClient.getShowWithEmbeds` fails if TVmaze is temporarily unreachable and the show is not cached. *Mitigation:* `TvmazeClient` caches shows for 5 minutes (covering the primary `SeriesProfileView` flow) and `errorMiddleware` already maps upstream failures to localized `502`/`504` responses cleanly.
- **Overlapping bounded historical periods (e.g., two different past intervals for the same service):** Allowed intentionally to support catalog re-releases without complex PostgreSQL exclusion-constraint extensions (`btree_gist`), while the partial unique index prevents accidental duplicate open-ended ("currently available") entries.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and applied:
- **Repository separation & layering (`AGENTS.md`, `folder-structure.md`):** Independent `frontend/`, `backend/`, and `e2e/`; strict `routes → services → data` and `views → components/hooks → services` without circular imports.
- **Code standards (`code-standards.md`, `javascript-typescript.md`):** Every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, max 3 parameters, zero comments, zero blank lines inside functions, guard clauses, named constants, strict `===`/`!==`, zero `any`, immutable updates.
- **Node.js & testing rules (`node.md`, `tests.md`):** Pure `async/await`, centralized `logger`, FIRST-compliant Vitest tests (`>= 80%` coverage) with injectable clock, plus Playwright E2E coverage.

### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every new React component (`SeriesAvailabilitySection`, `SeriesAvailabilityRow`, `SeriesAvailabilityModal`, `SeriesAvailabilityFormFields`) stays `<= 30` lines, declares explicit props (zero `{...props}` spread), encapsulates backend mutations in `seriesAvailabilityApi` + `useSeriesAvailability`, avoids unnecessary `useEffect`/`useMemo`, styles with Tailwind CSS utilities, and implements full WCAG 2.1 Level AA ARIA semantics (`aria-expanded`, `aria-labelledby`, `aria-modal`, `aria-invalid`, `aria-describedby`, `role="alert"`).
- No deviations from `.agents/skills/react/SKILL.md` are required.

### Relevant and dependent files

#### New files
- `backend/migrations/1764800000000_series-streaming-availability.ts`
- `backend/src/types/seriesAvailability.ts`
- `backend/src/data/seriesAvailabilityRowMapper.ts`
- `backend/src/data/seriesAvailabilityRepository.ts`
- `backend/src/services/seriesAvailabilityValidation.ts`
- `backend/src/services/seriesAvailabilityValidation.test.ts`
- `backend/src/services/seriesAvailabilityOrdering.ts`
- `backend/src/services/seriesAvailabilityOrdering.test.ts`
- `backend/src/services/seriesAvailabilityService.ts`
- `backend/src/services/seriesAvailabilityService.test.ts`
- `backend/src/routes/seriesAvailabilityRoutes.ts`
- `backend/src/routes/seriesAvailabilityRoutes.test.ts`
- `frontend/src/types/seriesAvailability.ts`
- `frontend/src/services/seriesAvailabilityApi.ts`
- `frontend/src/services/seriesAvailabilityApi.test.ts`
- `frontend/src/hooks/useSeriesAvailability.ts`
- `frontend/src/components/series/seriesAvailabilityUtils.ts`
- `frontend/src/components/series/seriesAvailabilityUtils.test.ts`
- `frontend/src/components/series/SeriesAvailabilityRow.tsx`
- `frontend/src/components/series/SeriesAvailabilityFormFields.tsx`
- `frontend/src/components/series/SeriesAvailabilityModal.tsx`
- `frontend/src/components/series/SeriesAvailabilitySection.tsx`
- `frontend/src/components/series/SeriesAvailabilitySection.test.tsx`
- `frontend/src/i18n/seriesAvailabilityEn.ts`
- `frontend/src/i18n/seriesAvailabilityPtBR.ts`
- `e2e/series-streaming-availability.spec.ts`

#### Modified files
- `backend/src/data/testDatabase.ts`
- `backend/src/types/series.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/services/seriesService.ts`
- `backend/src/services/seriesProfileMapper.ts`
- `backend/src/routes/seriesRoutes.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/types/series.ts`
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`

#### Referenced / dependent existing files
- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `backend/src/data/tvmazeClient.ts`
- `backend/src/services/calendarDate.ts` (from Delivery 2)
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (from Delivery 1)
- `frontend/src/components/series/SeriesWatchStreamingsSection.tsx` (from Delivery 3)
