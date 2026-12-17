# Technical Specification — Navigation & Profile UX Refinement

## Architecture & Component Overview

### Backend (`backend/`)
- **`backend/src/types/auth.ts` & `backend/src/types/user.ts`:** Add optional `displayName?: string | null` and `avatarColor?: ProfileAvatarColor` to `AuthUser` and `StoredUser`.
- **`backend/src/data/sessionRepository.ts`:** `LEFT JOIN user_profiles p ON p.user_id = u.id` in `findActiveByTokenHash` to populate `displayName` and `avatarColor` (`?? 'cyan'`).
- **`backend/src/data/userRepository.ts` & `backend/src/data/userRowMapper.ts`:** `LEFT JOIN user_profiles p ON p.user_id = u.id` in user lookup queries (`findById`, `findByIdentifier`, `findByLowerUsername`, `findByLowerEmail`, `listAll`) so `POST /api/auth/login` and `POST /api/auth/dev/login` also return `displayName` and `avatarColor` immediately upon login.
- **Tests:** Update/add assertions in `backend/src/routes/authRoutes.test.ts` verifying `displayName` and `avatarColor` are returned by `/api/auth/login` and `/api/auth/me` and reflect profile edits.

### Frontend (`frontend/`)
- **`frontend/src/types/auth.ts`:** Mirror `displayName?: string | null` and `avatarColor?: ProfileAvatarColor` on `AuthUser`.
- **`frontend/src/i18n/navigationUxEn.ts` & `navigationUxPtBR.ts` (+ `en.ts`, `ptBR.ts`):** Bilingual labels for Avatar dropdown (`navAccountMenuLabel`, `navSectionAccount`, `navSectionAdmin`, `navMenuOpenLabel`, `navMenuCloseLabel`, `navNotificationsBadge`), Mobile drawer (`navSectionNavigation`), and My Profile hub (`profileQuickActionsHeading`, `profileManageSubscriptions`, `profileAdminHeading`, `profileQuickSubDesc`, `profileQuickPasswordDesc`, `profileQuickFriendsDesc`, `profileQuickSharedDesc`, `profileAdminUsersDesc`, `profileAdminStreamingsDesc`).
- **`frontend/src/components/layout/UserAccountDropdown.tsx` & `UserAccountDropdownMenu.tsx` (new):** Desktop avatar dropdown trigger (`ProfileAvatar` `size="sm"` + `displayName ?? username` + `ChevronDown`) and accessible dropdown panel (`role="menu"`, `Escape` + outside click + route-change auto-close, inline `LanguageSwitcher`, `ADMIN` section, `Sign Out`).
- **`frontend/src/components/layout/MobileNavDrawer.tsx` & `MobileNavDrawerSections.tsx` (new):** Portal-mounted (`createPortal(..., document.body)`) slide-over drawer (`role="dialog"`, `aria-modal="true"`) with grouped sections (`Navigation`, `My Account`, `Administration`, `Language`, `Sign Out`/`Sign In`).
- **`frontend/src/components/layout/Header.tsx` (refactored):** Single-row desktop (`hidden md:flex`) with Logo (`/`), 4 primary links (`Watchlist`, `Collaborations`, `Friends` [badge], `Shared` [badge]), right-aligned `UserAccountDropdown` (authenticated) or `LanguageSwitcher` + `Sign In` (unauthenticated); compact mobile bar (`flex md:hidden`) with Logo + Hamburger trigger (with notification dot when `pendingIncomingCount + unreadCount > 0`).
- **`frontend/src/components/layout/AccountMenu.tsx` (updated):** Delegates to `UserAccountDropdown` (when authenticated) or `SignInLink` (when unauthenticated) to keep backwards compatibility for existing unit tests while removing the second header row.
- **`frontend/src/components/profile/ProfileHeaderCard.tsx`:** Add owner-only **Change Password** link button next to **Edit Profile**.
- **`frontend/src/components/profile/ProfileSubscriptionsCard.tsx`:** Add optional `isOwner` prop rendering a **Manage Subscriptions** link to `/subscriptions` in the card header.
- **`frontend/src/components/profile/ProfileOwnerQuickActions.tsx` & `ProfileAdminCard.tsx` (new):** Owner-only quick-actions grid (`Subscriptions`, `Change Password`, `Friends`, `Shared with Me`) and `ADMIN`-only discreet Administration card (`Users`, `Streaming Services`).
- **`frontend/src/views/UserProfileView.tsx`:** Mount `ProfileOwnerQuickActions` and `ProfileAdminCard` (only when `profile.isOwner`), pass `isOwner={profile.isOwner}` to `ProfileSubscriptionsCard`, and call `await refreshSession()` after `updateProfile(input)` so the Header Avatar updates live.

### E2E (`e2e/`)
- **`e2e/helpers/navHelper.ts` (new):** Clean Playwright helpers (`openAccountMenu`, `switchLocaleViaUi`, `signOutViaUi`, `navigateViaAccountMenu`) supporting both logged-in (Avatar Dropdown / Mobile Drawer) and logged-out (Header `LanguageSwitcher`) states.
- **Update existing E2E helpers/specs:** Update `authHelper.ts`, `friendshipHelper.ts`, and any spec clicking `PT-BR`/`EN`, `Sign Out`, `Users`, `Streaming Services`, `Subscriptions`, `Change Password`, or `My Profile` while logged in.
- **`e2e/navigation-profile-ux.spec.ts` (new):** Dedicated E2E coverage for `AC-01` through `AC-06`.
