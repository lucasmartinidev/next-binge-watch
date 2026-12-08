# Product Requirements Document (PRD)

## Overview

Many TV series viewers subscribe to multiple streaming platforms over time—rotating services monthly or annually, canceling plans when they finish a show, and later re-subscribing—yet **NEXT BINGE WATCH** currently has no way for authenticated users to keep track of which streaming services they pay for, when each contract began or ended, or how much they spend each month.

This feature (Delivery 2 / Use Case 1 of the Streaming Platform Roadmap) builds on the administrator-managed Streaming Services Catalog (`tasks/prd-streaming-services-catalog/prd.md`) to introduce **Personal Streaming Subscriptions**. Every authenticated user gets a private `/subscriptions` workspace to register and manage their streaming contracts with a generated UUID, required non-future start date, renewal period (`monthly` or `yearly`), optional non-future end date (which automatically determines `active` vs. `inactive` status), optional price (defaulting to `BRL`) with an estimated monthly spend summary, and optional notes. Users can maintain full contract history across cancellations and re-subscriptions while enforcing at most one active subscription per streaming service per user.

## Objectives

### Business and Product Goals
- Enable every authenticated user to track their current and past streaming service subscriptions in one private workspace.
- Enforce clean contract-date and status invariants so active vs. inactive state is always consistent with the presence of an end date.
- Give users immediate financial visibility into their active streaming portfolio through optional pricing and an estimated monthly spend summary.
- Provide accurate active-subscription context that Delivery 3 (`prd-user-series-watch-streamings`) can use to highlight the user's subscribed services when tracking series.

### Success Criteria and Key Metrics
- **Complete User Isolation:** 0% cross-user leakage—every authenticated user views, creates, updates, inactivates, and deletes strictly their own subscriptions; unauthenticated callers are rejected (`401`).
- **Invariant & Date Validation Accuracy:** 100% of create, edit, and inactivate operations enforce non-future `startDate` and `endDate`, `endDate >= startDate`, status consistency (`active` iff `endDate` is empty; `inactive` iff `endDate` is set), and no reactivation of inactive records.
- **Per-Service Active Uniqueness:** 100% of attempts to hold more than one active subscription for the same streaming service by the same user are prevented, while unlimited inactive historical records for that service are supported.
- **Accurate Monthly Spend Summary:** 100% of active subscriptions with a recorded price are accurately aggregated into the estimated monthly total (monthly prices at face value plus yearly prices divided by 12).
- **Responsiveness, Localization & Accessibility:** 95% of subscription read/write operations complete within 500 ms locally; 100% of labels, currency/date displays, and errors are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Register Active Subscription):** As an authenticated user, I want to add a streaming subscription by picking an active platform from the catalog and providing its start date, renewal period (`monthly` or `yearly`), and optional price and notes so that it appears immediately as an active subscription.
- **US2 (Register Historical Inactive Subscription):** As an authenticated user, I want to optionally provide an end date when creating a subscription so that I can record a past contract directly in my inactive history without creating it active first.
- **US3 (Inactivate Subscription with Mandatory End Date):** As an authenticated user, I want to inactivate an active subscription by providing the contract end date (not in the future and not before the start date) so that it moves to my inactive history with an accurate end date.
- **US4 (Re-Subscribe Later with History Preserved):** As an authenticated user who previously canceled a streaming service, I want to create a new active subscription for that same service months later while keeping my previous canceled contract in my history (without reactivating the old record).
- **US5 (Edit & Delete Subscriptions):** As an authenticated user, I want to edit a subscription's dates, renewal period, price, or notes to fix mistakes, or delete an accidental entry after confirmation, so that my records stay accurate.
- **US6 (Estimated Monthly Spend Summary):** As an authenticated user, I want to see a clear summary of my active subscription count and estimated monthly cost (converting annual plans to their monthly equivalent) so that I understand what I currently spend on streaming.
- **US7 (Resilience When Admin Deactivates a Service):** As an authenticated user who subscribed to a streaming service that an `ADMIN` later deactivates in the catalog, I want my existing subscription to remain visible, editable, inactivatable, and deletable, while the deactivated service no longer appears as an option for brand-new subscriptions.

## Core features

### 1. Subscription Entity, Status Derivation & Date Validation
Stores personal streaming contract records with strict, unambiguous business invariants.

