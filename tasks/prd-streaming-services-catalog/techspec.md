# Technical Specification

## Summary

This specification defines the full-stack technical architecture for the **Admin Streaming Services Catalog** defined in [prd.md](prd.md) (Delivery 1 of the Streaming Platform Roadmap). It introduces a dedicated PostgreSQL `streaming_services` table managed via a reversible `node-pg-migrate` migration with an idempotent initial seed of six major Brazilian streaming platforms (`Netflix`, `Prime Video`, `Disney+`, `Max`, `Globoplay`, `Apple TV+`), all seeded active with `countries: ["BR"]` and `logo_url: null`.

The backend exposes a clean two-tier HTTP surface under `/api`: a public read-only endpoint (`GET /api/streaming-services`) returning active services for downstream features and public catalog pages, and an `ADMIN`-restricted management surface (`/api/admin/streaming-services`) enforcing case-insensitive name uniqueness, strict `http:`/`https:` URL validation, ISO 3166-1 alpha-2 country validation (defaulting to `["BR"]`), soft-deactivation (`isActive`), and foreign-key-protected physical deletion (`23503` mapped to `409 CONFLICT` with `streamingServices.inUse`). The frontend mirrors the established `AdminUsersView` pattern with a new `/admin/streaming-services` route, reusable `StreamingServiceLogo` monogram fallback component, responsive filterable table/card layout, unified create/edit modal, confirmation dialog, and full `en` / `pt-BR` localization.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1764500000000_streaming-services-catalog.ts` (new):** Reversible migration creating the `streaming_services` table, unique case-insensitive name index, sorting index, and running the initial Brazilian streaming services seed.
- **`backend/src/data/streamingServiceSeed.ts` (new):** Shared seed catalog definitions and idempotent `seedStreamingServices(db)` helper invoked by both the migration and `testDatabase.ts`.
- **`backend/src/data/testDatabase.ts` (modified):** Adds `streaming_services` to `TRUNCATE TABLE ... CASCADE` and calls `seedStreamingServices(db)` inside `resetTestDatabase` so integration and E2E tests start with a deterministic seeded catalog.
- **`backend/src/types/streamingService.ts` (new):** Domain and API DTO types (`StreamingService`, `StreamingServiceStatusFilter`, `CreateStreamingServiceInput`, `UpdateStreamingServiceInput`, response envelopes).
- **`backend/src/types/messageKey.ts` (modified):** Adds 9 localized `streamingServices.*` message keys.
- **`backend/src/i18n/enMessages.ts` & `backend/src/i18n/ptBrMessages.ts` (modified):** Adds `en` and `pt-BR` error messages for all `streamingServices.*` keys.
- **`backend/src/data/streamingServiceRowMapper.ts` (new):** Pure mapper converting PostgreSQL rows to `StreamingService` DTOs.
- **`backend/src/data/streamingServiceRepository.ts` (new):** PostgreSQL persistence layer implementing `StreamingServiceStore` with deterministic ordering and translation of PostgreSQL unique (`23505`) and foreign-key (`23503`) violations into domain `AppError` instances.
- **`backend/src/services/streamingServiceValidation.ts` (new):** Pure input validators and normalizers for service name, `http:`/`https:` URLs, optional `logoUrl`, ISO 3166-1 alpha-2 `countries` (defaulting to `["BR"]`), and status filters.
- **`backend/src/services/streamingServiceService.ts` (new):** Business service orchestrating catalog reads, creation (UUID generation + duplicate check), partial updates, soft-deactivation/reactivation, protected deletion, and structured audit logging.
- **`backend/src/routes/streamingServiceRoutes.ts` (new):** Express router registering public `GET /api/streaming-services` and `requireAuth` + `requireAdmin`-protected `/api/admin/streaming-services` routes.
- **`backend/src/registerApiRouters.ts` (modified):** Wires `StreamingServiceRepository`, `StreamingServiceService`, and `createStreamingServiceRouter`.

#### Frontend (`frontend/`)

- **`frontend/src/types/streamingService.ts` (new):** Frontend TypeScript contracts matching the backend JSON responses and mutation inputs.
- **`frontend/src/services/streamingServiceApi.ts` (new):** HTTP service module encapsulating all `/api/streaming-services` and `/api/admin/streaming-services` calls through `apiRequest`.
- **`frontend/src/hooks/useAdminStreamingServices.ts` (new):** Custom hook encapsulating catalog fetch, query/status filtering, loading/error/busy state, and create/update/toggleActive/delete mutations.
- **`frontend/src/components/streaming/StreamingServiceLogo.tsx` (new):** Reusable logo component rendering `<img>` when `logoUrl` is present and falling back gracefully to an accessible Cyber-Neon monogram badge when `logoUrl` is `null` or fails to load (reusable across Deliveries 1–4).
- **`frontend/src/components/admin/streamingServiceValidation.ts` (new):** Pure client-side validation helper mirroring backend name and URL rules.
- **`frontend/src/components/admin/StreamingServiceFilterBar.tsx` (new):** Search input and status filter controls (`All`, `Active`, `Inactive`).
- **`frontend/src/components/admin/StreamingServiceRow.tsx` & `StreamingServiceTable.tsx` (new):** Responsive desktop table / mobile card view rendering logo/monogram, service name, safe external website link, country badges, status pill, and row actions.
- **`frontend/src/components/admin/StreamingServiceFormFields.tsx` & `StreamingServiceModal.tsx` (new):** Accessible create/edit modal with live logo preview, `BR` default countries notice, inline validation, and `role="alert"` error feedback.
- **`frontend/src/views/AdminStreamingServicesView.tsx` (new):** Top-level admin screen composing header, filter bar, table/cards, create/edit modal, and existing `ConfirmDialog` for physical deletion.
- **`frontend/src/App.tsx` (modified):** Registers `/admin/streaming-services` inside `AdminRoute`.
- **`frontend/src/components/layout/AccountMenu.tsx` (modified):** Adds an `ADMIN`-only navigation link to `/admin/streaming-services` beside `/admin/users`.
- **`frontend/src/i18n/streamingServicesEn.ts`, `frontend/src/i18n/streamingServicesPtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Bilingual dictionary modules for all new UI labels, hints, badges, and confirmation messages.

