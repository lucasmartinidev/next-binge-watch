# NEXT BINGE WATCH — End-to-End Tests (`e2e/`)

Automated browser end-to-end test suite powered by **Playwright** (`@playwright/test` 1.56) validating full-stack user journeys across the React 19 frontend, Express 5 backend, TVmaze catalog integration, and PostgreSQL 18.7.

See the root [`README.md`](../README.md) for overall repository setup.

## Execution Architecture & Isolation

Playwright runs against a **fully isolated runtime** defined in [`playwright.config.ts`](playwright.config.ts) so your local development server and development database (`next_binge_watch`) are never modified:

- **Database:** Automatically runs `npm run migrate:test:up && npm run db:test:reset` against `TEST_DATABASE_URL` (`next_binge_watch_test`).
- **Backend server:** Starts compiled `backend/dist/index.js` on port **`3051`** (`http://localhost:3051/health`).
- **Frontend server:** Starts Vite on port **`5181`** (`http://localhost:5181`) pointed at `VITE_API_URL=http://localhost:3051`.
- **Execution settings:** `workers: 1`, `timeout: 30s`, `trace: 'on-first-retry'`.

## Prerequisites & Running Tests

1. Start PostgreSQL 18.7 and build the backend:
   ```bash
   cd ../backend
   npm run db:up
   npm run build
   ```
2. Install dependencies in `e2e/` (first time only):
   ```bash
   cd ../e2e
   npm install
   npx playwright install chromium
   ```
3. Run tests:
   ```bash
   npx playwright test                                           # Run all 22 E2E suites
   npx playwright test series-recommendations-tracking.spec.ts   # Run a single suite
   npx playwright test --headed                                  # Run with visible browser
   npx playwright test --ui                                      # Open interactive Playwright UI
   ```

## E2E Test Suites (22 Specs)

### Discovery, Navigation, Localization & Accessibility
| Suite | File | Summary |
| --- | --- | --- |
| Discovery & Navigation | [`discovery-navigation.spec.ts`](discovery-navigation.spec.ts) | Partial-title search, scope filtering (`series`/`people`), bidirectional navigation between Series and Person profiles, and TVmaze CC BY-SA attribution. |
| i18n, Resilience & A11y | [`i18n-resilience-a11y.spec.ts`](i18n-resilience-a11y.spec.ts) | Browser locale auto-detection (`en`/`pt-BR`), fallback, manual toggle & persistence, empty-search validation, retry recovery, responsive layout, and keyboard navigation. |
| Navigation & Profile UX | [`navigation-profile-ux.spec.ts`](navigation-profile-ux.spec.ts) | Single-row desktop header, consolidated Account Dropdown (with `ADMIN` section), Escape/outside close, live header avatar sync, My Profile owner hub, and `375px` mobile slide-over drawer with notification indicator. |

### Authentication, Profiles & Privacy
| Suite | File | Summary |
| --- | --- | --- |
| User Authentication | [`user-authentication.spec.ts`](user-authentication.spec.ts) | Public visitor discovery vs protected `/watchlist` redirect, challenge-response login (zero plaintext password in network payload), reload persistence, self-service password change, admin user CRUD, multi-user isolation, and DEV mode login. |
| User Profile & Privacy | [`user-profile-privacy.spec.ts`](user-profile-privacy.spec.ts) | Anonymous redirect to `/login`, owner profile editing with granular visibility settings (`private`/`friends`/`public`), exact server-side field redaction for other users, all-private fallback, and `404` for unknown/inactive accounts. |
| Audio/Subtitle Preferences & Availability Languages | [`audio-preferences-and-availability.spec.ts`](audio-preferences-and-availability.spec.ts) | 5-level audio/subtitle viewing preference (`dubbed_only` etc.) + preferred language, `audioPreference` & `watchingProgress` privacy defaults (`friends`), stranger vs accepted-friend visibility, and series availability language chips/`Subtitled only` conflict enforcement (`Rakuten Viki`). |

### Watchlists, Custom Lists, Cast Badges & Collaborations
| Suite | File | Summary |
| --- | --- | --- |
| Watchlist & Recommendations | [`watchlist-recommendations.spec.ts`](watchlist-recommendations.spec.ts) | Watchlist persistence across reloads, per-episode and per-season watched toggles, and personalized "Next Binge Watch" recommendations. |
| Custom Watchlists | [`custom-watchlists.spec.ts`](custom-watchlists.spec.ts) | Primary list customization & deletion protection, custom Series & People CRUD, filters, safe deletion preserving watched episodes, multi-select membership modal with undo, `+N` overflow disclosure, `pt-BR`, keyboard a11y, and `375px` mobile. |
| Cast & Crew Person List Badges | [`series-cast-person-list-badges.spec.ts`](series-cast-person-list-badges.spec.ts) | Shortest-name person list summary pills (`[Name]`, `[Name +N]`, 16-char truncation) on Series Profile Cast & Crew cards and live cache refresh after person-list mutations. |
| People Collaborations Explorer | [`people-collaborations.spec.ts`](people-collaborations.spec.ts) | Guest hiding & auth redirect preservation, Person Profile CTA handoff, `custom_list_people` tags in autocomplete, 2–8 person bounds, full/partial cast+crew overlap results, cross-referenced Series list badges, quick-add, and keyboard combobox selection. |
| Collaborations Person Selection | [`collaborations-person-selection.spec.ts`](collaborations-person-selection.spec.ts) | Direct Cast & Crew selection on Series Profile (deduplicating dual roles), Custom People List selection mode, 8-person cap enforcement, deep-link reload hydration, and `pt-BR` / `375px` mobile responsiveness. |

