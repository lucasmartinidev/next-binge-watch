# Technical Specification

## Summary

This specification defines the full-stack technical architecture for **User Streaming Subscriptions** (Delivery 2 / Use Case 1 of the Streaming Platform Roadmap), derived from [prd.md](prd.md) and building directly on Delivery 1 ([prd-streaming-services-catalog/techspec.md](../prd-streaming-services-catalog/techspec.md)). It introduces a PostgreSQL `user_streaming_subscriptions` table via a reversible `node-pg-migrate` migration with database-enforced status/end-date invariants, date ordering, non-negative pricing, cascading user deletion (`ON DELETE CASCADE`), protected catalog references (`ON DELETE RESTRICT`), and a partial unique index guaranteeing at most one active subscription per `(user_id, streaming_service_id)` while permitting unlimited historical inactive contracts.

To eliminate timezone day-shift bugs on calendar dates (`YYYY-MM-DD`), the backend introduces a reusable `calendarDate.ts` utility computing "today" in a configurable timezone (`APP_TIMEZONE`, defaulting to `America/Sao_Paulo`) with an injectable clock for deterministic tests, and serializes PostgreSQL `DATE` columns explicitly via `TO_CHAR(..., 'YYYY-MM-DD')`. All endpoints under `/api/subscriptions` require authentication (`requireAuth`), isolate strictly by `req.auth.user.id`, separate general edits (`PATCH /api/subscriptions/:subscriptionId`) from explicit inactivation (`PATCH /api/subscriptions/:subscriptionId/inactivate`), and return an aggregate `summary` (active count, estimated monthly spend in `BRL`, and `activeServiceIds` ready for Delivery 3). The frontend adds a protected `/subscriptions` view linked in `Header.tsx`, reusing Delivery 1's `StreamingServiceLogo` and existing `ConfirmDialog`, with full `en`/`pt-BR` localization.

## System architecture

### Component overview

#### Backend (`backend/`)

- **`backend/migrations/1764600000000_user-streaming-subscriptions.ts` (new):** Reversible migration creating `user_streaming_subscriptions`, check constraints (status/end-date invariant, `end_date >= start_date`, non-negative price, 3-letter currency, notes length `<= 500`), partial unique index `idx_user_subscriptions_active_unique`, listing index, and service FK index.
- **`backend/src/data/testDatabase.ts` (modified):** Adds `user_streaming_subscriptions` to `TRUNCATE TABLE ... CASCADE` inside `resetTestDatabase`.
- **`backend/.env.example` (modified):** Documents optional `APP_TIMEZONE=America/Sao_Paulo` configuration for server calendar-date evaluation.
- **`backend/src/config/timezoneConfig.ts` (new):** Reads and validates optional `APP_TIMEZONE` environment variable (defaulting to `'America/Sao_Paulo'`).
- **`backend/src/services/calendarDate.ts` (new):** Shared calendar-date helper (`parseCalendarDate`, `getTodayCalendarDate`) reusable across Deliveries 2, 3, and 4.
- **`backend/src/types/subscription.ts` (new):** Domain and API contracts (`SubscriptionStatus`, `RenewalPeriod`, `SubscriptionServiceSummary`, `UserSubscription`, `SubscriptionSummary`, create/update/inactivate inputs, response envelopes).
- **`backend/src/types/messageKey.ts` (modified):** Adds localized `subscriptions.*` error keys.
- **`backend/src/i18n/enMessages.ts` & `backend/src/i18n/ptBrMessages.ts` (modified):** Adds `en` and `pt-BR` error messages for all `subscriptions.*` keys.
- **`backend/src/data/subscriptionRowMapper.ts` (new):** Pure mapper converting joined PostgreSQL rows (`user_streaming_subscriptions` + `streaming_services`) into display-ready `UserSubscription` DTOs (normalizing numeric `price` to `number | null`).
- **`backend/src/data/subscriptionRepository.ts` (new):** PostgreSQL repository implementing `SubscriptionStore`, using `TO_CHAR(start_date, 'YYYY-MM-DD')` / `TO_CHAR(end_date, 'YYYY-MM-DD')`, deterministic active-first ordering, and SQLSTATE `23505` translation on `idx_user_subscriptions_active_unique` to `AppError('CONFLICT', 'subscriptions.alreadyActive')`.
- **`backend/src/services/subscriptionValidation.ts` (new):** Pure validation and normalization helpers for `startDate`, `endDate`, `renewalPeriod`, `price`, `currency`, `notes`, and status filters.
- **`backend/src/services/subscriptionSummary.ts` (new):** Pure calculation helper computing `SubscriptionSummary` (`activeCount`, `inactiveCount`, `pricedActiveCount`, `unpricedActiveCount`, `estimatedMonthlySpend`, `currency`, `activeServiceIds`).
- **`backend/src/services/subscriptionService.ts` (new):** Domain service orchestrating list + summary, create (active or pre-ended inactive), edit (preserving active/inactive boundaries and disallowing reactivation), explicit inactivation (`endDate` mandatory), delete, and structured audit logging, accepting an injectable clock (`now: () => Date`) and timezone for deterministic testing.
- **`backend/src/routes/subscriptionRoutes.ts` (new):** Express router mounted under `/api` with `router.use('/subscriptions', requireAuth)` exposing `GET /api/subscriptions`, `POST /api/subscriptions`, `PATCH /api/subscriptions/:subscriptionId`, `PATCH /api/subscriptions/:subscriptionId/inactivate`, and `DELETE /api/subscriptions/:subscriptionId`.
- **`backend/src/registerApiRouters.ts` (modified):** Instantiates `SubscriptionRepository` and `SubscriptionService` (injecting `StreamingServiceRepository`) and mounts `createSubscriptionRouter`.

#### Frontend (`frontend/`)