#### E2E (`e2e/`)

- **`e2e/streaming-services-catalog.spec.ts` (new):** End-to-end Playwright suite verifying seeded catalog visibility, `ADMIN` CRUD lifecycle, `USER` access denial, bilingual rendering, and responsive layout.

**High-level data flow:**

1. **Admin management flow:** `AdminStreamingServicesView` → `useAdminStreamingServices` → `streamingServiceApi` → `/api/admin/streaming-services` (`requireAuth` + `requireAdmin`) → `StreamingServiceService` (validation + domain checks + logging) → `StreamingServiceRepository` → PostgreSQL `streaming_services`.
2. **Active catalog consumption flow:** Any client (authenticated or anonymous) → `GET /api/streaming-services` → `StreamingServiceService.listActive()` → `StreamingServiceRepository.listActive()` → active `StreamingService[]` sorted alphabetically.

## Implementation design

### Primary interfaces

```ts
export type StreamingServiceStore = {
  listActive(): Promise<StreamingService[]>;
  listAdmin(filter: AdminListStreamingServicesFilter): Promise<StreamingService[]>;
  findById(id: string): Promise<StreamingService | null>;
  findByLowerName(lowerName: string): Promise<StreamingService | null>;
  create(input: CreateStoredStreamingServiceInput): Promise<StreamingService>;
  update(id: string, patch: UpdateStoredStreamingServicePatch): Promise<StreamingService | null>;
  deleteById(id: string): Promise<boolean>;
};
```

```ts
export class StreamingServiceService {
  listActive(): Promise<StreamingService[]>;
  listAdmin(filter: AdminListStreamingServicesFilter): Promise<StreamingService[]>;
  create(input: CreateStreamingServiceCommand): Promise<StreamingService>;
  update(input: UpdateStreamingServiceCommand): Promise<StreamingService>;
  delete(input: DeleteStreamingServiceCommand): Promise<void>;
}
```

```ts
export function listActiveStreamingServices(locale: Locale): Promise<StreamingService[]>;
export function listAdminStreamingServices(filter: AdminListStreamingServicesFilter, locale: Locale): Promise<StreamingService[]>;
export function createStreamingService(input: CreateStreamingServiceInput, locale: Locale): Promise<StreamingService>;
export function updateStreamingService(id: string, patch: UpdateStreamingServiceInput, locale: Locale): Promise<StreamingService>;
export function deleteStreamingService(id: string, locale: Locale): Promise<void>;
```

### Data models

All backend-to-UI JSON contracts return display-ready camelCase objects with ISO-8601 UTC timestamps. Absent `logoUrl` values are normalized to `null`.

#### `StreamingService` - streaming platform catalog record

| Field        | Type             | Required | Description                                                                          |
| ------------ | ---------------- | -------- | ------------------------------------------------------------------------------------ |
| `id`         | `string`         | yes      | Auto-generated UUID v4 identifier                                                    |
| `name`       | `string`         | yes      | Trimmed platform name (1–120 chars, unique case-insensitively across all statuses)   |
| `websiteUrl` | `string`         | yes      | Official website URL (`http://` or `https://`, max 2048 chars)                       |
| `logoUrl`    | `string \| null` | yes      | Optional logo image URL (`http://` or `https://`, max 2048 chars), or `null`         |
| `countries`  | `string[]`       | yes      | Deduplicated uppercase ISO 3166-1 alpha-2 country codes (`>= 1` item; default `["BR"]`) |
| `isActive`   | `boolean`        | yes      | Active availability flag (`true` = selectable for new links; `false` = history-only) |
| `createdAt`  | `string`         | yes      | ISO-8601 creation timestamp                                                          |
| `updatedAt`  | `string`         | yes      | ISO-8601 last-update timestamp                                                       |

```text
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Netflix",
  "websiteUrl": "https://www.netflix.com",
  "logoUrl": null,
  "countries": ["BR"],
  "isActive": true,
  "createdAt": "2026-12-07T22:00:00.000Z",
  "updatedAt": "2026-12-07T22:00:00.000Z"
}
```

#### `CreateStreamingServiceInput` - admin creation request payload

| Field        | Type             | Required | Description                                                                 |
| ------------ | ---------------- | -------- | --------------------------------------------------------------------------- |
| `name`       | `string`         | yes      | Non-empty trimmed name (1–120 chars, unique case-insensitively)             |
| `websiteUrl` | `string`         | yes      | Valid `http://` or `https://` URL (max 2048 chars)                          |
| `logoUrl`    | `string \| null` | no       | Optional valid `http://` or `https://` URL; omitted or blank normalizes to `null` |
| `countries`  | `string[]`       | no       | Optional non-empty array of ISO-2 codes (uppercase normalized); defaults to `["BR"]` |

