# Product Requirements Document (PRD) — Navigation & Profile UX Refinement

## Overview

As **NEXT BINGE WATCH** grew to include Watchlists, Collaborations, Subscriptions, User Profiles, Friendships, Friend Circles, Shared Lists, Direct Series Sharing, and Admin tools, the application header expanded into two full rows with up to 14 links and controls for authenticated `ADMIN` users. Meanwhile, the dedicated **My Profile** (`/u/:username`) page only displayed profile attributes, stats, subscriptions, and lists—missing direct account-management shortcuts.

This feature (`prd-navigation-profile-ux`) modernizes application navigation and elevates **My Profile** into a cohesive account hub without changing existing route URLs or weakening privacy isolation.

## Objectives

- Consolidate the desktop header into a single clean row with at most 4 primary navigation links (`Watchlist`, `Collaborations`, `Friends` with pending badge, `Shared` with unread badge), using the clickable **NEXT BINGE WATCH** brand logo to return Home (`/`).
- Introduce a modern **User Avatar Dropdown** (showing the user's real `ProfileAvatar` color and `displayName`/`username`, without exposing the role badge on the outer header bar) housing account links (`My Profile`, `Subscriptions`, `Change Password`), an `ADMIN`-only **Administration** submenu (`Users`, `Streaming Services`), the inline `EN / PT-BR` language switcher, and `Sign Out`.
- Introduce a compact **Mobile Header (`< 768px`) + Slide-over Hamburger Drawer** with a notification indicator dot when unread recommendations or pending friend requests exist, grouping all navigation, account, admin, language, and session items cleanly without multi-row wrapping.
- Enhance the owner's view of **My Profile** (`/u/:username`) with an owner-only **My Account / Quick Actions** panel (`Subscriptions`, `Change Password`, `Friends`, `Shared with Me`), contextual buttons (**Change Password** next to **Edit Profile**, **Manage Subscriptions** in the Subscriptions card), and a discreet **Administration** card when the owner is an `ADMIN`—keeping non-owner visitor views strictly unchanged.

## Core Features & Functional Requirements

- **FR1 (Backend Auth Profile Hydration):** `GET /api/auth/me`, `POST /api/auth/login`, and `POST /api/auth/dev/login` must include optional `displayName: string | null` and `avatarColor: ProfileAvatarColor` on `AuthUser` via `LEFT JOIN user_profiles`, defaulting `avatarColor` to `'cyan'` when absent.
- **FR2 (Single-Row Desktop Header `>= 768px`):**
  - Left: Brand logo (`NEXT BINGE WATCH`) linking to `/` (no separate `Home` link).
  - Center (authenticated): 4 links — `Watchlist` (`/watchlist`), `Collaborations` (`/collaborations`), `Friends` (`/friends` + pending badge), `Shared` (`/shared` + unread badge).
  - Right (authenticated): Single **Avatar Dropdown** trigger showing `ProfileAvatar` (real `avatarColor`), `displayName ?? username`, and chevron icon (no visible role pill outside the dropdown).
  - Right (unauthenticated): Inline `EN / PT-BR` `LanguageSwitcher` + `Sign In` link (`/login`).
- **FR3 (Avatar Dropdown Menu):**
  - Displays user identity header (`displayName`, `@username`, role badge `ADMIN`/`USER`).
  - **My Account** group: `My Profile` (`/u/:username`), `Subscriptions` (`/subscriptions`), `Change Password` (`/account/password`).
  - **Administration** group (only when `role === 'ADMIN'`, separated by divider): `Users` (`/admin/users`), `Streaming Services` (`/admin/streaming-services`).
  - Inline **Language** selector (`EN` / `PT-BR`).
  - **Sign Out** action.
  - Full WCAG 2.1 AA operability: `aria-expanded`, `aria-haspopup="menu"`, `Escape` and outside-click dismissal, automatic close on route navigation.
- **FR4 (Mobile Compact Header & Hamburger Drawer `< 768px`):**
  - Top bar renders only the Brand logo on the left and a Hamburger menu button on the right (with a discreet notification dot when `pendingIncomingCount + unreadCount > 0` and descriptive `aria-label`).
  - Opening the drawer mounts via `createPortal(..., document.body)` (`role="dialog"`, `aria-modal="true"`) with grouped sections: **Navigation** (`Watchlist`, `Collaborations`, `Friends` + badge, `Shared` + badge), **My Account** (`My Profile`, `Subscriptions`, `Change Password`), **Administration** (`Users`, `Streaming Services` for `ADMIN`), **Language** (`EN` / `PT-BR`), and **Sign Out** (or **Sign In** when logged out).
- **FR5 (My Profile Owner Hub Enhancements on `/u/:username`):**
  - **Owner-only** (strictly hidden when `!profile.isOwner`):
    - **Change Password** button next to **Edit Profile** in `ProfileHeaderCard`.
    - **Manage Subscriptions** link inside `ProfileSubscriptionsCard` header pointing to `/subscriptions`.
    - **My Account / Quick Actions** section (`ProfileOwnerQuickActions`) with cards/links to `Subscriptions`, `Change Password`, `Friends`, and `Shared with Me`.
    - Discreet **Administration** section (`ProfileAdminCard`) linking to `Users` (`/admin/users`) and `Streaming Services` (`/admin/streaming-services`) only when `user?.role === 'ADMIN'`.
  - Saving edits in `ProfileEditModal` refreshes the auth session (`refreshSession()`) so the header Avatar color and display name update immediately without page reload.
- **FR6 (Bilingual Localization & Regression Preservation):**
  - 100% localized in `en` and `pt-BR`.
  - Zero horizontal overflow at `375px` and `1280px+`.
  - All existing routes (`/`, `/watchlist`, `/collaborations`, `/subscriptions`, `/friends`, `/shared`, `/u/:username`, `/account/password`, `/admin/users`, `/admin/streaming-services`) remain intact and accessible.

## Acceptance Criteria

- **AC-01 (Single-Row Desktop Header & Auth Avatar Hydration):** Authenticated users see a single-row desktop header with the clickable Brand logo (navigating to `/`), exactly 4 primary nav links (`Watchlist`, `Collaborations`, `Friends` [badge], `Shared` [badge]), and the Avatar Dropdown button displaying their real profile avatar color and display name/username (updating immediately after editing profile), with no role pill or language switcher cluttering the authenticated header bar.
- **AC-02 (Avatar Dropdown — Account, Admin, Language & Sign Out):** Clicking the Avatar button opens an accessible menu containing user identity + role badge, **My Profile**, **Subscriptions**, **Change Password**, **Administration** (`Users` and `Streaming Services` strictly for `ADMIN`, hidden for `USER`), inline `EN / PT-BR` switcher, and **Sign Out**; closes cleanly on `Escape`, outside click, or navigation.
- **AC-03 (Unauthenticated Header):** Anonymous visitors see the Brand logo, inline `EN / PT-BR` `LanguageSwitcher`, and `Sign In` button cleanly on a single row (no authenticated nav links or avatar menu).
- **AC-04 (Mobile Compact Bar & Hamburger Drawer):** At `375px` viewport, the header displays only the Brand logo and Hamburger button (with a notification dot when `pendingIncomingCount + unreadCount > 0`); clicking opens a portal-mounted slide-over drawer with grouped **Navigation**, **My Account**, **Administration** (if `ADMIN`), **Language**, and **Sign Out**/**Sign In**, with zero horizontal overflow.
- **AC-05 (My Profile Owner Hub & Visitor Isolation):** Viewing own `/u/:username` shows **Change Password** next to **Edit Profile**, **Manage Subscriptions** in the Subscriptions card, **My Account / Quick Actions**, and the discreet **Administration** card (for `ADMIN` only). Viewing another user's `/u/:otherUser` displays NONE of these owner-only controls or admin shortcuts.
- **AC-06 (Bilingual, Accessibility & Full Regression):** All new labels and ARIA attributes render in `en` and `pt-BR`, meet WCAG 2.1 Level AA keyboard/contrast standards, and the full backend, frontend, and Playwright E2E regression suites pass 100%.
