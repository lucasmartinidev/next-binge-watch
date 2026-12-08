# Product Requirements Document (PRD)

## Overview

**NEXT BINGE WATCH** currently allows authenticated users to track TV series, organize primary and custom lists, and manage user accounts by role (`ADMIN` and `USER`), but the platform lacks a centralized catalog of streaming services. Without a curated, administrator-managed registry of streaming platforms, users cannot consistently record their active streaming subscriptions, track which platform they use to watch each series, or share where series are available across the catalog.

This feature (Delivery 1 of the Streaming Platform Roadmap) introduces an **`ADMIN`-managed Streaming Services Catalog**. Administrators gain a dedicated management interface (`/admin/streaming-services`) to create, edit, deactivate/reactivate, and safely delete streaming services, each identified by a unique UUID, a case-insensitive unique name, a website URL, an optional logo URL, and a list of available countries (stored as ISO 3166-1 alpha-2 codes, defaulting to `["BR"]` for this phase). The initial database migration pre-populates the catalog with major streaming services available in Brazil so the platform is immediately ready for downstream subscription tracking, personal watch-platform logging, and collaborative series availability features.

## Objectives

### Business and Product Goals
- Establish a single, consistent source of truth for streaming platforms managed exclusively by `ADMIN` users.
- Provide immediate out-of-the-box utility by seeding major Brazilian streaming services during initial setup.
- Protect historical integrity across downstream features by supporting soft-deactivation (`isActive`) and blocking physical deletion of any streaming service that has linked records.
- Future-proof regional availability by storing countries in ISO 3166-1 alpha-2 format with `["BR"]` as the default, enabling multi-country expansion without schema redesign.

### Success Criteria and Key Metrics
- **Admin Access Control Integrity:** 100% of catalog write and management actions (create, edit, deactivate/reactivate, delete, and admin listing of inactive entries) reject unauthenticated callers (`401`) and non-`ADMIN` users (`403`).
- **Validation & Uniqueness Accuracy:** 100% of create and update operations enforce required fields, case-insensitive name uniqueness, valid HTTP/HTTPS URLs, and valid ISO 3166-1 alpha-2 country codes.
- **Zero Referential Integrity Loss:** 100% of deactivation actions preserve existing downstream references while hiding inactive services from new user selections; 100% of physical delete attempts on referenced services are blocked with a clear localized error.
- **Immediate Catalog Readiness:** 100% of fresh environments include the seeded Brazilian streaming services (active, `countries: ["BR"]`) immediately after running migrations.
- **Responsiveness, Localization & Accessibility:** 95% of catalog read/write operations complete within 500 ms locally; 100% of UI labels and API error messages are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Admin Creates Streaming Service):** As an `ADMIN` user, I want to register a new streaming service with its unique name, official website URL, optional logo URL, and country availability (defaulting to `BR`) so that users can select it across subscriptions and series tracking.
- **US2 (Admin Edits Streaming Service):** As an `ADMIN` user, I want to update an existing streaming service's name, website URL, logo URL, or country list so that branding changes or updated URLs stay accurate across the platform.
- **US3 (Admin Soft-Deactivates & Reactivates Service):** As an `ADMIN` user, I want to deactivate a discontinued or deprecated streaming service (and reactivate it if needed) so that users can no longer pick it for new records while historical subscriptions and watch logs remain intact.
- **US4 (Admin Safely Deletes Unused Service):** As an `ADMIN` user, I want to permanently delete a streaming service created by mistake only when no subscriptions, watch logs, or series availability entries reference it, and receive a clear explanation if deletion is blocked because it is in use.
- **US5 (Out-of-the-Box Seeded Catalog):** As a platform owner or user launching the application for the first time, I want major Brazilian streaming services (such as Netflix, Prime Video, Disney+, Max, Globoplay, and Apple TV+) to already exist as active services so that I can start using the catalog immediately without manual setup.
- **US6 (Catalog Discovery for Users & Downstream Features):** As a signed-in user (or public viewer on catalog pages), I want to retrieve the list of active streaming services with their names, website links, logos, and country metadata so that I can select or view platforms consistently throughout the application.
- **US7 (Role Boundary Enforcement):** As a standard `USER`, I must not see or access the Admin Streaming Services management screen or mutate catalog entries so that platform-wide streaming data remains curated and trustworthy.