```text
{
  "name": "Viki Rakuten",
  "websiteUrl": "https://www.viki.com",
  "logoUrl": "https://cdn.example.com/viki.png",
  "countries": ["BR"]
}
```

#### `UpdateStreamingServiceInput` - admin partial update request payload

At least one field must be present in the request body; omitted fields remain unchanged. Setting `logoUrl` to `null` or `""` clears the stored logo URL.

| Field        | Type             | Required | Description                                                   |
| ------------ | ---------------- | -------- | ------------------------------------------------------------- |
| `name`       | `string`         | no       | Updated name (1–120 chars, unique case-insensitively)         |
| `websiteUrl` | `string`         | no       | Updated valid `http://` or `https://` URL (max 2048 chars)    |
| `logoUrl`    | `string \| null` | no       | Updated `http://`/`https://` URL, or `null`/empty to clear    |
| `countries`  | `string[]`       | no       | Updated non-empty array of uppercase ISO-2 codes              |
| `isActive`   | `boolean`        | no       | Soft-deactivation (`false`) or reactivation (`true`) toggle   |

```text
{
  "isActive": false
}
```

#### `StreamingServicesResponse` & `StreamingServiceResponse` - API envelopes

| Type                        | Field      | Type                 | Required | Description                      |
| --------------------------- | ---------- | -------------------- | -------- | -------------------------------- |
| `StreamingServicesResponse` | `services` | `StreamingService[]` | yes      | Ordered list of catalog services |
| `StreamingServiceResponse`  | `service`  | `StreamingService`   | yes      | Single created/updated service   |

```text
{
  "services": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Netflix",
      "websiteUrl": "https://www.netflix.com",
      "logoUrl": null,
      "countries": ["BR"],
      "isActive": true,
      "createdAt": "2026-12-07T22:00:00.000Z",
      "updatedAt": "2026-12-07T22:00:00.000Z"
    }
  ]
}
```

#### `ApiErrorResponse` - error envelope

Reuses the existing `AppError` / `errorMiddleware` contract (`{ error: { code, message } }`), localized via `Accept-Language` or `?lang=en|pt-BR`.

| Code               | HTTP | Message key(s)                                                                                                                                                     | Meaning                                                                    |
| ------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | `common.invalidId`, `streamingServices.invalidName`, `streamingServices.invalidWebsiteUrl`, `streamingServices.invalidLogoUrl`, `streamingServices.invalidCountries`, `streamingServices.invalidStatusFilter`, `streamingServices.invalidUpdate` | Invalid UUID parameter, missing/invalid fields, disallowed URL scheme, or empty patch |
| `UNAUTHORIZED`     | 401  | `auth.unauthorized`                                                                                                                                                | Unauthenticated request to `/api/admin/streaming-services*`                |
| `FORBIDDEN`        | 403  | `auth.forbidden`                                                                                                                                                   | Authenticated non-`ADMIN` request to `/api/admin/streaming-services*`      |
| `NOT_FOUND`        | 404  | `streamingServices.notFound`                                                                                                                                       | Target streaming service UUID does not exist                               |
| `CONFLICT`         | 409  | `streamingServices.nameTaken`, `streamingServices.inUse`                                                                                                           | Case-insensitive duplicate name, or physical delete blocked by FK links    |

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "This streaming service is linked to existing records and cannot be deleted. Deactivate it instead."
  }
}
```

#### Database schema: `streaming_services`

| Column        | PostgreSQL Type | Nullable | Default                   | Constraints / Indexes                                                   |
| ------------- | --------------- | -------- | ------------------------- | ----------------------------------------------------------------------- |
| `id`          | `uuid`          | no       | `gen_random_uuid()`       | `PRIMARY KEY`                                                           |
| `name`        | `text`          | no       | -                         | `CHECK (char_length(trim(name)) BETWEEN 1 AND 120)` + `UNIQUE (LOWER(name))` |
| `website_url` | `text`          | no       | -                         | `CHECK (char_length(website_url) <= 2048)`                              |
| `logo_url`    | `text`          | yes      | `NULL`                    | `CHECK (logo_url IS NULL OR char_length(logo_url) <= 2048)`             |
| `countries`   | `text[]`        | no       | `ARRAY['BR']::text[]`     | `CHECK (cardinality(countries) >= 1)`                                   |
| `is_active`   | `boolean`       | no       | `TRUE`                    | Indexed with `LOWER(name)` via `idx_streaming_services_active_name`     |
| `created_at`  | `timestamptz`   | no       | `NOW()`                   | -                                                                       |
| `updated_at`  | `timestamptz`   | no       | `NOW()`                   | -                                                                       |

```sql
CREATE TABLE streaming_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  website_url text NOT NULL CHECK (char_length(website_url) <= 2048),
  logo_url text CHECK (logo_url IS NULL OR char_length(logo_url) <= 2048),
  countries text[] NOT NULL DEFAULT ARRAY['BR']::text[] CHECK (cardinality(countries) >= 1),
  is_active boolean NOT NULL DEFAULT TRUE,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_streaming_services_name_lower ON streaming_services (LOWER(name));