- **`frontend/src/types/subscription.ts` (new):** Frontend TypeScript contracts mirroring backend DTOs and form payloads.
- **`frontend/src/services/subscriptionApi.ts` (new):** HTTP client encapsulating all `/api/subscriptions*` calls through `apiRequest`.
- **`frontend/src/hooks/useSubscriptions.ts` (new):** Custom hook managing subscriptions list, summary, active catalog options, status tab filter, loading/error/busy states, and create/update/inactivate/delete actions.
- **`frontend/src/components/subscriptions/subscriptionValidation.ts` (new):** Pure client-side form validators and local calendar-date helpers (`getLocalTodayDate`, currency/date formatting).
- **`frontend/src/components/subscriptions/SubscriptionSummaryCard.tsx` (new):** Displays active subscription count, estimated monthly spend in `BRL`, and unpriced-plan notice.
- **`frontend/src/components/subscriptions/SubscriptionStatusTabs.tsx` (new):** Accessible filter tabs (`Active`, `Inactive`, `All`) with live counts.
- **`frontend/src/components/subscriptions/SubscriptionCard.tsx` & `SubscriptionList.tsx` (new):** Responsive subscription cards reusing `StreamingServiceLogo`, external service link, catalog-inactive indicator when `!service.isActive`, status & renewal badges, start/end dates, formatted price, notes, and Edit / Inactivate / Delete actions.
- **`frontend/src/components/subscriptions/SubscriptionFormFields.tsx` & `SubscriptionModal.tsx` (new):** Accessible create/edit modal with active-service selector on create, read-only service display on edit, date bounds (`max = today`), renewal period, price (`BRL`), and `0 / 500` notes counter.
- **`frontend/src/components/subscriptions/InactivateSubscriptionModal.tsx` (new):** Dedicated dialog prompting for mandatory `endDate` (`min = startDate`, `max = today`, default today) with irreversible-history explanation.
- **`frontend/src/views/SubscriptionsView.tsx` (new):** Top-level authenticated screen composing header CTA, summary card, status tabs, empty/loading/error states, subscription list, create/edit modal, inactivate modal, and `ConfirmDialog` for deletion.
- **`frontend/src/App.tsx` (modified):** Registers `/subscriptions` inside `ProtectedRoute`.
- **`frontend/src/components/layout/Header.tsx` (modified):** Adds authenticated **Subscriptions** navigation link alongside Watchlist and Collaborations.
- **`frontend/src/i18n/subscriptionsEn.ts`, `frontend/src/i18n/subscriptionsPtBR.ts` (new), `frontend/src/i18n/en.ts`, `frontend/src/i18n/ptBR.ts` (modified):** Complete bilingual dictionary keys for all subscription UI copy and validation hints.

#### E2E (`e2e/`)

- **`e2e/user-streaming-subscriptions.spec.ts` (new):** Playwright suite testing full subscription lifecycle, spend summary, inactivation/history/re-subscription, admin-deactivated service resilience, multi-user isolation, and responsive bilingual UI.

**High-level data flow:**

1. **Dashboard load:** `SubscriptionsView` → `useSubscriptions` → `GET /api/subscriptions` (and `GET /api/streaming-services` for active add options) → `SubscriptionService.listForUser(userId, status)` → `SubscriptionRepository.listAllForUser(userId)` → `calculateSubscriptionSummary` + status filtering → `{ subscriptions, summary }`.
2. **Mutations:** User submits Create / Edit / Inactivate / Delete → `subscriptionApi` → `subscriptionRoutes` (`requireAuth`) → `SubscriptionService` (calendar-date validation via `APP_TIMEZONE` clock, catalog active check on create, ownership check, status invariants) → `SubscriptionRepository` → PostgreSQL `user_streaming_subscriptions`.

## Implementation design

### Primary interfaces

```ts
export type SubscriptionStore = {
  listAllForUser(userId: string): Promise<UserSubscription[]>;
  findByIdForUser(userId: string, subscriptionId: string): Promise<UserSubscription | null>;
  findActiveByUserAndService(userId: string, streamingServiceId: string): Promise<UserSubscription | null>;
  create(input: CreateStoredSubscriptionInput): Promise<UserSubscription>;
  update(input: UpdateStoredSubscriptionInput): Promise<UserSubscription | null>;
  inactivate(input: InactivateStoredSubscriptionInput): Promise<UserSubscription | null>;
  deleteForUser(userId: string, subscriptionId: string): Promise<boolean>;
};
```

```ts
export class SubscriptionService {
  listForUser(input: ListSubscriptionsCommand): Promise<SubscriptionsResponse>;
  create(input: CreateSubscriptionCommand): Promise<UserSubscription>;
  update(input: UpdateSubscriptionCommand): Promise<UserSubscription>;
  inactivate(input: InactivateSubscriptionCommand): Promise<UserSubscription>;
  delete(input: DeleteSubscriptionCommand): Promise<void>;
}
```

```ts
export function listSubscriptions(status: SubscriptionStatusFilter, locale: Locale): Promise<SubscriptionsResponse>;
export function createSubscription(input: CreateSubscriptionInput, locale: Locale): Promise<UserSubscription>;
export function updateSubscription(id: string, patch: UpdateSubscriptionInput, locale: Locale): Promise<UserSubscription>;
export function inactivateSubscription(id: string, endDate: string, locale: Locale): Promise<UserSubscription>;
export function deleteSubscription(id: string, locale: Locale): Promise<void>;
```

### Data models

All backend-to-UI contracts return display-ready camelCase JSON objects. Calendar dates are strictly serialized as `YYYY-MM-DD` strings; optional fields absent in storage are normalized to `null`.

#### `SubscriptionServiceSummary` - embedded streaming platform info on a subscription

| Field        | Type             | Required | Description                                                                   |
| ------------ | ---------------- | -------- | ----------------------------------------------------------------------------- |
| `id`         | `string`         | yes      | Streaming service UUID                                                        |
| `name`       | `string`         | yes      | Streaming service display name                                                |
| `websiteUrl` | `string`         | yes      | Official service website URL                                                  |
| `logoUrl`    | `string \| null` | yes      | Optional logo URL, or `null`                                                  |
| `isActive`   | `boolean`        | yes      | Current catalog active flag (`false` when soft-deactivated by `ADMIN`)        |

```text
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Netflix",
  "websiteUrl": "https://www.netflix.com",
  "logoUrl": null,
  "isActive": true
}
```

#### `UserSubscription` - single user streaming subscription record

