# NEXT BINGE WATCH — Frontend

**React 19 + TypeScript 5.9 + Vite 7 + Tailwind CSS 3.4 + React Router 7** web application for **NEXT BINGE WATCH**.

See the root [`README.md`](../README.md) for full repository setup (PostgreSQL 18.7, backend startup, and end-to-end testing).

## Architecture & Directory Structure

```text
frontend/src/
├── components/
│   ├── auth/            # ProtectedRoute, AdminRoute, authentication forms
│   ├── collaborations/  # Person picker, series Cast/Crew selection bar, results
│   ├── common/          # ErrorState, LoadingState, ConfirmDialog, shared primitives
│   ├── friends/         # Friend requests, circles manager, CircleFriendPicker
│   ├── layout/          # AppLayout, Header with account dropdown, MobileNavDrawer, health status
│   ├── lists/           # Custom lists cards, modals, ListMembershipModal, sharing settings
│   ├── profile/         # UserProfileView cards, AudioPreferenceCard/Fields, privacy selectors
│   ├── series/          # SeriesHeader, CastGrid/CrewGrid (with person list badges),
│   │                    # SeriesAvailabilitySection (with language badges/chips),
│   │                    # SeriesWatchStreamingsSection, SeriesRecommendationsSection,
│   │                    # ShareSeriesModal & ShareCandidatePicker (smart context + quick filters)
│   └── streaming/       # Admin streaming catalog, subscriptions, watch streamings
├── hooks/               # Custom hooks & React contexts (Auth, FriendshipSummary, SeriesShareSummary,
│                        # useSeriesProfile, useSeriesRecommendations, useSeriesRecommendationCandidates, etc.)
├── i18n/                # Modular bilingual dictionaries (en & pt-BR) and I18nProvider
├── services/            # Typed HTTP API clients (exclusively targeting /api/* and /health)
├── styles/              # 3-Tier Cyber-Neon design tokens, list palette, GenreThemeProvider
├── types/               # Strict TypeScript domain contracts (zero any)
└── views/               # Route-level page views
```

## Route Map

| Path | Access | View | Description |
| --- | --- | --- | --- |
| `/` | Public | `HomeView` | Search series & people, scope filter, "Next Binge Watch" spotlight |
| `/login` | Public | `LoginView` | Challenge-response `bcryptjs` login |
| `/series/:id` | Public (social sections auth-only) | `SeriesProfileView` | Series metadata, streaming availability + language badges, where watched, live anti-spoiler Friend Recommendations, Cast & Crew (with shortest-name person list badges & collaboration selection), seasons/episodes |
| `/people/:id` | Public | `PersonProfileView` | Person details, custom people lists, reverse-chronological cast & crew credits |
| `/watchlist` | Auth | `WatchlistView` | System status lists + custom series & people lists |
| `/watchlist/:listId` | Auth | `ListDetailView` | Items inside a system or custom list with sharing controls |
| `/collaborations` | Auth | `CollaborationsView` | Multi-person shared series discovery (up to 8 people) |
| `/subscriptions` | Auth | `SubscriptionsView` | Personal streaming subscriptions and spend summary |
| `/friends` | Auth | `FriendsView` | Accepted friends, incoming/sent requests, Friend Circles, blocked users |
| `/shared` | Auth | `SharedWithMeView` | Shared lists from friends & Recommended Series inbox (unread, read, dismiss) |
| `/u/:username` | Auth | `UserProfileView` | Own profile hub (edit profile, audio/subtitle preferences, 9 privacy controls, quick actions) or privacy-filtered friend/public profile |
| `/u/:username/lists/:listId` | Auth | `SharedListDetailView` | Read-only view of a friend's visible list with quick watchlist actions |
| `/account/password` | Auth | `ChangePasswordView` | Self-service password update |
| `/admin/users` | Admin | `AdminUsersView` | Create, activate/deactivate, and delete user accounts |
| `/admin/streaming-services` | Admin | `AdminStreamingServicesView` | Manage platform streaming services catalog |

## Key Frontend Engineering & UX Rules

- **Strict Backend Isolation:** Components never call `fetch` directly; all HTTP calls live in `src/services/` (`apiClient.ts`) and flow through custom hooks in `src/hooks/`.
- **Zero Anonymous `401` Noise:** Authenticated social hooks (such as `useSeriesRecommendations`, `useLists`, and `useSeriesRecommendationCandidates`) are explicitly gated with `enabled: isAuthenticated` (or modal open state) so public visitors never trigger unauthorized background requests.
- **Modular Localization (`en` & `pt-BR`):** Every user-facing string—including episode milestones (`up to S2E04` vs `até T2E04`), audio/subtitle labels, compatibility warnings, and filter toggles—is localized via domain-split dictionaries composed into `en.ts` and `ptBR.ts`.
- **Accessibility & Responsive Design:** Semantic landmarks, `role="progressbar"` with localized `aria-label`/`aria-valuenow`, `aria-pressed` filter toggles, Escape-to-close portals, non-color-only indicators (`✓`, `⚠`, lock icon + text), and mobile-first layouts validated down to `375px`.
- **3-Tier Cyber-Neon Design System:** Powered by Tailwind CSS and `GenreThemeProvider` (see [`../DESIGN.md`](../DESIGN.md)).

## Setup & Development

```bash
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api/*` and `/health` to `http://localhost:3000` by default. Set `VITE_API_URL` when connecting to a backend hosted on a separate origin.

## Scripts

```bash
npm test           # Run Vitest unit/component tests with >= 80% coverage thresholds
npm run test:watch # Run Vitest in watch mode
npm run lint       # Run ESLint
npm run typecheck  # Check TypeScript types (tsc -b)
npm run build      # Typecheck and create production build in dist/
npm run preview    # Serve the production build locally
```