CREATE INDEX idx_streaming_services_active_name ON streaming_services (is_active DESC, LOWER(name) ASC);
```

**Initial seed rows (migration + `resetTestDatabase`):**

| Name          | Website URL                    | Logo URL | Countries | Active |
| ------------- | ------------------------------ | -------- | --------- | ------ |
| `Apple TV+`   | `https://tv.apple.com`         | `null`   | `["BR"]`  | `true` |
| `Disney+`     | `https://www.disneyplus.com`   | `null`   | `["BR"]`  | `true` |
| `Globoplay`   | `https://globoplay.globo.com`  | `null`   | `["BR"]`  | `true` |
| `Max`         | `https://www.max.com`          | `null`   | `["BR"]`  | `true` |
| `Netflix`     | `https://www.netflix.com`      | `null`   | `["BR"]`  | `true` |
| `Prime Video` | `https://www.primevideo.com`   | `null`   | `["BR"]`  | `true` |

### API endpoints

#### Overview

| Method   | Route                                     | Access          | Description                                                        |
| -------- | ----------------------------------------- | --------------- | ------------------------------------------------------------------ |
| `GET`    | `/api/streaming-services`                 | Public          | List active streaming services ordered alphabetically by name      |
| `GET`    | `/api/admin/streaming-services`           | `ADMIN` only    | List all services (active + inactive) with optional status & query |
| `POST`   | `/api/admin/streaming-services`           | `ADMIN` only    | Create a new streaming service                                     |
| `PATCH`  | `/api/admin/streaming-services/:serviceId`| `ADMIN` only    | Update fields or toggle `isActive` on an existing service          |
| `DELETE` | `/api/admin/streaming-services/:serviceId`| `ADMIN` only    | Permanently delete an unreferenced streaming service               |

---

#### `GET /api/streaming-services`

Returns all currently active streaming services (`isActive = true`) ordered alphabetically (`LOWER(name) ASC`) for downstream selection lists and public catalog sections.

**Query parameters**

None required (standard optional `?lang=en|pt-BR` accepted for localized errors).

**Responses**

| Status | Body                        | When                                             |
| ------ | --------------------------- | ------------------------------------------------ |
| `200`  | `StreamingServicesResponse` | Active services retrieved (including empty `[]`) |

**Example - success**

```http
GET /api/streaming-services
```

See `StreamingServicesResponse` under **Data models**.

**Example - empty catalog (all services deactivated)**

```http
GET /api/streaming-services
```

```text
{
  "services": []
}
```

> Inactive services are never returned by `GET /api/streaming-services`. Downstream features referencing historical records join or load the linked service metadata independently.

---

#### `GET /api/admin/streaming-services`

Lists all streaming services (active and inactive) for `ADMIN` catalog management, ordered with active services first (`is_active DESC, LOWER(name) ASC`).

**Query parameters**

| Parameter | Type     | Default | Rules                                                                    |
| --------- | -------- | ------- | ------------------------------------------------------------------------ |
| `status`  | `string` | `all`   | Optional; strictly `all`, `active`, or `inactive`                        |
| `q`       | `string` | -       | Optional substring filter matched case-insensitively against `name` (`ILIKE`) |

**Responses**

| Status | Body                        | When                                        |
| ------ | --------------------------- | ------------------------------------------- |
| `200`  | `StreamingServicesResponse` | Matching services returned (or empty `[]`)  |
| `400`  | `ApiErrorResponse`          | Invalid `status` query value                |
| `401`  | `ApiErrorResponse`          | Caller is not authenticated                 |
| `403`  | `ApiErrorResponse`          | Caller is authenticated without `ADMIN` role |

**Example - success**

```http
GET /api/admin/streaming-services?status=active&q=net
```

See `StreamingServicesResponse` under **Data models**.

**Example - validation error**

```http
GET /api/admin/streaming-services?status=archived
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid streaming service status filter."
  }
}
```

---

#### `POST /api/admin/streaming-services`

Creates a new active streaming service with a server-generated UUID.

**Body**

See `CreateStreamingServiceInput` under **Data models**.

| Parameter    | Type             | Default  | Rules                                                             |
| ------------ | ---------------- | -------- | ----------------------------------------------------------------- |
| `name`       | `string`         | -        | Required, trimmed, 1–120 chars, unique case-insensitively         |
| `websiteUrl` | `string`         | -        | Required, valid `http://` or `https://` URL, max 2048 chars       |
| `logoUrl`    | `string \| null` | `null`   | Optional; valid `http://` or `https://` URL (max 2048) or blank   |
| `countries`  | `string[]`       | `["BR"]` | Optional; non-empty array of ISO 3166-1 alpha-2 codes (`[A-Z]{2}`) |

**Responses**

| Status | Body                       | When                                                             |
| ------ | -------------------------- | ---------------------------------------------------------------- |
| `201`  | `StreamingServiceResponse` | Service created successfully                                     |
| `400`  | `ApiErrorResponse`         | Invalid/missing name, malformed or non-HTTP(S) URL, bad countries |
| `401`  | `ApiErrorResponse`         | Unauthenticated caller                                           |
| `403`  | `ApiErrorResponse`         | Non-`ADMIN` caller                                               |
| `409`  | `ApiErrorResponse`         | Name already exists (case-insensitive match)                     |

**Example - success**

```http
POST /api/admin/streaming-services
```

```text
{
  "service": {
    "id": "8e11b7f4-9c44-4d6f-9b0d-2b4d91a54f01",
    "name": "Viki Rakuten",
    "websiteUrl": "https://www.viki.com",
    "logoUrl": null,
    "countries": ["BR"],
    "isActive": true,
    "createdAt": "2026-12-07T22:15:00.000Z",
    "updatedAt": "2026-12-07T22:15:00.000Z"
  }
}
```