### Streaming Services, Subscriptions & Series Availability
| Suite | File | Summary |
| --- | --- | --- |
| Streaming Services Catalog | [`streaming-services-catalog.spec.ts`](streaming-services-catalog.spec.ts) | Seeded Brazilian streaming services, `ADMIN`-only access enforcement, create/duplicate rejection/edit/reload persistence, deactivate/filter inactive/reactivate/delete flows, `pt-BR`/`en`, and Escape modal close. |
| User Streaming Subscriptions | [`user-streaming-subscriptions.spec.ts`](user-streaming-subscriptions.spec.ts) | Active monthly/yearly/unpriced and historical inactive contracts, monthly spend summary calculation, duplicate active prevention, inactivation with mandatory `endDate`, history preservation on re-subscribe/catalog deactivation, and multi-user isolation. |
| User Series Watch Streamings | [`user-series-watch-streamings.spec.ts`](user-series-watch-streamings.spec.ts) | Active subscription prioritization when logging where a series is watched, ordered multi-streaming management on `SeriesProfileView`, status date validation, shared badges & watchlist filtering, preservation on custom list removal, and cascade on untrack. |
| Series Streaming Availability | [`series-streaming-availability.spec.ts`](series-streaming-availability.spec.ts) | Sorted `Current`, `Upcoming`, and collapsible `Past` availability entries, leaving-soon highlights, duplicate open-entry prevention, creator-only edit vs `ADMIN` moderation, `Former user` attribution after contributor deletion, and responsive bilingual layout. |

### Friendships, Circles, Shared Lists & Smart Recommendations
| Suite | File | Summary |
| --- | --- | --- |
| User Friendships | [`user-friendships.spec.ts`](user-friendships.spec.ts) | Exact username lookup, friend request note & unread badge, decline/cancel flows, accept unlocking live friends-only profile sections, unfriend revocation, and block/unblock `404` isolation. |
| Friend Circles | [`user-friend-circles.spec.ts`](user-friend-circles.spec.ts) | Private Friend Circle CRUD, many-to-many member assignment, zero-collateral circle deletion, My Friends circle filtering, strict owner-only `404` isolation, and automatic member cleanup on unfriend. |
| Shared Lists | [`user-shared-lists.spec.ts`](user-shared-lists.spec.ts) | Circle-selected explicit sharing (`selected`), profile visibility (`public`/`friends`/`selected`), read-only friend list detail with quick-add, zero leakage of private lists, `/shared` leave-share action, and unfriend revocation. |
| Series Sharing Inbox | [`user-series-sharing-inbox.spec.ts`](user-series-sharing-inbox.spec.ts) | Recommending a series via circle selection, re-share deduplication, unread inbox badge, mark read / quick-add to watchlist / dismiss, unfriend cleanup, and bilingual/responsive UI. |
| Anti-Spoiler Recommendations & Smart Modal | [`series-recommendations-tracking.spec.ts`](series-recommendations-tracking.spec.ts) | Zero background `401` calls for anonymous visitors, smart Share modal context badges (status, visible vs private custom lists, `Rakuten Viki` subscription match & `Subtitled only` warning, `Private progress`), non-blocking quick filters, live anti-spoiler progress bars & milestones on `SeriesProfileView`, continuity after inbox dismissal, and quick *Update note / Resend*. |

### Caching & Performance
| Suite | File | Summary |
| --- | --- | --- |
| TVmaze PostgreSQL Cache (Layer 1) | [`tvmaze-postgres-cache.spec.ts`](tvmaze-postgres-cache.spec.ts) | Accent- and case-normalized search deduplication and Series/Person profile reload reuse backed by shared PostgreSQL JSONB tables. |
| User Response Cache (Layer 2) | [`user-response-cache.spec.ts`](user-response-cache.spec.ts) | Per-user `X-Cache: HIT-USER` verification on repeat authenticated reads and immediate surgical invalidation & refresh after user mutations. |

## Shared Test Helpers (`e2e/helpers/`)

Reusable setup utilities keep specs concise and consistent:
- [`authHelper.ts`](helpers/authHelper.ts) — seeded admin credentials reader (`backend/.env`), UI sign-in, and backend base URL (`http://localhost:3051`).
- [`friendshipHelper.ts`](helpers/friendshipHelper.ts) — multi-user seeding and fast sign-out/sign-in switching.
- [`navHelper.ts`](helpers/navHelper.ts) — account dropdown and mobile drawer navigation helpers.
- [`seriesAvailabilityHelper.ts`](helpers/seriesAvailabilityHelper.ts), [`streamingCatalogHelper.ts`](helpers/streamingCatalogHelper.ts), [`subscriptionHelper.ts`](helpers/subscriptionHelper.ts), [`userProfileHelper.ts`](helpers/userProfileHelper.ts), and [`watchStreamingHelper.ts`](helpers/watchStreamingHelper.ts) — domain-specific seeding and assertion helpers.