At a high level, each subscription belongs to a single authenticated user and references a streaming service from Delivery 1. Status is never ambiguous: if no end date is set, the subscription is `active`; if an end date is set, the subscription is `inactive`.

- **FR1:** Each subscription record must store:
  - **ID:** Auto-generated unique UUID identifier.
  - **Owner:** Authenticated user ID derived solely from the server-verified session.
  - **Streaming Service:** Reference to a catalog streaming service (`streamingServiceId`). Creating a new subscription must require the referenced service to exist and be currently active (`isActive = true`).
  - **Start Date (`startDate`):** Required calendar date (`YYYY-MM-DD`); must not be in the future (`startDate <= today`).
  - **End Date (`endDate`):** Optional calendar date (`YYYY-MM-DD`) on creation; when provided, must not be in the future (`endDate <= today`) and must satisfy `endDate >= startDate`.
  - **Status (`status`):** Strictly `'active'` when `endDate` is `null`, and `'inactive'` when `endDate` is provided.
  - **Renewal Period (`renewalPeriod`):** Required, strictly `'monthly'` or `'yearly'`.
  - **Price (`price`) & Currency (`currency`):** Optional decimal amount `>= 0` (up to 2 decimal places) paired with an ISO currency code defaulting to `'BRL'`.
  - **Notes (`notes`):** Optional free-text string, trimmed, maximum 500 characters (empty string normalized to `null`).
  - **Timestamps:** Creation and last-updated timestamps.
- **FR2:** Future dates in `startDate` or `endDate`, `endDate < startDate`, negative prices, invalid renewal periods, or notes exceeding 500 characters must be rejected with clear localized validation errors.

### 2. Per-Service Active Uniqueness & Contract History
Allows users to track multiple contract periods across time while preventing duplicate active contracts for the same platform.

- **FR3:** A user may have at most **one active subscription** per streaming service at any given time; attempting to create a second active subscription for a service the user already actively subscribes to must be rejected with a localized conflict error.
- **FR4:** A user may have **multiple inactive subscriptions** for the same streaming service (representing historical periods), and may create a new active subscription for a service that only has inactive historical subscriptions.
- **FR5:** Inactive subscriptions **cannot be reactivated** (clearing `endDate` on an inactive subscription must be rejected with a localized error); re-subscribing always creates a new subscription record with its own UUID and `startDate`.

### 3. Subscription Lifecycle Actions (Create, Edit, Inactivate, Delete)
Provides full personal management over subscription records.

- **FR6:** Authenticated users must be able to create a new subscription selecting from currently active catalog services; if `endDate` is omitted, the subscription starts as `active`; if `endDate` is supplied, the subscription is created directly as `inactive`.
- **FR7:** Authenticated users must be able to edit an existing subscription's `startDate`, `renewalPeriod`, `price`, `notes`, and—when already inactive—its `endDate`, enforcing all date/price/notes validations (`endDate` cannot be cleared once set; changing `streamingServiceId` is not required/allowed on edit—users delete and recreate if they picked the wrong platform).
- **FR8:** Authenticated users must be able to **inactivate** an active subscription via a dedicated action that **mandatorily requires `endDate`** (`startDate <= endDate <= today`), transitioning `status` from `active` to `inactive`.
- **FR9:** Authenticated users must be able to permanently delete any of their own subscription records after an explicit confirmation dialog.
- **FR10:** If a streaming service is later deactivated by an `ADMIN` in Delivery 1, existing user subscriptions referencing that service must continue to display the service's name, logo/fallback, and website link (with an optional subtle indicator if catalog-inactive) and remain editable, inactivatable, and deletable.

### 4. Subscriptions Dashboard, Filtering & Estimated Monthly Spend Summary
Gives users an organized overview of their active contracts, historical contracts, and estimated monthly spending.

- **FR11:** The `/subscriptions` view must display the user's subscriptions with status filtering (`Active`, `Inactive`, `All` — defaulting to showing active contracts prominently and historical inactive contracts clearly separated or toggleable), ordered with active contracts first (most recently started first) followed by inactive contracts (most recently ended first).
- **FR12:** The `/subscriptions` view must display a summary card showing:
  - Total count of active subscriptions.
  - Estimated monthly spend across active subscriptions in `BRL`, calculated as the sum of `price` for active `monthly` subscriptions plus `price / 12` for active `yearly` subscriptions (ignoring active subscriptions without a price, while clearly noting how many active subscriptions have a price entered).