**Example - duplicate name conflict**

```http
POST /api/admin/streaming-services
```

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "A streaming service with this name already exists."
  }
}
```

---

#### `PATCH /api/admin/streaming-services/:serviceId`

Partially updates metadata (`name`, `websiteUrl`, `logoUrl`, `countries`) and/or toggles `isActive` on an existing streaming service.

**Path parameter & Body**

| Parameter   | Type             | Default | Rules                                                                |
| ----------- | ---------------- | ------- | -------------------------------------------------------------------- |
| `serviceId` | `string` (path)  | -       | Required valid UUID                                                  |
| `name`      | `string`         | -       | Optional; trimmed 1–120 chars, unique case-insensitively             |
| `websiteUrl`| `string`         | -       | Optional; valid `http://` or `https://` URL, max 2048 chars          |
| `logoUrl`   | `string \| null` | -       | Optional; valid `http://` or `https://` URL, or `null`/`""` to clear |
| `countries` | `string[]`       | -       | Optional; non-empty array of uppercase ISO-2 codes                   |
| `isActive`  | `boolean`        | -       | Optional boolean (`false` soft-deactivates, `true` reactivates)      |

**Responses**

| Status | Body                       | When                                                  |
| ------ | -------------------------- | ----------------------------------------------------- |
| `200`  | `StreamingServiceResponse` | Service updated                                       |
| `400`  | `ApiErrorResponse`         | Invalid UUID, empty patch, or invalid field values    |
| `401`  | `ApiErrorResponse`         | Unauthenticated caller                                |
| `403`  | `ApiErrorResponse`         | Non-`ADMIN` caller                                    |
| `404`  | `ApiErrorResponse`         | Streaming service UUID not found                      |
| `409`  | `ApiErrorResponse`         | Updated name conflicts with another existing service  |

**Example - deactivate service**

```http
PATCH /api/admin/streaming-services/8e11b7f4-9c44-4d6f-9b0d-2b4d91a54f01
```

```text
{
  "service": {
    "id": "8e11b7f4-9c44-4d6f-9b0d-2b4d91a54f01",
    "name": "Viki Rakuten",
    "websiteUrl": "https://www.viki.com",
    "logoUrl": null,
    "countries": ["BR"],
    "isActive": false,
    "createdAt": "2026-12-07T22:15:00.000Z",
    "updatedAt": "2026-12-07T22:20:00.000Z"
  }
}
```

---

#### `DELETE /api/admin/streaming-services/:serviceId`

Permanently deletes a streaming service only if no downstream table holds a foreign-key reference to it.

**Path parameter**

| Parameter   | Type            | Default | Rules               |
| ----------- | --------------- | ------- | ------------------- |
| `serviceId` | `string` (path) | -       | Required valid UUID |

**Responses**

| Status | Body               | When                                                                  |
| ------ | ------------------ | --------------------------------------------------------------------- |
| `204`  | empty              | Unreferenced service permanently deleted                              |
| `400`  | `ApiErrorResponse` | Invalid UUID format                                                   |
| `401`  | `ApiErrorResponse` | Unauthenticated caller                                                |
| `403`  | `ApiErrorResponse` | Non-`ADMIN` caller                                                    |
| `404`  | `ApiErrorResponse` | Streaming service UUID not found                                      |
| `409`  | `ApiErrorResponse` | Service is referenced by downstream records (`streamingServices.inUse`) |

**Example - delete blocked by foreign key**