## Core features

### 1. Streaming Service Entity & Validation Rules
Defines the core data contract and validation rules for platform streaming services so names, links, logos, and regional codes stay clean and reliable.

At a high level, each streaming service has a generated UUID identifier, a trimmed unique name, an official website URL, an optional logo URL, an array of ISO 3166-1 alpha-2 country codes (defaulting to `["BR"]`), and an active status flag.

- **FR1:** Each streaming service must store:
  - **ID:** Auto-generated unique UUID identifier.
  - **Name:** Required, trimmed, non-empty, unique case-insensitively across all services (including inactive ones; e.g., `"Netflix"` and `"netflix"` conflict).
  - **Website URL:** Required, valid `http://` or `https://` URL.
  - **Logo URL:** Optional; when provided, must be a valid `http://` or `https://` URL (blank input clears/omits the logo; UI renders a clean fallback monogram/icon when absent or if the image fails to load).
  - **Countries:** Array of uppercase ISO 3166-1 alpha-2 country codes (2-letter ASCII codes such as `"BR"`, `"US"`). Defaults to `["BR"]` when omitted; must contain at least one valid code without duplicates when supplied.
  - **Status (`isActive`):** Boolean flag defaulting to `true` (active).
  - **Timestamps:** Creation and last-updated timestamps.
- **FR2:** Create and update operations must reject missing required fields, duplicate names (case-insensitive), malformed or non-HTTP(S) URLs, and invalid country codes with clear localized validation errors.

### 2. Admin CRUD, Soft-Deactivation & Protected Deletion
Gives `ADMIN` users complete lifecycle control over the streaming catalog without breaking historical user data.

At a high level, `ADMIN` users view all streaming services (both active and inactive), search or filter by status, add new services, edit existing ones, toggle active/inactive status, and permanently delete unused services after confirmation.

- **FR3:** `ADMIN` users must be able to view all registered streaming services (active and inactive), sorted consistently (e.g., active first, then alphabetically by name) with optional status filtering and text search by name.
- **FR4:** `ADMIN` users must be able to create a new streaming service and see it immediately reflected in the catalog.
- **FR5:** `ADMIN` users must be able to edit an existing streaming service's `name`, `websiteUrl`, `logoUrl`, and `countries`, preserving case-insensitive uniqueness against other services.
- **FR6:** `ADMIN` users must be able to deactivate an active streaming service (`isActive = false`) and reactivate an inactive service (`isActive = true`).
- **FR7:** Deactivated streaming services must be excluded from selection lists for new user records (subscriptions, watch streamings, and series availability), while remaining readable when referenced by existing historical records.
- **FR8:** `ADMIN` users must be able to permanently delete a streaming service only after an explicit confirmation dialog and only if zero downstream records reference it; if any subscription, personal watch log, or series availability record references the service, physical deletion must be blocked with a localized error suggesting deactivation instead.

### 3. Initial Brazilian Streaming Services Seed
Ensures the catalog starts useful immediately upon deployment and local setup.

- **FR9:** The database migration introducing the streaming services catalog must seed an initial set of major streaming services available in Brazil—including at least **Netflix**, **Prime Video**, **Disney+**, **Max**, **Globoplay**, and **Apple TV+**—with valid UUIDs, official website URLs, `countries: ["BR"]`, and `isActive: true`.
- **FR10:** Seeded services must behave identically to administrator-created services (they can be edited, deactivated, reactivated, or deleted if unused).

### 4. Catalog Read Access & Role-Based Permissions
Separates administrative management from read-only catalog consumption needed by downstream features.

- **FR11:** Read-only retrieval of active streaming services must be exposed so downstream features (user subscriptions, personal series watch streamings, and public/authenticated series availability sections) can display and select available platforms consistently.
- **FR12:** All management operations (admin full listing including inactive services, create, update, deactivate/reactivate, delete) and the `/admin/streaming-services` UI route must strictly require an authenticated `ADMIN` user; unauthenticated callers must receive `401 Unauthorized` (or redirect to Login in the UI) and authenticated `USER` callers must receive `403 Forbidden` (or access-denied feedback in the UI).