- **FR13:** Active subscriptions and their linked `streamingServiceId` values must be exposed cleanly via the authenticated API so Delivery 3 (`prd-user-series-watch-streamings`) can highlight subscribed platforms without duplicating subscription logic.

### 5. Security, Isolation & Bilingual Localization
- **FR14:** All subscription endpoints and the `/subscriptions` route must require an authenticated user and isolate records strictly by the session's `userId`; accessing or mutating another user's subscription ID must fail cleanly (`404 Not Found`).
- **FR15:** All UI labels, status pills, renewal badges, spend summary text, currency/date formatting, confirmation dialogs, and API error messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US1, FR1, FR2, FR6):** Given an authenticated user opens `/subscriptions` and submits a new subscription for an active catalog service (`Netflix`) with `startDate` today or in the past, `renewalPeriod: "monthly"`, `price: 55.90`, and `notes: "Standard plan"` with no `endDate`, then the subscription is created with a generated UUID, `status: "active"`, `currency: "BRL"`, and appears in the Active list immediately; when a future `startDate`, missing `startDate`, invalid `renewalPeriod`, negative `price`, notes > 500 chars, or inactive/nonexistent streaming service is submitted, then creation is rejected with a localized validation error.
- **AC-02 (US2, FR1, FR2, FR6):** Given an authenticated user creates a subscription and provides both `startDate: "2024-01-10"` and `endDate: "2024-08-15"` (both `<= today` and `endDate >= startDate`), then the subscription is created directly with `status: "inactive"` and appears in the Inactive history; when `endDate < startDate` or `endDate > today`, creation is rejected with a localized validation error.
- **AC-03 (US3, FR1, FR2, FR8):** Given an authenticated user has an active subscription starting on `"2025-03-01"`, when they trigger **Inactivate** without an `endDate`, with an `endDate` before `"2025-03-01"`, or with a future `endDate`, then the action is rejected with a localized error; when they provide a valid `endDate` (`>= startDate` and `<= today`), then the subscription becomes `inactive` with that `endDate` persisted.
- **AC-04 (US4, FR3, FR4, FR5):** Given an authenticated user already has an active subscription for `Netflix`, when they attempt to create another active subscription for `Netflix`, then creation is rejected with a localized conflict error; once they inactivate that `Netflix` subscription, attempting to clear its `endDate` (reactivate it) is rejected, while creating a brand-new active `Netflix` subscription succeeds and both the historical inactive record and the new active record appear in their list.
- **AC-05 (US5, FR7, FR9):** Given an authenticated user has an existing subscription, when they edit its `startDate`, `renewalPeriod`, `price`, `notes` (or `endDate` if inactive) with valid values, then changes persist across reload; when they confirm deletion in the delete dialog, then the subscription is permanently removed.
- **AC-06 (US6, FR11, FR12):** Given an authenticated user has an active monthly subscription at `R$ 55,90`, an active yearly subscription at `R$ 240,00` (`R$ 20,00/month`), an active subscription with no price, and an inactive subscription at `R$ 39,90`, when they view `/subscriptions`, then the summary displays `3` active subscriptions and an estimated monthly spend of `R$ 75,90` (excluding the inactive subscription and noting unpriced active subscriptions).
- **AC-07 (US7, FR10):** Given an `ADMIN` deactivates a streaming service (`Disney+`) that a user already subscribes to, when that user visits `/subscriptions`, then their existing `Disney+` subscription still renders cleanly and can be edited, inactivated, or deleted, while `Disney+` is excluded from the service selector when adding a new subscription.
- **AC-08 (FR14, FR15):** Given two distinct users (`User A` and `User B`) and an unauthenticated visitor, when the visitor navigates to `/subscriptions` or calls subscription APIs, they are redirected to Login / rejected with `401`; when `User B` queries subscriptions or attempts to update/delete `User A`'s subscription ID, `User B` sees zero records from `User A` and mutations fail with `404`; and across `en` and `pt-BR` on desktop (`1280px+`) and mobile (`375px`), all screens/modals render with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA violations.

## User experience

### User Profiles and Needs
- **Authenticated Viewer (`USER` and `ADMIN`):** Wants a clean, fast dashboard to record which streaming platforms they currently pay for, check estimated monthly spend at a glance, cancel/inactivate plans with an end date, and keep a clean history of past subscriptions.