| Field                | Type                         | Required | Description                                                               |
| -------------------- | ---------------------------- | -------- | ------------------------------------------------------------------------- |
| `id`                 | `string`                     | yes      | Auto-generated UUID v4 identifier                                         |
| `streamingServiceId` | `string`                     | yes      | Referenced streaming service UUID                                         |
| `service`            | `SubscriptionServiceSummary` | yes      | Joined display metadata from `streaming_services`                         |
| `status`             | `'active' \| 'inactive'`     | yes      | Derived strictly from `endDate` (`null` → `'active'`; set → `'inactive'`) |
| `startDate`          | `string`                     | yes      | Calendar date (`YYYY-MM-DD`), `<= today`                                  |
| `endDate`            | `string \| null`             | yes      | Calendar date (`YYYY-MM-DD`), `>= startDate` and `<= today`, or `null`    |
| `renewalPeriod`      | `'monthly' \| 'yearly'`      | yes      | Subscription billing/renewal cadence                                      |
| `price`              | `number \| null`             | yes      | Optional non-negative decimal amount (up to 2 decimals), or `null`        |
| `currency`           | `string`                     | yes      | Uppercase 3-letter ISO currency code (default `"BRL"`)                    |
| `notes`              | `string \| null`             | yes      | Optional trimmed user notes (`<= 500` chars), or `null`                   |
| `createdAt`          | `string`                     | yes      | ISO-8601 UTC creation timestamp                                           |
| `updatedAt`          | `string`                     | yes      | ISO-8601 UTC last-update timestamp                                        |

```text
{
  "id": "9a7d8f12-3b2c-4e1a-9f80-112233445566",
  "streamingServiceId": "550e8400-e29b-41d4-a716-446655440000",
  "service": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Netflix",
    "websiteUrl": "https://www.netflix.com",
    "logoUrl": null,
    "isActive": true
  },
  "status": "active",
  "startDate": "2026-01-15",
  "endDate": null,
  "renewalPeriod": "monthly",
  "price": 55.9,
  "currency": "BRL",
  "notes": "Standard plan",
  "createdAt": "2026-12-07T22:00:00.000Z",
  "updatedAt": "2026-12-07T22:00:00.000Z"
}
```

#### `SubscriptionSummary` - active portfolio summary

Computed across **all** of the authenticated user's subscriptions regardless of the active `?status=` filter so header totals and Delivery 3 active-service highlights remain accurate in a single response.

| Field                   | Type       | Required | Description                                                                                  |
| ----------------------- | ---------- | -------- | -------------------------------------------------------------------------------------------- |
| `activeCount`           | `number`   | yes      | Total count of active subscriptions for the user                                             |
| `inactiveCount`         | `number`   | yes      | Total count of inactive (historical) subscriptions for the user                              |
| `pricedActiveCount`     | `number`   | yes      | Count of active subscriptions with a non-null `price`                                        |
| `unpricedActiveCount`   | `number`   | yes      | Count of active subscriptions with `price === null`                                          |
| `estimatedMonthlySpend` | `number`   | yes      | Rounded to 2 decimals: `sum(active monthly price) + sum(active yearly price / 12)` in `BRL` |
| `currency`              | `'BRL'`    | yes      | Display currency for the estimated monthly total                                             |
| `activeServiceIds`      | `string[]` | yes      | Distinct `streamingServiceId` UUIDs of the user's currently active subscriptions             |

```text
{
  "activeCount": 3,
  "inactiveCount": 1,
  "pricedActiveCount": 2,
  "unpricedActiveCount": 1,
  "estimatedMonthlySpend": 75.9,
  "currency": "BRL",
  "activeServiceIds": [
    "550e8400-e29b-41d4-a716-446655440000",
    "660e8400-e29b-41d4-a716-446655440001",
    "770e8400-e29b-41d4-a716-446655440002"
  ]
}
```

#### `CreateSubscriptionInput`, `UpdateSubscriptionInput`, `InactivateSubscriptionInput`

| Type                          | Field                | Type                    | Required | Rules                                                                              |
| ----------------------------- | -------------------- | ----------------------- | -------- | ---------------------------------------------------------------------------------- |
| `CreateSubscriptionInput`     | `streamingServiceId` | `string`                | yes      | Valid UUID referencing an existing active (`isActive = true`) streaming service    |
| `CreateSubscriptionInput`     | `startDate`          | `string`                | yes      | Valid `YYYY-MM-DD`, `<= today`                                                     |
| `CreateSubscriptionInput`     | `endDate`            | `string \| null`        | no       | Optional valid `YYYY-MM-DD`, `>= startDate` and `<= today` (sets status `inactive`) |
| `CreateSubscriptionInput`     | `renewalPeriod`      | `'monthly' \| 'yearly'` | yes      | Strictly `'monthly'` or `'yearly'`                                                 |
| `CreateSubscriptionInput`     | `price`              | `number \| null`        | no       | Optional finite number `>= 0` (`<= 99999999.99`, max 2 decimal places)             |
| `CreateSubscriptionInput`     | `currency`           | `string`                | no       | Optional 3-letter uppercase ISO currency code; defaults to `"BRL"`                 |
| `CreateSubscriptionInput`     | `notes`              | `string \| null`        | no       | Optional trimmed text `<= 500` chars (blank normalized to `null`)                  |
| `UpdateSubscriptionInput`     | `startDate`          | `string`                | no       | Valid `YYYY-MM-DD`, `<= today`, and `<= effectiveEndDate` when inactive            |
| `UpdateSubscriptionInput`     | `endDate`            | `string`                | no       | Allowed **only** on already `inactive` records (`>= effectiveStartDate`, `<= today`); clearing to `null`/blank or setting on an active record is rejected |
| `UpdateSubscriptionInput`     | `renewalPeriod`      | `'monthly' \| 'yearly'` | no       | Strictly `'monthly'` or `'yearly'`                                                 |
| `UpdateSubscriptionInput`     | `price`              | `number \| null`        | no       | Valid non-negative number (max 2 decimals) or `null` to clear                      |
| `UpdateSubscriptionInput`     | `notes`              | `string \| null`        | no       | Trimmed text `<= 500` chars, or `null`/blank to clear                              |
| `InactivateSubscriptionInput` | `endDate`            | `string`                | yes      | Required valid `YYYY-MM-DD`, `>= existing.startDate` and `<= today`                |

#### `ApiErrorResponse` - error envelope