### 5. Bilingual Localization (`en` and `pt-BR`)
- **FR13:** All UI headings, buttons, form labels, status badges, confirmation dialogs, empty/error states, and backend validation/conflict messages must be localized in both `en` and `pt-BR`.

## Acceptance criteria

- **AC-01 (US5, FR9, FR10):** Given a freshly migrated database, when the streaming services catalog is queried, then the seeded Brazilian services (Netflix, Prime Video, Disney+, Max, Globoplay, Apple TV+) exist with valid UUID identifiers, valid website URLs, `countries: ["BR"]`, and `isActive: true`, and can be edited or deactivated by an `ADMIN`.
- **AC-02 (US1, FR1, FR2, FR4):** Given an authenticated `ADMIN` opens `/admin/streaming-services`, when they create a service with a unique name (e.g., `"Viki Rakuten"`), valid `https://` website URL, and optional logo URL without specifying countries, then the service is saved with a generated UUID, `countries: ["BR"]`, and `isActive: true` and appears immediately in the list; when a duplicate name in different casing (e.g., `"viki rakuten"`), invalid URL (e.g., `"javascript:alert(1)"` or `"not-a-url"`), blank name, or invalid country code is submitted, then creation is rejected with a localized validation error.
- **AC-03 (US2, FR1, FR2, FR5):** Given an existing streaming service, when an `ADMIN` updates its name, website URL, optional logo URL (including clearing `logoUrl`), or valid ISO-2 countries list, then the updated values persist and are returned on reload; updating the name to match another existing service (case-insensitively) is rejected with a localized conflict error.
- **AC-04 (US3, FR6, FR7):** Given an active streaming service, when an `ADMIN` deactivates it, then its status changes to inactive, it remains visible in the Admin management list with an Inactive badge, and it is omitted from the active catalog read endpoint used for new selections; when the `ADMIN` reactivates it, it reappears in the active catalog immediately.
- **AC-05 (US4, FR8):** Given a streaming service with zero linked records, when an `ADMIN` confirms physical deletion, then the service is permanently removed; given a streaming service referenced by at least one downstream record (e.g., subscription, watch log, or series availability), when an `ADMIN` attempts to delete it, then deletion is blocked with a clear localized error explaining that the service is in use and can be deactivated instead.
- **AC-06 (US6, FR11):** Given active and inactive streaming services exist in the catalog, when the active catalog endpoint is requested, then only active services are returned with `id`, `name`, `websiteUrl`, `logoUrl`, `countries`, and `isActive`.
- **AC-07 (US7, FR12):** Given an authenticated `USER` (non-`ADMIN`) or an unauthenticated visitor attempts to visit `/admin/streaming-services` or call any admin streaming-service management endpoint, then the Admin navigation link is not shown to them, route access is blocked, and API requests fail with `401 Unauthorized` (unauthenticated) or `403 Forbidden` (`USER`).
- **AC-08 (FR1, FR13):** Given `/admin/streaming-services` and its create/edit/delete modals are viewed in `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`), then 100% of labels, fallback logos, status pills, and validation errors render cleanly with zero horizontal overflow and zero critical or serious WCAG 2.1 Level AA accessibility violations.

## User experience

### User Profiles and Needs
- **Administrator (`ADMIN`):** Needs a clean, scannable management screen consistent with `/admin/users` to maintain the platform's streaming catalog quickly, preview logos/website links, toggle availability without breaking user data, and prevent accidental deletion.
- **Standard Viewer (`USER`):** Does not manage the catalog; benefits indirectly from clean logos, links, and consistent service names across downstream features.