```http
DELETE /api/admin/streaming-services/550e8400-e29b-41d4-a716-446655440000
```

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "This streaming service is linked to existing records and cannot be deleted. Deactivate it instead."
  }
}
```

> In the frontend, receiving `409` (`streamingServices.inUse`) displays the localized server error alert inside `AdminStreamingServicesView`, guiding the `ADMIN` to use **Deactivate** instead.

---

## Integration points

- **Existing Authentication & RBAC Middleware (`backend/src/routes/authMiddleware.ts`):** All `/api/admin/streaming-services*` routes reuse `requireAuth` and `requireAdmin`, deriving `req.auth.user.id` solely from the verified HTTP-only session cookie.
- **Existing Frontend Route Guard (`frontend/src/components/auth/AdminRoute.tsx`):** Wraps `/admin/streaming-services` so unauthenticated users redirect to `/login` and `USER`-role accounts see the access-denied state.
- **Future Deliveries 2, 3, and 4 (`prd-user-streaming-subscriptions`, `prd-user-series-watch-streamings`, `prd-series-streaming-availability`):** All three downstream tables will declare `streaming_service_id uuid NOT NULL REFERENCES streaming_services(id) ON DELETE RESTRICT`. Because `StreamingServiceRepository.deleteById` translates PostgreSQL SQLSTATE `23503` into `AppError('CONFLICT', 'streamingServices.inUse')`, deletion protection works automatically across all future deliveries without modifying `StreamingServiceService` or introducing circular table coupling.
- **No External APIs:** This feature does not invoke TVmaze or any third-party streaming API; optional `logoUrl` images are loaded directly by the browser with safe `onError` fallback rendering.

## Testing approach

Follows the project testing pyramid (`Vitest` unit/integration tests with `>= 80%` coverage thresholds in both `backend/` and `frontend/`, plus focused `Playwright` E2E tests in `e2e/`).

### Unit tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                    |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| UT-01 | `streamingServiceValidation`: trims and validates service name length (1–120 chars)                | AC-02, AC-03        | Accepts valid trimmed names; throws `VALIDATION_ERROR` (`streamingServices.invalidName`) on empty/too-long |
| UT-02 | `streamingServiceValidation`: validates required `websiteUrl` and optional `logoUrl` HTTP(S) rules | AC-02, AC-03        | Accepts `http:`/`https:`; normalizes blank/`null` `logoUrl` to `null`; rejects `javascript:`, `data:`, malformed URLs |
| UT-03 | `streamingServiceValidation`: normalizes/deduplicates ISO-2 `countries` and defaults to `["BR"]`   | AC-02, AC-03        | Returns `["BR"]` when omitted on create; uppercases/deduplicates valid ISO-2 codes; rejects empty array or non-ISO-2 |
| UT-04 | `streamingServiceValidation`: validates admin `status` filter (`all`, `active`, `inactive`)        | AC-04               | Returns normalized filter value; throws `VALIDATION_ERROR` (`streamingServices.invalidStatusFilter`) on unknown value |
| UT-05 | `StreamingServiceService.create`: generates UUID, defaults `countries` to `["BR"]`, rejects duplicates | AC-02            | Persists active service with UUID; throws `CONFLICT` (`streamingServices.nameTaken`) on case-insensitive duplicate |
| UT-06 | `StreamingServiceService.update`: applies partial updates, clears `logoUrl`, rejects empty patch & conflicts | AC-03, AC-04 | Updates only provided fields; toggles `isActive`; rejects empty patch (`400`), missing ID (`404`), name collision (`409`) |
| UT-07 | `StreamingServiceService.delete`: deletes unused service, handles missing ID and `inUse` conflict  | AC-05               | Resolves cleanly when unused; throws `NOT_FOUND` on unknown UUID and propagates `CONFLICT` (`streamingServices.inUse`) |
| UT-08 | `StreamingServiceService.listActive` & `listAdmin`: delegates active-only and filtered admin reads | AC-04, AC-06        | Returns active-only list for public reads and filtered full list for admin reads                   |
| UT-09 | `streamingServiceApi`: builds expected URLs, HTTP methods, query params, and locale headers        | AC-02–AC-06         | Sends requests to `/api/streaming-services` and `/api/admin/streaming-services*` with correct envelopes |
| UT-10 | `StreamingServiceLogo`: renders `<img>` when `logoUrl` loads and falls back to monogram on `null` or error | AC-08      | Displays image with descriptive `alt`, switches cleanly to accessible monogram when missing or broken |
| UT-11 | `AdminStreamingServicesView`: renders catalog, filters by name/status, creates, edits, toggles active | AC-02, AC-03, AC-04, AC-08 | Validates inline before submit, updates list after mutations, displays localized `en`/`pt-BR` copy and accessible roles |
| UT-12 | `AdminStreamingServicesView`: opens delete confirmation dialog and surfaces `inUse` error alert    | AC-05, AC-08        | Deletes on confirmation; displays localized conflict alert without crashing when deletion is blocked |

Unit tests for `StreamingServiceService` use a fast in-memory fake implementing `StreamingServiceStore` (no real database). Frontend component tests mock `streamingServiceApi` rather than internal implementation details, asserting visible DOM behavior and ARIA roles.

### Integration tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                    |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| IT-01 | Seed & test-DB reset populate the 6 Brazilian streaming services                                   | AC-01               | `GET /api/streaming-services` returns all 6 seeded services active with UUIDs, `countries: ["BR"]`, `logoUrl: null` |
| IT-02 | `POST /api/admin/streaming-services`: creates service and rejects duplicates/invalid inputs (`en` & `pt-BR`) | AC-02, AC-08 | Returns `201` with persisted row; returns localized `409` on case-insensitive duplicate and `400` on invalid URL/countries |
| IT-03 | `PATCH /api/admin/streaming-services/:id`: updates fields, clears `logoUrl`, rejects name conflict | AC-03               | Persists updates in PostgreSQL; clears `logo_url` to `NULL`; rejects duplicate name with `409` and unknown UUID with `404` |
| IT-04 | Soft-deactivation excludes service from public `GET /api/streaming-services` and keeps it in admin list | AC-04, AC-06   | Deactivated service disappears from `/api/streaming-services`, appears in `/api/admin/streaming-services?status=inactive`, and returns upon reactivation |
| IT-05 | `DELETE /api/admin/streaming-services/:id`: removes unused row and blocks FK-referenced row (`409`) | AC-05              | Returns `204` and deletes unused service; when a temporary test child table holds an `ON DELETE RESTRICT` FK to the service, returns `409` (`streamingServices.inUse`) and preserves the row |
| IT-06 | RBAC boundaries across public read and admin mutation routes                                       | AC-06, AC-07        | Unauthenticated `GET /api/streaming-services` returns `200`; unauthenticated admin routes return `401`; authenticated `USER` admin routes return `403` |
| IT-07 | `GET /api/admin/streaming-services` filters by `status` and case-insensitive `q` with deterministic sort | AC-04         | Returns active services before inactive, sorted alphabetically by name, accurately filtered by `status` and `q` |
| IT-08 | Migration `up` / `down` reversibility and PostgreSQL schema constraints                            | AC-01, AC-02        | `streaming_services` constraints reject empty `countries` or duplicate `LOWER(name)` at DB level; migration rolls back cleanly |

Integration tests live in `backend/src/routes/streamingServiceRoutes.test.ts` (and repository/migration tests as needed), running against isolated `TEST_DATABASE_URL` via `openTestDatabase` / `resetTestDatabase`.

### E2E tests

| ID     | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                    |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| E2E-01 | Admin opens `/admin/streaming-services` and sees seeded catalog; `USER` is denied access           | AC-01, AC-07        | Admin sees header link and all 6 seeded services with `BR` badges; `USER` has no admin link and sees access-denied on direct navigation |
| E2E-02 | Admin creates `"Viki Rakuten"`, sees duplicate error, edits details, and verifies reload persistence | AC-02, AC-03       | Service created and persisted; `"viki rakuten"` rejected inline/from API; edited name/URL/logo persists after page reload |
| E2E-03 | Admin deactivates, filters inactive, verifies active API exclusion, reactivates, and deletes service | AC-04, AC-05, AC-06 | Status badge toggles cleanly; inactive service excluded from `/api/streaming-services`; confirmation dialog permanently removes unused service |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`1280×720` & `375×812`) layout and keyboard navigation  | AC-08               | 100% localized UI in both languages, Escape closes modal, zero horizontal overflow on desktop and mobile |

E2E tests live in `e2e/streaming-services-catalog.spec.ts` and execute via Playwright against the isolated test backend (`:3051`) and Vite frontend (`:5181`) backed by `TEST_DATABASE_URL`.

## Development sequencing

### Build order

1. **Database migration, seed helper & test-DB reset (`1764500000000_streaming-services-catalog.ts`, `streamingServiceSeed.ts`, `testDatabase.ts`):** Establishes the `streaming_services` schema and deterministic Brazilian seed needed by all backend layers and integration tests.
2. **Backend types, message keys & validation (`types/streamingService.ts`, `types/messageKey.ts`, `i18n/*`, `services/streamingServiceValidation.ts`):** Defines contracts, localized error messages, and pure validation logic with unit tests (`UT-01`–`UT-04`).
3. **Backend repository, service & HTTP routes (`data/streamingServiceRowMapper.ts`, `data/streamingServiceRepository.ts`, `services/streamingServiceService.ts`, `routes/streamingServiceRoutes.ts`, `registerApiRouters.ts`):** Implements persistence, business rules, RBAC routing, unit tests (`UT-05`–`UT-08`), and PostgreSQL HTTP integration tests (`IT-01`–`IT-08`).
4. **Frontend types, API client, i18n & hook (`types/streamingService.ts`, `services/streamingServiceApi.ts`, `i18n/streamingServices*.ts`, `hooks/useAdminStreamingServices.ts`):** Builds typed backend access and state management with unit tests (`UT-09`).
5. **Frontend components, view, route & navigation (`StreamingServiceLogo`, `StreamingServiceFilterBar`, `StreamingServiceTable`/`Row`, `StreamingServiceModal`/`FormFields`, `AdminStreamingServicesView`, `App.tsx`, `AccountMenu.tsx`):** Implements the Cyber-Neon admin UI with component tests (`UT-10`–`UT-12`).
6. **Playwright E2E tests & full verification (`e2e/streaming-services-catalog.spec.ts`):** Validates end-to-end flows (`E2E-01`–`E2E-04`), coverage thresholds (`>= 80%`), lint, typecheck, and builds across `backend/`, `frontend/`, and `e2e/`.

### Technical dependencies

- Local PostgreSQL 18.7 container running via `backend/compose.yaml` (`npm run db:up`) with `DATABASE_URL` and `TEST_DATABASE_URL` configured in `backend/.env`.
- Existing authentication and `ADMIN` seeding from `tasks/prd-user-authentication/` (`1764400000000_user-authentication.ts`).
- Built backend (`cd backend && npm run build`) prior to executing `cd e2e && npx playwright test`.

## Monitoring and observability

- **Health check:** Existing `GET /health` probes PostgreSQL connectivity (`SELECT 1`); no new health endpoint is needed.
- **Structured logging (`backend/src/config/logger.ts`):**
  - `logger.info` on successful `ADMIN` catalog mutations: `'Admin created streaming service'`, `'Admin updated streaming service'`, and `'Admin deleted streaming service'` with `{ actorUserId, streamingServiceId }` (and `isActive` on updates).
  - `logger.warn` via existing `errorMiddleware` and `requireAdmin` for `400` validation errors, `403` forbidden access attempts, `404` missing services, and `409` duplicate name / in-use delete conflicts.
  - `logger.error` via existing `errorMiddleware` for unexpected database/server errors (`500`).

## Technical considerations

### Key decisions

- **Split public read vs. admin management routes (`/api/streaming-services` vs. `/api/admin/streaming-services`):** Keeps public read caching/authorization trivial, prevents accidental leakage of inactive services into public responses, and mirrors clean RBAC boundaries where `router.use('/admin/streaming-services', requireAuth, requireAdmin)` protects every admin route by default. *Alternative rejected:* A single `/api/streaming-services` route with conditional `?includeInactive=true` query auth checks would mix public and privileged logic in one handler.
- **Native PostgreSQL `text[]` for `countries`:** Stores uppercase ISO-2 codes natively with `CHECK (cardinality(countries) >= 1)` and trivial future `= ANY(countries)` / GIN indexing when regional filtering is added, avoiding JSON parsing overhead or a premature join table for 2-letter codes.
- **Seed `logo_url = null` with `StreamingServiceLogo` monogram fallback:** Avoids brittle third-party logo URLs breaking in tests or production due to hotlink blocking/CORS while still validating and rendering any `logoUrl` configured by an `ADMIN`.
- **Database FK `23503` translation for delete protection:** Mapping PostgreSQL foreign-key violation (`23503`) inside `StreamingServiceRepository.deleteById` to `AppError('CONFLICT', 'streamingServices.inUse')` guarantees referential safety across Deliveries 2, 3, and 4 automatically without querying future tables from Delivery 1.

### Known risks

- **Broken external `logoUrl` images entered by admins:** External servers may fail, time out, or block hotlinking. *Mitigation:* `StreamingServiceLogo` uses `<img>` `onError` state reset on `logoUrl` change to fall back immediately to a styled monogram badge (and modal preview reflects load failures cleanly).
- **Concurrent duplicate-name creation race:** Two admins submitting the same name simultaneously could pass `findByLowerName` before insert. *Mitigation:* PostgreSQL unique index `idx_streaming_services_name_lower` enforces uniqueness atomically, and `StreamingServiceRepository` maps PostgreSQL error code `23505` to `AppError('CONFLICT', 'streamingServices.nameTaken')`.
- **Test isolation with seeded catalog:** Tests that mutate or delete seeded services could pollute later tests if not reset. *Mitigation:* `resetTestDatabase` truncates `streaming_services` and re-runs `seedStreamingServices(db)` before each integration test suite and E2E run.

### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and applied:
- **Repository separation (`AGENTS.md`, `folder-structure.md`):** Independent `frontend/`, `backend/`, and root `e2e/` directories; no root `package.json`; strict `routes → services → data` (backend) and `views → components/hooks → services` (frontend) layering without circular imports.
- **Code size & cleanliness (`code-standards.md`, `javascript-typescript.md`):** Every `.ts`/`.tsx` file stays `<= 100` lines, every function/component `<= 30` lines, max 3 parameters (using typed input objects), zero comments, zero blank lines inside functions, guard clauses, extracted named constants, strict `===`/`!==`, zero `any`, immutable array/object updates.
- **Node.js practices (`node.md`):** Pure `async/await`, non-blocking I/O, centralized `logger`, no new external npm dependencies required.
- **Testing rules (`tests.md`, `AGENTS.md`):** Vitest unit/integration suites targeting `>= 80%` coverage across backend and frontend, FIRST-compliant tests, plus Playwright E2E coverage in `e2e/`.

### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every new React component (`AdminStreamingServicesView`, `StreamingServiceLogo`, `StreamingServiceFilterBar`, `StreamingServiceTable`, `StreamingServiceRow`, `StreamingServiceModal`, `StreamingServiceFormFields`) will be `<= 30` lines, use explicit props (zero `{...props}` spread), encapsulate HTTP/async state in `useAdminStreamingServices` + `streamingServiceApi`, use `useEffect` strictly for external sync (data fetch / Escape listener), style solely with Tailwind CSS utilities, and include complete ARIA attributes (`aria-labelledby`, `aria-modal`, `aria-invalid`, `aria-describedby`, `aria-busy`, `role="alert"`).
- No deviations from `.agents/skills/react/SKILL.md` are required.

### Relevant and dependent files

#### New files
- `backend/migrations/1764500000000_streaming-services-catalog.ts`
- `backend/src/data/streamingServiceSeed.ts`
- `backend/src/data/streamingServiceRowMapper.ts`
- `backend/src/data/streamingServiceRepository.ts`
- `backend/src/types/streamingService.ts`
- `backend/src/services/streamingServiceValidation.ts`
- `backend/src/services/streamingServiceValidation.test.ts`
- `backend/src/services/streamingServiceService.ts`
- `backend/src/services/streamingServiceService.test.ts`
- `backend/src/routes/streamingServiceRoutes.ts`
- `backend/src/routes/streamingServiceRoutes.test.ts`
- `frontend/src/types/streamingService.ts`
- `frontend/src/services/streamingServiceApi.ts`
- `frontend/src/services/streamingServiceApi.test.ts`
- `frontend/src/hooks/useAdminStreamingServices.ts`
- `frontend/src/components/streaming/StreamingServiceLogo.tsx`
- `frontend/src/components/streaming/StreamingServiceLogo.test.tsx`
- `frontend/src/components/admin/streamingServiceValidation.ts`
- `frontend/src/components/admin/StreamingServiceFilterBar.tsx`
- `frontend/src/components/admin/StreamingServiceRow.tsx`
- `frontend/src/components/admin/StreamingServiceTable.tsx`
- `frontend/src/components/admin/StreamingServiceFormFields.tsx`
- `frontend/src/components/admin/StreamingServiceModal.tsx`
- `frontend/src/views/AdminStreamingServicesView.tsx`
- `frontend/src/views/AdminStreamingServicesView.test.tsx`
- `frontend/src/i18n/streamingServicesEn.ts`
- `frontend/src/i18n/streamingServicesPtBR.ts`
- `e2e/streaming-services-catalog.spec.ts`

#### Modified files
- `backend/src/data/testDatabase.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/App.tsx`
- `frontend/src/components/layout/AccountMenu.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`

#### Referenced / dependent existing files
- `tasks/prd-streaming-services-catalog/prd.md`
- `backend/src/routes/authMiddleware.ts`
- `backend/src/routes/errorMiddleware.ts`
- `backend/src/services/userValidation.ts`
- `frontend/src/components/auth/AdminRoute.tsx`
- `frontend/src/components/common/ConfirmDialog.tsx`
- `frontend/src/hooks/useEscapeKey.ts`
- `frontend/src/services/apiClient.ts`