| Code               | HTTP | Message key(s)                                                                                                                                                                                                                     | Meaning                                                                    |
| ------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | `common.invalidId`, `subscriptions.serviceInactive`, `subscriptions.invalidStartDate`, `subscriptions.futureStartDate`, `subscriptions.invalidEndDate`, `subscriptions.futureEndDate`, `subscriptions.endDateBeforeStart`, `subscriptions.invalidRenewalPeriod`, `subscriptions.invalidPrice`, `subscriptions.invalidCurrency`, `subscriptions.notesTooLong`, `subscriptions.invalidStatusFilter`, `subscriptions.invalidUpdate`, `subscriptions.cannotReactivate`, `subscriptions.useInactivateEndpoint` | Invalid field/date/price/notes, inactive service on create, reactivation attempt, or endDate passed to general edit on an active subscription |
| `UNAUTHORIZED`     | 401  | `auth.unauthorized`                                                                                                                                                                                                                | Unauthenticated caller                                                     |
| `NOT_FOUND`        | 404  | `subscriptions.notFound`, `streamingServices.notFound`                                                                                                                                                                             | Subscription not found (or owned by another user), or nonexistent service  |
| `CONFLICT`         | 409  | `subscriptions.alreadyActive`, `subscriptions.alreadyInactive`                                                                                                                                                                     | User already holds an active subscription for this service, or subscription is already inactive |

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "You already have an active subscription for this streaming service."
  }
}
```

#### Database schema: `user_streaming_subscriptions`

| Column                 | PostgreSQL Type  | Nullable | Default               | Constraints / Indexes                                                        |
| ---------------------- | ---------------- | -------- | --------------------- | ---------------------------------------------------------------------------- |
| `id`                   | `uuid`           | no       | `gen_random_uuid()`   | `PRIMARY KEY`                                                                |
| `user_id`              | `uuid`           | no       | -                     | `REFERENCES users(id) ON DELETE CASCADE`                                     |
| `streaming_service_id` | `uuid`           | no       | -                     | `REFERENCES streaming_services(id) ON DELETE RESTRICT`                       |
| `status`               | `text`           | no       | `'active'`            | `CHECK (status IN ('active', 'inactive'))`                                   |
| `start_date`           | `date`           | no       | -                     | `CHECK (end_date IS NULL OR end_date >= start_date)`                         |
| `end_date`             | `date`           | yes      | `NULL`                | `CHECK ((status = 'active' AND end_date IS NULL) OR (status = 'inactive' AND end_date IS NOT NULL))` |
| `renewal_period`       | `text`           | no       | -                     | `CHECK (renewal_period IN ('monthly', 'yearly'))`                            |
| `price`                | `numeric(10, 2)` | yes      | `NULL`                | `CHECK (price IS NULL OR price >= 0)`                                        |
| `currency`             | `text`           | no       | `'BRL'`               | `CHECK (currency ~ '^[A-Z]{3}$')`                                            |
| `notes`                | `text`           | yes      | `NULL`                | `CHECK (notes IS NULL OR char_length(notes) <= 500)`                         |
| `created_at`           | `timestamptz`    | no       | `NOW()`               | -                                                                            |
| `updated_at`           | `timestamptz`    | no       | `NOW()`               | -                                                                            |

```sql
CREATE TABLE user_streaming_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  streaming_service_id uuid NOT NULL REFERENCES streaming_services(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  start_date date NOT NULL,
  end_date date,
  renewal_period text NOT NULL CHECK (renewal_period IN ('monthly', 'yearly')),
  price numeric(10, 2) CHECK (price IS NULL OR price >= 0),
  currency text NOT NULL DEFAULT 'BRL' CHECK (currency ~ '^[A-Z]{3}$'),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_user_subscriptions_status_end_date
    CHECK ((status = 'active' AND end_date IS NULL) OR (status = 'inactive' AND end_date IS NOT NULL)),
  CONSTRAINT chk_user_subscriptions_date_order
    CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE UNIQUE INDEX idx_user_subscriptions_active_unique
  ON user_streaming_subscriptions (user_id, streaming_service_id)
  WHERE status = 'active';

CREATE INDEX idx_user_subscriptions_user_order
  ON user_streaming_subscriptions (user_id, status ASC, start_date DESC, end_date DESC);

CREATE INDEX idx_user_subscriptions_service_id
  ON user_streaming_subscriptions (streaming_service_id);
```

### API endpoints

#### Overview

| Method   | Route                                            | Access        | Description                                                         |
| -------- | ------------------------------------------------ | ------------- | ------------------------------------------------------------------- |
| `GET`    | `/api/subscriptions`                             | Authenticated | List authenticated user's subscriptions + active portfolio summary  |
| `POST`   | `/api/subscriptions`                             | Authenticated | Create an active (no `endDate`) or historical inactive subscription |
| `PATCH`  | `/api/subscriptions/:subscriptionId`             | Authenticated | Edit metadata/dates of an owned subscription (no status transition) |
| `PATCH`  | `/api/subscriptions/:subscriptionId/inactivate`  | Authenticated | Inactivate an owned active subscription with mandatory `endDate`    |
| `DELETE` | `/api/subscriptions/:subscriptionId`             | Authenticated | Permanently delete an owned subscription record                     |

---

#### `GET /api/subscriptions`

Lists the authenticated user's subscriptions filtered optionally by status, along with their full `SubscriptionSummary`.

**Query parameters**

| Parameter | Type     | Default | Rules                                          |
| --------- | -------- | ------- | ---------------------------------------------- |
| `status`  | `string` | `all`   | Optional; strictly `all`, `active`, or `inactive` |

**Responses**

| Status | Body                    | When                                          |
| ------ | ----------------------- | --------------------------------------------- |
| `200`  | `SubscriptionsResponse` | Subscriptions and summary returned            |
| `400`  | `ApiErrorResponse`      | Invalid `status` query value                  |
| `401`  | `ApiErrorResponse`      | Unauthenticated caller                        |

**Example - success**

```http
GET /api/subscriptions?status=active
```

```text
{
  "subscriptions": [
    {
      "id": "9a7d8f12-3b2c-4e1a-9f80-112233445566",
      "streamingServiceId": "550e8400-e29b-41d4-a716-446655440000",
      "service": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "name": "Netflix",
        "websiteUrl": "https://www.netflix.com",
        "logoUrl": null,
        "isActive": true
      },
      "status": "active",
      "startDate": "2026-01-15",
      "endDate": null,
      "renewalPeriod": "monthly",
      "price": 55.9,
      "currency": "BRL",
      "notes": "Standard plan",
      "createdAt": "2026-12-07T22:00:00.000Z",
      "updatedAt": "2026-12-07T22:00:00.000Z"
    }
  ],
  "summary": {
    "activeCount": 1,
    "inactiveCount": 0,
    "pricedActiveCount": 1,
    "unpricedActiveCount": 0,
    "estimatedMonthlySpend": 55.9,
    "currency": "BRL",
    "activeServiceIds": ["550e8400-e29b-41d4-a716-446655440000"]
  }
}
```

**Example - empty state**

```http
GET /api/subscriptions
```

```text
{
  "subscriptions": [],
  "summary": {
    "activeCount": 0,
    "inactiveCount": 0,
    "pricedActiveCount": 0,
    "unpricedActiveCount": 0,
    "estimatedMonthlySpend": 0,
    "currency": "BRL",
    "activeServiceIds": []
  }
}
```

> Ordering: active subscriptions appear first sorted by `startDate DESC, createdAt DESC`, followed by inactive subscriptions sorted by `endDate DESC, startDate DESC, createdAt DESC`.

---

#### `POST /api/subscriptions`

Creates a new subscription for the authenticated user. Status is automatically `'active'` when `endDate` is omitted/`null` and `'inactive'` when `endDate` is supplied.

**Body**

See `CreateSubscriptionInput` under **Data models**.

**Responses**

| Status | Body                   | When                                                                          |
| ------ | ---------------------- | ----------------------------------------------------------------------------- |
| `201`  | `SubscriptionResponse` | Subscription created (`{ subscription }`)                                     |
| `400`  | `ApiErrorResponse`     | Future/invalid dates, `endDate < startDate`, inactive service, bad price/notes |
| `401`  | `ApiErrorResponse`     | Unauthenticated caller                                                        |
| `404`  | `ApiErrorResponse`     | Referenced `streamingServiceId` does not exist                                |
| `409`  | `ApiErrorResponse`     | Active subscription already exists for this user and streaming service        |

**Example - success (active subscription)**

```http
POST /api/subscriptions
```

```text
{
  "subscription": {
    "id": "9a7d8f12-3b2c-4e1a-9f80-112233445566",
    "streamingServiceId": "550e8400-e29b-41d4-a716-446655440000",
    "service": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Netflix",
      "websiteUrl": "https://www.netflix.com",
      "logoUrl": null,
      "isActive": true
    },
    "status": "active",
    "startDate": "2026-01-15",
    "endDate": null,
    "renewalPeriod": "monthly",
    "price": 55.9,
    "currency": "BRL",
    "notes": "Standard plan",
    "createdAt": "2026-12-07T22:00:00.000Z",
    "updatedAt": "2026-12-07T22:00:00.000Z"
  }
}
```

**Example - duplicate active conflict**

```http
POST /api/subscriptions
```

```text
{
  "error": {
    "code": "CONFLICT",
    "message": "You already have an active subscription for this streaming service."
  }
}
```

---

#### `PATCH /api/subscriptions/:subscriptionId`

Updates editable fields (`startDate`, `renewalPeriod`, `price`, `notes`, and—for already inactive records only—`endDate`) of an owned subscription without changing its `status`.

**Path parameter & Body**

| Parameter        | Type            | Default | Rules                                                                              |
| ---------------- | --------------- | ------- | ---------------------------------------------------------------------------------- |
| `subscriptionId` | `string` (path) | -       | Required valid UUID                                                                |
| `startDate`      | `string`        | -       | Optional valid `YYYY-MM-DD`, `<= today`, `<= effectiveEndDate`                     |
| `endDate`        | `string`        | -       | Allowed only on already `inactive` records (`>= effectiveStartDate`, `<= today`); `null`/blank rejected (`subscriptions.cannotReactivate`); passing `endDate` on an active subscription rejected (`subscriptions.useInactivateEndpoint`) |
| `renewalPeriod`  | `string`        | -       | Optional `'monthly'` or `'yearly'`                                                 |
| `price`          | `number \| null`| -       | Optional non-negative decimal (max 2 decimals) or `null` to clear                  |
| `notes`          | `string \| null`| -       | Optional trimmed text `<= 500` chars or `null`/blank to clear                      |

**Responses**

| Status | Body                   | When                                                                          |
| ------ | ---------------------- | ----------------------------------------------------------------------------- |
| `200`  | `SubscriptionResponse` | Subscription updated (`{ subscription }`)                                     |
| `400`  | `ApiErrorResponse`     | Empty patch, invalid fields/dates, reactivation attempt, or `endDate` on active |
| `401`  | `ApiErrorResponse`     | Unauthenticated caller                                                        |
| `404`  | `ApiErrorResponse`     | Subscription not found or owned by another user                               |

**Example - reactivation blocked**

```http
PATCH /api/subscriptions/9a7d8f12-3b2c-4e1a-9f80-112233445566
```

```text
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Inactive subscriptions cannot be reactivated. Create a new subscription instead."
  }
}
```

---

#### `PATCH /api/subscriptions/:subscriptionId/inactivate`

Explicitly inactivates an owned active subscription by recording its mandatory `endDate`.

**Path parameter & Body**

| Parameter        | Type            | Default | Rules                                                        |
| ---------------- | --------------- | ------- | ------------------------------------------------------------ |
| `subscriptionId` | `string` (path) | -       | Required valid UUID                                          |
| `endDate`        | `string`        | -       | Required valid `YYYY-MM-DD`, `>= existing.startDate`, `<= today` |

**Responses**

| Status | Body                   | When                                                          |
| ------ | ---------------------- | ------------------------------------------------------------- |
| `200`  | `SubscriptionResponse` | Subscription transitioned to `inactive` with `endDate` saved  |
| `400`  | `ApiErrorResponse`     | Missing/invalid/future `endDate` or `endDate < startDate`     |
| `401`  | `ApiErrorResponse`     | Unauthenticated caller                                        |
| `404`  | `ApiErrorResponse`     | Subscription not found or owned by another user               |
| `409`  | `ApiErrorResponse`     | Subscription is already inactive                              |

**Example - success**

```http
PATCH /api/subscriptions/9a7d8f12-3b2c-4e1a-9f80-112233445566/inactivate
```

```text
{
  "subscription": {
    "id": "9a7d8f12-3b2c-4e1a-9f80-112233445566",
    "streamingServiceId": "550e8400-e29b-41d4-a716-446655440000",
    "service": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Netflix",
      "websiteUrl": "https://www.netflix.com",
      "logoUrl": null,
      "isActive": true
    },
    "status": "inactive",
    "startDate": "2026-01-15",
    "endDate": "2026-12-07",
    "renewalPeriod": "monthly",
    "price": 55.9,
    "currency": "BRL",
    "notes": "Standard plan",
    "createdAt": "2026-12-07T22:00:00.000Z",
    "updatedAt": "2026-12-07T22:10:00.000Z"
  }
}
```

---

#### `DELETE /api/subscriptions/:subscriptionId`

Permanently deletes an owned subscription record.

**Path parameter**

| Parameter        | Type            | Default | Rules               |
| ---------------- | --------------- | ------- | ------------------- |
| `subscriptionId` | `string` (path) | -       | Required valid UUID |

**Responses**

| Status | Body               | When                                            |
| ------ | ------------------ | ----------------------------------------------- |
| `204`  | empty              | Subscription deleted                            |
| `400`  | `ApiErrorResponse` | Invalid UUID format                             |
| `401`  | `ApiErrorResponse` | Unauthenticated caller                          |
| `404`  | `ApiErrorResponse` | Subscription not found or owned by another user |

---

## Integration points

- **Delivery 1 (`prd-streaming-services-catalog`):**
  - `user_streaming_subscriptions.streaming_service_id` declares `REFERENCES streaming_services(id) ON DELETE RESTRICT`, activating Delivery 1's `409 streamingServices.inUse` delete guard automatically when any subscription references a service.
  - `SubscriptionService.create` reads `StreamingServiceStore.findById` to ensure the chosen service exists and `isActive === true`.
  - Frontend `SubscriptionCard` and `SubscriptionModal` reuse `StreamingServiceLogo` and `listActiveStreamingServices` from Delivery 1.
- **Delivery 3 (`prd-user-series-watch-streamings`) & Delivery 4 (`prd-series-streaming-availability`):**
  - `GET /api/subscriptions` exposes `summary.activeServiceIds` (and `SubscriptionStore.listAllForUser` / active service ID query can be injected server-side) so Deliveries 3 and 4 can highlight the user's actively subscribed platforms without duplicating subscription rules.
- **Authentication & Isolation:** Reuses `requireAuth` and `ProtectedRoute`; `userId` is always sourced from `req.auth.user.id`.

## Testing approach

Follows the project testing pyramid (`Vitest` unit/integration suites enforcing `>= 80%` coverage in `backend/` and `frontend/`, plus `Playwright` E2E tests in `e2e/`).

### Unit tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| UT-01 | `calendarDate`: validates real `YYYY-MM-DD` dates and computes today in configured `APP_TIMEZONE`  | AC-01, AC-02, AC-03 | Rejects `2026-02-30` and ISO timestamps; returns `America/Sao_Paulo` date accurately at 22:30 BRT (next day in UTC) |
| UT-02 | `subscriptionValidation`: validates `startDate`/`endDate` bounds (`<= today`, `endDate >= startDate`) | AC-01, AC-02, AC-03 | Rejects future dates and inverted ranges with specific `subscriptions.*` error keys                 |
| UT-03 | `subscriptionValidation`: validates `renewalPeriod`, optional `price`, `currency`, `notes`, status filter | AC-01, AC-05 | Normalizes blank `notes` to `null`; rejects negative/`>2`-decimal price, notes `>500` chars, bad currency/period |
| UT-04 | `calculateSubscriptionSummary`: sums active monthly + yearly/12, counts unpriced, excludes inactive | AC-06              | Computes `R$ 55.90 + R$ 240.00/12 = 75.9`, `activeCount: 3`, `pricedActiveCount: 2`, `unpricedActiveCount: 1`, `activeServiceIds` |
| UT-05 | `SubscriptionService.create`: creates active (no `endDate`) and pre-ended inactive subscriptions   | AC-01, AC-02        | Generates UUID, derives `status` strictly from `endDate`, rejects nonexistent (`404`) or inactive (`400`) service |
| UT-06 | `SubscriptionService.create`: blocks duplicate active subscription and allows re-subscription after inactive | AC-04     | Rejects second active for same service (`409`); succeeds when prior records are all `inactive`      |
| UT-07 | `SubscriptionService.update`: edits active/inactive fields, blocks reactivation and `endDate` on active | AC-04, AC-05   | Persists valid edits; rejects clearing `endDate` (`cannotReactivate`) and passing `endDate` on active (`useInactivateEndpoint`) |
| UT-08 | `SubscriptionService.inactivate`: requires valid `endDate` (`>= startDate`, `<= today`) and blocks already inactive | AC-03, AC-07 | Transitions `active -> inactive`; works on admin-deactivated services; rejects already inactive (`409`) |
| UT-09 | `SubscriptionService.delete`: removes owned record and throws `404` when missing/unowned           | AC-05, AC-08        | Deletes owned record; throws `NOT_FOUND` when absent or owned by another user                       |
| UT-10 | `subscriptionApi`: invokes expected `/api/subscriptions*` endpoints with `PATCH` for edit and inactivate | AC-01–AC-06   | Sends `GET`, `POST`, `PATCH /:id`, `PATCH /:id/inactivate`, `DELETE /:id` with locale headers       |
| UT-11 | `SubscriptionSummaryCard`: formats `BRL` estimated monthly spend and unpriced count in `en` and `pt-BR` | AC-06, AC-08   | Renders accurate localized spend total and count badges                                             |
| UT-12 | `SubscriptionsView`: renders active/inactive tabs, creates active & historical entries, edits, inactivates, deletes | AC-01–AC-08 | Validates inline before submit, enforces mandatory `endDate` in inactivate modal, updates summary live, meets ARIA semantics |

Service unit tests use fast in-memory fakes for `SubscriptionStore` and `StreamingServiceStore` plus an injected fixed clock (`() => new Date('2026-12-07T23:30:00-03:00')`).

### Integration tests

| ID    | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| IT-01 | `POST /api/subscriptions`: creates active & historical inactive rows and rejects invalid/future inputs | AC-01, AC-02    | Returns `201` with `YYYY-MM-DD` strings and derived status; rejects future dates, `endDate < startDate`, inactive service (`400`) |
| IT-02 | `PATCH /api/subscriptions/:id/inactivate`: transitions active -> inactive with mandatory `endDate` | AC-03               | Persists `status = 'inactive'` and `endDate`; rejects missing/future/`< startDate` `endDate` (`400`) and already inactive (`409`) |
| IT-03 | Active uniqueness partial index & re-subscription history preservation                             | AC-04               | Rejects 2nd active subscription for same service (`409`); allows new active after inactivation; rejects reactivation via `PATCH /:id` (`400`) |
| IT-04 | `PATCH /api/subscriptions/:id` & `DELETE /api/subscriptions/:id`: edits and removes owned rows     | AC-05               | Persists edits to `startDate`/`renewalPeriod`/`price`/`notes`/`endDate` (inactive only); deletes row (`204`) |
| IT-05 | `GET /api/subscriptions`: filters by `status`, orders active-first, and computes `summary` + `activeServiceIds` | AC-06 | Returns exact `estimatedMonthlySpend: 75.9`, counts, and `activeServiceIds` regardless of active `?status=` filter |
| IT-06 | Resilience when `ADMIN` deactivates service + Delivery 1 `DELETE` blocked by `ON DELETE RESTRICT`  | AC-07               | Existing subscription remains readable/editable/inactivatable/deletable; new create for inactive service fails (`400`); admin delete of referenced service returns `409 streamingServices.inUse` |
| IT-07 | Multi-user isolation & unauthenticated access rejection                                            | AC-08               | Unauthenticated calls return `401`; `User B` sees zero rows from `User A` and receives `404` on `User A`'s subscription ID |
| IT-08 | Migration `up` / `down` reversibility and PostgreSQL check/unique constraints                      | AC-01, AC-04        | DB rejects inconsistent `status`/`end_date`, `end_date < start_date`, negative price, and duplicate active rows; `down` drops table cleanly |

Integration tests live in `backend/src/routes/subscriptionRoutes.test.ts` (and migration/constraint test) executing against isolated `TEST_DATABASE_URL`.

### E2E tests

| ID     | Test case name                                                                                     | Acceptance criteria | Expected result                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| E2E-01 | User creates active monthly & yearly subscriptions + historical inactive contract and verifies monthly spend summary | AC-01, AC-02, AC-06 | Active and inactive tabs show accurate entries; summary displays `R$ 75,90` monthly equivalent and unpriced note |
| E2E-02 | User tries duplicate active subscription (blocked), inactivates active with `endDate`, and re-subscribes preserving history | AC-03, AC-04 | Conflict alert shown; inactivation moves contract to Inactive history; new active contract created cleanly alongside history |
| E2E-03 | User edits & deletes a subscription; admin-deactivated service stays manageable on existing contract | AC-05, AC-07      | Edits persist across reload; delete dialog removes entry; deactivated service hidden in Add selector while existing card stays editable/inactivatable |
| E2E-04 | Multi-user isolation (`User A` vs `User B`), bilingual `en`/`pt-BR`, and responsive `1280×720` / `375×812` layout | AC-08 | `User B` starts with empty `/subscriptions`; unauthenticated redirects to `/login`; zero horizontal overflow and localized labels in both languages |

E2E tests live in `e2e/user-streaming-subscriptions.spec.ts` and execute via Playwright against the isolated test stack (`:3051` / `:5181`).

## Development sequencing

### Build order

1. **Migration, timezone config & calendar-date helper (`1764600000000_user-streaming-subscriptions.ts`, `testDatabase.ts`, `.env.example`, `timezoneConfig.ts`, `calendarDate.ts`):** Establishes PostgreSQL schema/invariants and timezone-safe date handling (`UT-01`, `IT-08`).
2. **Backend types, i18n messages, validation & summary helper (`types/subscription.ts`, `messageKey.ts`, `i18n/*`, `subscriptionValidation.ts`, `subscriptionSummary.ts`):** Implements pure business rules and unit tests (`UT-02`–`UT-04`).
3. **Backend repository, service & routes (`subscriptionRowMapper.ts`, `subscriptionRepository.ts`, `subscriptionService.ts`, `subscriptionRoutes.ts`, `registerApiRouters.ts`):** Implements persistence, service logic, HTTP routes, unit tests (`UT-05`–`UT-09`), and PostgreSQL integration tests (`IT-01`–`IT-07`).
4. **Frontend types, API client, i18n dictionaries & hook (`types/subscription.ts`, `subscriptionApi.ts`, `i18n/subscriptions*.ts`, `useSubscriptions.ts`):** Builds backend integration and hook state (`UT-10`).
5. **Frontend components, `/subscriptions` view, route & Header link (`SubscriptionSummaryCard`, `SubscriptionStatusTabs`, `SubscriptionCard`/`List`, `SubscriptionModal`/`FormFields`, `InactivateSubscriptionModal`, `SubscriptionsView`, `App.tsx`, `Header.tsx`):** Implements the Cyber-Neon UI with component tests (`UT-11`–`UT-12`) and lint/typecheck/build checks.
6. **Playwright E2E suite & full regression verification (`e2e/user-streaming-subscriptions.spec.ts`):** Validates end-to-end flows (`E2E-01`–`E2E-04`) across `backend/`, `frontend/`, and `e2e/`.

### Technical dependencies

- **Prerequisite:** Delivery 1 (`tasks/prd-streaming-services-catalog/`) must be implemented first (provides `streaming_services` table, `StreamingServiceRepository`, `GET /api/streaming-services`, `listActiveStreamingServices`, and `StreamingServiceLogo`).
- Running PostgreSQL 18.7 (`backend/compose.yaml`) with `DATABASE_URL` and `TEST_DATABASE_URL`.

## Monitoring and observability

- **Structured logging (`backend/src/config/logger.ts`):**
  - `logger.info` on successful mutations: `'User created subscription'`, `'User updated subscription'`, `'User inactivated subscription'`, `'User deleted subscription'` with `{ userId, subscriptionId, streamingServiceId }` (never logging free-text `notes` or financial `price` values).
  - `logger.warn` / `logger.error` handled consistently by `errorMiddleware` for `4xx` domain/validation/conflict errors and `500` server errors.

## Technical considerations

### Key decisions

- **Dedicated `PATCH /api/subscriptions/:id/inactivate` separate from `PATCH /api/subscriptions/:id`:** Makes the irreversible `active → inactive` transition explicit in HTTP semantics and prevents accidental status transitions or reactivation via general field edits while keeping both partial-update operations consistently on `PATCH`.
- **Configurable `APP_TIMEZONE` (default `America/Sao_Paulo`) with injectable clock:** Prevents false "future date" rejections when Brazilian users enter today's date between 21:00 and 23:59 BRT (when UTC has already rolled to the next day), while keeping unit/integration tests 100% deterministic without clock flakiness.
- **`TO_CHAR(date_col, 'YYYY-MM-DD')` in SQL selects:** Prevents `node-postgres` from converting `DATE` values into host-local JS `Date` instances, guaranteeing exact `YYYY-MM-DD` round-trips across any server/browser timezone.
- **Database-enforced partial unique index (`WHERE status = 'active'`) + check constraints:** Guarantees per-service active uniqueness and `status`/`end_date` consistency atomically even under concurrent requests.

### Known risks

- **Browser vs. server timezone edge around midnight:** A user in a timezone ahead of `APP_TIMEZONE` could momentarily select their local "today" while the server still considers it tomorrow. *Mitigation:* `APP_TIMEZONE` defaults to `America/Sao_Paulo` matching the initial `BR` target audience and is configurable via environment variable; frontend date pickers use the browser's local calendar date for `max` and surface clear server validation feedback if mismatched.
- **Floating-point rounding in yearly/12 spend calculations:** Summing `yearlyPrice / 12` across multiple subscriptions in IEEE-754 floating point can yield artifacts like `75.89999999999999`. *Mitigation:* `calculateSubscriptionSummary` rounds the final monthly total cleanly to 2 decimal places (`Math.round((total + Number.EPSILON) * 100) / 100`).

### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read and applied:
- **Repository separation (`AGENTS.md`, `folder-structure.md`):** Independent `frontend/`, `backend/`, and root `e2e/` directories; strict `routes → services → data` and `views → components/hooks → services` layering without circular dependencies.
- **Code standards (`code-standards.md`, `javascript-typescript.md`):** Every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, max 3 parameters, zero comments, zero blank lines inside functions, extracted named constants, guard clauses, strict `===`/`!==`, zero `any`, immutable updates.
- **Node.js rules (`node.md`):** Pure `async/await`, `dotenv` env loading for optional `APP_TIMEZONE` documented in `backend/.env.example`, centralized `logger` without logging personal notes/prices, zero new npm dependencies.
- **Testing rules (`tests.md`, `AGENTS.md`):** FIRST-compliant Vitest unit/integration tests (`>= 80%` coverage) with injectable clock for repeatability + Playwright E2E coverage.

### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every new React component (`SubscriptionsView`, `SubscriptionSummaryCard`, `SubscriptionStatusTabs`, `SubscriptionCard`, `SubscriptionList`, `SubscriptionModal`, `SubscriptionFormFields`, `InactivateSubscriptionModal`) stays `<= 30` lines, uses explicit props (zero `{...props}` spread), isolates HTTP/state in `subscriptionApi` + `useSubscriptions`, avoids unnecessary `useEffect`/`useMemo`, uses Tailwind CSS utilities exclusively, and provides full WCAG 2.1 Level AA ARIA semantics (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-modal`, `aria-invalid`, `aria-describedby`, `role="alert"`).
- No deviations from `.agents/skills/react/SKILL.md` are required.

### Relevant and dependent files

#### New files
- `backend/migrations/1764600000000_user-streaming-subscriptions.ts`
- `backend/src/config/timezoneConfig.ts`
- `backend/src/services/calendarDate.ts`
- `backend/src/services/calendarDate.test.ts`
- `backend/src/types/subscription.ts`
- `backend/src/data/subscriptionRowMapper.ts`
- `backend/src/data/subscriptionRepository.ts`
- `backend/src/services/subscriptionValidation.ts`
- `backend/src/services/subscriptionValidation.test.ts`
- `backend/src/services/subscriptionSummary.ts`
- `backend/src/services/subscriptionSummary.test.ts`
- `backend/src/services/subscriptionService.ts`
- `backend/src/services/subscriptionService.test.ts`
- `backend/src/routes/subscriptionRoutes.ts`
- `backend/src/routes/subscriptionRoutes.test.ts`
- `frontend/src/types/subscription.ts`
- `frontend/src/services/subscriptionApi.ts`
- `frontend/src/services/subscriptionApi.test.ts`
- `frontend/src/hooks/useSubscriptions.ts`
- `frontend/src/components/subscriptions/subscriptionValidation.ts`
- `frontend/src/components/subscriptions/SubscriptionSummaryCard.tsx`
- `frontend/src/components/subscriptions/SubscriptionStatusTabs.tsx`
- `frontend/src/components/subscriptions/SubscriptionCard.tsx`
- `frontend/src/components/subscriptions/SubscriptionList.tsx`
- `frontend/src/components/subscriptions/SubscriptionFormFields.tsx`
- `frontend/src/components/subscriptions/SubscriptionModal.tsx`
- `frontend/src/components/subscriptions/InactivateSubscriptionModal.tsx`
- `frontend/src/views/SubscriptionsView.tsx`
- `frontend/src/views/SubscriptionsView.test.tsx`
- `frontend/src/i18n/subscriptionsEn.ts`
- `frontend/src/i18n/subscriptionsPtBR.ts`
- `e2e/user-streaming-subscriptions.spec.ts`

#### Modified files
- `backend/.env.example`
- `backend/src/data/testDatabase.ts`
- `backend/src/types/messageKey.ts`
- `backend/src/i18n/enMessages.ts`
- `backend/src/i18n/ptBrMessages.ts`
- `backend/src/registerApiRouters.ts`
- `frontend/src/App.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`

#### Referenced / dependent existing files
- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `backend/src/data/streamingServiceRepository.ts` (from Delivery 1)
- `backend/src/routes/authMiddleware.ts`
- `backend/src/routes/errorMiddleware.ts`
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (from Delivery 1)
- `frontend/src/components/auth/ProtectedRoute.tsx`
- `frontend/src/components/common/ConfirmDialog.tsx`
- `frontend/src/hooks/useEscapeKey.ts`
- `frontend/src/services/streamingServiceApi.ts` (from Delivery 1)