### Main Flows and Interactions
1. **Admin Navigation:** In the header account area (visible only to `ADMIN` users alongside **Users**), display a **Streaming Services** (`Serviços de Streaming`) navigation link routing to `/admin/streaming-services`.
2. **Catalog Management View (`/admin/streaming-services`):**
   - Header bar with page title, search input by service name, status filter (`All` / `Active` / `Inactive`), and **Add Streaming Service** primary button.
   - Responsive table on desktop (`1280px+`) / stacked cards on mobile (`375px`) displaying: logo thumbnail (with accessible monogram/icon fallback when `logoUrl` is missing or broken), service name, clickable external website link (`target="_blank" rel="noopener noreferrer"`), country badges (`BR`), active/inactive status badge, and row actions (**Edit**, **Deactivate** / **Reactivate**, **Delete**).
3. **Create / Edit Modal:**
   - Fields: **Name** (required), **Website URL** (required), **Logo URL** (optional, with live preview and broken-image fallback notice), and **Countries** indicator defaulting to `BR` (clearly informing the admin that Brazilian availability `BR` is applied by default in this phase).
   - Inline validation feedback and clear server-error alerts.
4. **Delete Confirmation Dialog:**
   - Explicit confirmation prompt before physical deletion; if deletion fails because the service is referenced, displays a clear alert guiding the admin to deactivate the service instead.

### UI/UX and Accessibility Requirements
- Follow the existing **Cyber-Neon Design System** (dark obsidian surface, neon accents, high-contrast status pills, consistent modal patterns with `AdminUsersView`).
- Meet **WCAG 2.1 Level AA** contrast ratios (≥ 4.5:1 normal text, ≥ 3:1 UI controls and focus rings).
- Provide full keyboard accessibility, proper `<label>` associations, `aria-invalid`, `aria-describedby`, `role="alert"` for errors/confirmations, descriptive `alt` text (or `aria-hidden` fallback icons) for service logos, and focus trapping/restoration on modals.
- Zero horizontal overflow at `375px` mobile and `1280px+` desktop viewports (safely truncating long URLs).

## High-level technical constraints

- **Existing Architecture & Separation:** Must integrate into the existing independent `frontend/` (React 19, TypeScript, Vite, Tailwind CSS, React Router) and `backend/` (Node.js, Express 5, TypeScript, PostgreSQL 18.7) applications without creating a root `package.json`.
- **Reversible Schema Migration & Test Isolation:** All schema changes and initial seed data must be implemented via reversible `node-pg-migrate` migrations that operate cleanly on both `DATABASE_URL` and isolated `TEST_DATABASE_URL`.
- **Authentication & RBAC Integration:** Must reuse the existing server-verified session authentication and `ADMIN` role enforcement (`requireAdmin` / `AdminRoute`).
- **URL & Input Security:** Must strictly restrict `websiteUrl` and `logoUrl` schemes to `http:` and `https:` to prevent unsafe URI schemes (e.g., `javascript:`, `data:`), and open external website links safely with `rel="noopener noreferrer"`.
- **Referential Safety for Future Deliveries:** Deletion protection must cleanly accommodate foreign-key constraints added in Deliveries 2, 3, and 4 (`prd-user-streaming-subscriptions`, `prd-user-series-watch-streamings`, and `prd-series-streaming-availability`).
- **Quality & Performance:** Must maintain ≥ 80% automated test coverage across unit/integration tests, pass lint/typecheck/build checks, and keep local CRUD latency under 500 ms for 95% of requests.

## Out of scope

- **User Subscriptions Management:** Handled separately in Delivery 2 (`tasks/prd-user-streaming-subscriptions/prd.md`).
- **Personal Series Watch Streaming Logs & Watchlist Filtering:** Handled separately in Delivery 3 (`tasks/prd-user-series-watch-streamings/prd.md`).
- **Collaborative Series Availability Catalog:** Handled separately in Delivery 4 (`tasks/prd-series-streaming-availability/prd.md`).
- **User Country Profile & Multi-Country Filtering UI:** Multi-country selector UI, user profile country preferences, and automatic regional filtering by user location are deferred to a future iteration (only the ISO-2 `countries` storage structure defaulting to `["BR"]` is established here).
- **File Upload / Image Hosting for Logos:** Administrators supply external `logoUrl` links only; uploading or storing binary logo files is excluded.
- **External Streaming API Sync:** Automatic synchronization of streaming providers or catalogs from third-party APIs (e.g., JustWatch, TMDB).