### Main Flows and Interactions
1. **Header Navigation:** Add a **Subscriptions** (`Assinaturas`) navigation link in the main Header for authenticated users (alongside Watchlist and Collaborations) routing to `/subscriptions`.
2. **Subscriptions Dashboard (`/subscriptions`):**
   - Top summary strip with **Active Subscriptions** count, **Estimated Monthly Spend** (`BRL` formatted, noting how many active plans include a price), and an **Add Subscription** primary CTA.
   - Status filter tabs/pills (`Active`, `Inactive`, `All`) so active plans stand out cleanly while historical plans remain one click away.
   - Responsive card/list layout displaying each subscription's streaming logo (or monogram fallback), service name (with external link to `websiteUrl`), status badge (`Active` / `Inactive`), renewal period badge (`Monthly` / `Yearly`), start date (and end date if inactive), formatted price (or "No price" subtle label), optional notes preview, and clear actions (**Edit**, **Inactivate** for active items, **Delete**).
3. **Add / Edit Subscription Modal:**
   - **Streaming Service** selector (active catalog services only on create; read-only display on edit).
   - **Start Date** date picker (max = today, required).
   - **Renewal Period** selector (`Monthly` / `Yearly`, required).
   - **End Date** date picker (optional on create, max = today, min = start date; inline helper noting that setting an end date records the subscription as inactive).
   - **Price (BRL)** optional numeric input + **Notes** optional textarea with `0 / 500` character counter.
4. **Inactivate Subscription Modal:**
   - Focused dialog prompting for the mandatory **End Date** (`min = startDate`, `max = today`, defaulting to today for convenience) with clear explanation that inactivated subscriptions move to history and cannot be reactivated.
5. **Empty State:**
   - When the user has no subscriptions yet, displays a welcoming empty state with an **Add Subscription** button; if no active streaming services exist in the catalog, displays an informative notice.

### UI/UX and Accessibility Requirements
- Consistent with the **Cyber-Neon Design System** (obsidian cards, neon cyan/emerald active pills, muted slate inactive badges, clear focus outlines).
- Meet **WCAG 2.1 Level AA** contrast ratios and full keyboard navigation across filter tabs, subscription cards, date inputs, modals, and confirmation dialogs.
- Proper `<label>` associations, `aria-invalid`, `aria-describedby`, `role="alert"` for validation/server errors, and responsive zero-overflow layout at `375px` and `1280px+`.

## High-level technical constraints

- **Delivery Dependency:** Depends directly on Delivery 1 (`tasks/prd-streaming-services-catalog/prd.md`) for the `streaming_services` catalog and its active read API.
- **Existing Architecture & Separation:** Must integrate cleanly into the independent `frontend/` and `backend/` applications using reversible PostgreSQL `node-pg-migrate` migrations across `DATABASE_URL` and `TEST_DATABASE_URL`.
- **Database-Enforced Invariants:** Referential integrity (`ON DELETE CASCADE` on `user_id`, `ON DELETE RESTRICT` on `streaming_service_id`), status/end-date consistency, date ordering (`end_date >= start_date`), non-negative pricing, and per-user active uniqueness per streaming service must be enforced at both application validation and database constraint levels.
- **Timezone-Safe Calendar Dates:** `startDate` and `endDate` must be handled as calendar dates (`YYYY-MM-DD`) without timezone day-shift bugs when comparing against "today" or rendering in the browser.
- **Privacy & Ownership:** Subscription records and spend/notes data are strictly private to the owning user; server routes must always derive `userId` from the authenticated session.
- **Quality & Performance:** Must maintain ≥ 80% test coverage across backend and frontend, pass lint/typecheck/build checks, and keep local CRUD latency under 500 ms for 95% of requests.

## Out of scope

- **Linking Streaming Services to Series in Watchlists:** Handled separately in Delivery 3 (`tasks/prd-user-series-watch-streamings/prd.md`).
- **Collaborative Series Streaming Availability Catalog:** Handled separately in Delivery 4 (`tasks/prd-series-streaming-availability/prd.md`).
- **Billing Integrations & Automatic Renewal Notifications:** No payment-gateway sync, credit-card tracking, email/push renewal reminders, or automatic billing-cycle ledger generation.
- **Multi-Currency Conversion & Exchange Rates:** Currency column defaults to `BRL` for future readiness, but live FX conversion or multi-currency portfolio rollup is out of scope.
- **Family/Shared Subscription Splitting:** No multi-user cost splitting or shared subscription seats between accounts.
