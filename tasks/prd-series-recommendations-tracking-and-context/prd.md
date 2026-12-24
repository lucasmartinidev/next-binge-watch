# Product Requirements Document (PRD)

## Overview

Recommending a TV series to a friend on **NEXT BINGE WATCH** currently happens "blind": the sender cannot tell before sending whether a friend has already watched or saved the series, whether the friend subscribes to a streaming platform carrying the show, or whether the platform's audio/subtitle options match the friend's preferences (for example, recommending a *Rakuten Viki* subtitled-only drama to a friend who only watches Brazilian Portuguese dubbed series). Once a recommendation is sent, the sender also has no way to see how far that friend has progressed in the series—making casual conversation risky because it is easy to accidentally spoil episodes the friend has not watched yet.

This feature (**Delivery 3 of the Series Profile Context & Smart Recommendations Roadmap**, building on Delivery 2's audio/subtitle preferences, `watchingProgress` privacy control, and availability language metadata) introduces two tightly connected capabilities on the Series Profile page: (1) a dedicated **Series Recommendations & Anti-Spoiler Progress Section** showing every friend the signed-in user has recommended the series to—with live status, watched percentage, episode count, and furthest watched episode milestone—plus a compact summary of friends who recommended the series to the user; and (2) a **Context-Aware Smart Recommendation Modal** that enriches each friend with their current series status/visible lists, active streaming subscription matches, audio/subtitle compatibility indicators or warnings, and quick-filter toggles while never blocking the sender from selecting any friend.

## Objectives

### Business and Product Goals
- Help friends discuss recommended series safely without spoilers by providing live, privacy-respecting progress visibility (status, percentage, episode count, and furthest watched season/episode) directly on the Series Profile page.
- Improve recommendation relevance so users recommend genuinely new discoveries that fit each friend's active streaming subscriptions and dubbed/subtitled preferences.
- Preserve complete user agency and privacy: every friend remains selectable regardless of warnings, and all friend progress, list names, subscriptions, and audio preferences strictly obey server-side privacy settings.
- Keep friend progress and recommendation context live and accurate without introducing cross-user invalidation overhead into the Layer 2 per-user Series Profile response cache.

### Success Criteria and Key Metrics
- **Zero Privacy Leakage:** 100% of API responses for both the Series Recommendations section and the Recommendation Candidates preview omit:
  - Status, percentage, episode counts, milestones, and list presence whenever a friend's `visibility.watchingProgress` is `private`;
  - Private custom list names (only custom lists whose own visibility grants access to the sender are named);
  - Active subscriptions whenever a friend's `visibility.subscriptions` does not permit friends;
  - Audio/subtitle preferences whenever a friend's `visibility.audioPreference` does not permit friends.
- **Anti-Spoiler History Continuity:** 100% of active friends to whom the user has recommended a series remain listed in the Series Recommendations section (showing the latest recommendation sent to each friend), even after the recipient reads or dismisses the inbox notification; unfriended or blocked users immediately disappear.
- **Accurate Compatibility Evaluation:** 100% of friends with visible subscriptions and audio preferences receive deterministic streaming-match and audio/subtitle compatibility signals against the series's current streaming availability entries, with zero false incompatibility warnings when availability language metadata is unspecified.
- **Non-Blocking UX & Fast Filtering:** 100% of friends remain selectable in the Share Series modal regardless of status or compatibility alerts, and the two quick-filter toggles (*Hide already watched/saved* and *Matching streaming*) combine cleanly with existing circle and search filters.
- **Performance, Localization & Accessibility:** 95% of recommendation tracking and candidate context queries complete within 400 ms locally using batched queries (no N+1 per friend); 100% of UI labels, progress strings, badges, warnings, and filters are localized in `en` and `pt-BR`; 0 critical or serious WCAG 2.1 Level AA violations across desktop (`1280px+`) and mobile (`375px`).

## User stories

- **US1 (Avoid Spoilers with Friends I Recommended To):** As an authenticated user viewing a series profile, I want to see a dedicated section listing the friends I have already recommended this series to along with their live status, watched percentage, episode count, and furthest watched episode (e.g., `Watching · 42% · 12/28 eps · up to S2E04`) so that I know exactly how far I can talk about the show without giving spoilers.
- **US2 (Keep Tracking Even After Inbox Dismissal):** As a recommender, I want friends I recommended a series to to stay visible in the series's recommendations section even after they read or dismiss the inbox notification, so I can keep tracking their progress until they finish the series.
- **US3 (Update or Resend a Recommendation Note):** As a recommender, I want a quick action on a recommended friend's row to resend or update my recommendation note without losing track of who I already recommended the series to.
- **US4 (See Who Recommended This Series to Me):** As an authenticated user viewing a series profile, I want a compact notice when one or more friends have recommended this series to me (with their note) so I remember who suggested it.
- **US5 (Check If a Friend Already Has or Watched the Series Before Recommending):** As a user opening the Recommend/Share Series modal, I want to see whether each friend has already watched the series, is currently watching it, has saved it in their watchlist/visible lists, or was already recommended by me so I focus on helping friends discover something new.
- **US6 (Match Friend Subscriptions & Audio/Subtitle Preferences):** As a user choosing friends to recommend a series to, I want to see each friend's visible streaming subscription match (e.g., `Subscribes to Netflix ✓`) and audio/subtitle compatibility or warning (e.g., `Dubbed only PT-BR ⚠ Subtitled only on Rakuten Viki`) so I make thoughtful recommendations suited to how they actually watch.
- **US7 (Filter Candidates Quickly Without Blocking Exceptions):** As a user with many friends, I want quick toggles to hide friends who already watched/saved the series or filter to friends with a matching streaming subscription, while still being able to select any friend manually whenever I want.
- **US8 (Respect Private Progress & Preferences):** As a privacy-conscious friend who sets `watchingProgress`, `subscriptions`, or `audioPreference` to `Private`, I want my hidden data to be completely omitted from my friends' tracking sections and recommendation modals, displaying only a neutral privacy notice where appropriate.

## Core features

### 1. Series Profile Recommendations & Anti-Spoiler Tracking Section
Adds a dedicated, authenticated-only social section inside the Series Profile view to track friends' progress on that series.

At a high level, a dedicated live endpoint returns (a) the list of active friends to whom the signed-in user has sent a recommendation for this series (most recent share per friend, regardless of whether the recipient read or dismissed the inbox item) enriched with live progress data, and (b) a concise list of active friends who have recommended this series to the signed-in user.

- **FR1 (Sent Recommendations List):** For the signed-in user on `/series/:id`, list every active friend to whom the user has sent at least one recommendation for this series, ordered by most recent recommendation first (`sharedAt DESC`). If the user recommended the same series to the same friend more than once (e.g., after dismissal or note update), show one deduplicated row per friend reflecting the latest recommendation timestamp and note.
- **FR2 (Relationship Boundary):** Only current accepted, active friends appear in sent and received lists. If a friendship ends or either user blocks the other, the user immediately disappears from the section (consistent with existing mutual share cleanup).
- **FR3 (Anti-Spoiler Progress Summary):** For each recommended friend, compute live progress against the series's episode catalog:
  - When the friend's `visibility.watchingProgress` permits the viewer (`friends` or `public`):
    - **Watch Status:** `not_in_watchlist` (Not added), `want_to_watch` (Want to watch), `watching` (Watching), or `watched` (Watched).
    - **Watched Episodes & Percentage:** `watchedEpisodesCount`, `totalEpisodesCount`, and integer `progressPercent` (`0` to `100`, capped at `100`, `0` when `totalEpisodesCount === 0`).
    - **Furthest Watched Episode Milestone:** Highest `(season, episodeNumber)` watched by the friend (e.g., `S2E04` in `en`, `T2E04` in `pt-BR`) when at least 1 episode is watched and the series is not 100% completed (or `null` when 0 episodes watched or completed).
  - When the friend's `visibility.watchingProgress` is `private`:
    - Return `progressHidden: true` and omit (`null`) status, percentage, episode counts, and milestone. The UI renders a neutral **Private progress** (*Progresso privado*) indicator.
- **FR4 (Quick Resend / Update Note & Primary Action):**
  - Each friend row displays the friend's visible identity (respecting `visibility.displayName` and `visibility.avatar` with a link to `/u/:username`), recommendation date, optional note, progress bar + formatted anti-spoiler text (e.g., `Watching · 42% · 12/28 eps · up to S2E04` / `Assistindo · 42% · 12/28 eps · até T2E04`), and a quick **Update note / Resend** action that opens the share flow pre-targeted to that friend.
  - The section header includes a prominent **Recommend to friends** button and a clear empty state when the user has not yet recommended this series to anyone.
- **FR5 (Received Recommendations Notice):** When one or more active friends have recommended this series to the signed-in user (active or previously read inbox shares), display a subtle compact banner/summary within the section showing who recommended it and their note (if present).

### 2. Smart Recommendation Candidates Context (Pre-Send Intelligence)
Provides live per-friend context inside the Share/Recommend Series modal before the user sends recommendations.

At a high level, when opening the Share Series modal for a specific series, the frontend fetches a dedicated live candidates payload containing every active friend enriched with privacy-filtered series status/lists, already-recommended indicator, active streaming subscriptions, audio/subtitle preference, and computed compatibility signals against the series's current streaming availability.

- **FR6 (Series Status, Visible Lists & Already Recommended Indicator):**
  - `alreadyRecommendedByMe`: `true` if the sender has previously recommended this series to this friend (including dismissed shares), along with the latest `sharedAt`.
  - When the friend's `visibility.watchingProgress` permits the viewer:
    - Return the friend's current watchlist `status` (`null` if not in watchlist), `progressPercent`, `watchedEpisodesCount`, `totalEpisodesCount`.
    - Return `visibleCustomListNames`: names of custom series lists owned by the friend containing this series **only** when that individual list's visibility permits the sender (`public`, `friends`, or `selected` including the sender). Private custom lists must never expose their names.
  - When `visibility.watchingProgress` is `private`: omit status, progress, and custom list names, returning `progressHidden: true`.
- **FR7 (Streaming Subscription Visibility & Matching):**
  - When the friend's `visibility.subscriptions` permits the viewer (`friends` or `public`):
    - Return the friend's active streaming subscriptions and compute `matchingStreamings`: the subset of the friend's active subscriptions that match the series's **current** (`availabilityStatus === 'current'`) streaming availability entries.
    - Highlight positive matches clearly (e.g., `Subscribes to Netflix ✓` / `Assina Netflix ✓`); if the friend has active subscriptions but none carry the series currently, display their active subscriptions neutrally without blocking.
  - When `visibility.subscriptions` is `private`: omit subscription details (`subscriptionsHidden: true`).
- **FR8 (Audio/Subtitle Preference Visibility & Compatibility Rules):**
  - When the friend's `visibility.audioPreference` permits the viewer (`friends` or `public`) and the friend configured an `audioPreference`:
    - Evaluate compatibility against the series's **current** streaming availability entries—prioritizing entries matching the friend's active subscriptions (when available and visible), falling back to all current availability entries for the series:
      - **Dubbed requirement (`dubbed_only` or `prefer_dubbed`):**
        - `compatible` if at least one relevant current availability entry includes the friend's `preferredAudioLanguage` in `dubbedLanguages` (or any dubbed language if `preferredAudioLanguage` is `null`).
        - `incompatible` if relevant availability entries have explicit language metadata and **none** satisfy the dubbing preference (for example, all relevant entries are marked `subtitledOnly = true` such as *Rakuten Viki*, or all entries with dubbing info lack the friend's required language). Show an explicit, localized warning naming the relevant platform(s) (e.g., `Dubbed only PT-BR ⚠ Subtitled only on Rakuten Viki`).
        - `unknown` if relevant entries have no language metadata recorded (or no current availability entries exist)—display the friend's preference neutrally with **no** warning.
      - **Subtitled requirement (`subtitled_only` or `prefer_subtitled`):**
        - `compatible` if at least one relevant current availability entry includes the friend's `preferredAudioLanguage` in `subtitleLanguages` (or any subtitle language / `subtitledOnly = true` if `preferredAudioLanguage` is `null`).
        - `incompatible` if relevant entries explicitly record `subtitleLanguages` and none include the friend's `preferredAudioLanguage`.
        - `unknown` if subtitle metadata is not recorded.
      - **No preference (`no_preference`):** always `neutral` (no warning).
    - Differentiate visual urgency slightly between strict preferences (`dubbed_only` / `subtitled_only` -> warning tone) and soft preferences (`prefer_dubbed` / `prefer_subtitled` -> soft informational hint).
  - When `visibility.audioPreference` is `private` (or unset): omit preference details and render no compatibility warning.
- **FR9 (Non-Blocking Selection & Quick Filters):**
  - Every friend checkbox in the Share Series modal must remain enabled and selectable regardless of status (`watched`, `watching`, `alreadyRecommendedByMe`) or compatibility alerts.
  - Provide two quick-filter toggles alongside existing Circle pills and name/`@username` search:
    1. **Hide friends who already watched or saved** (*Ocultar quem já assistiu/tem*): hides friends whose visible status is `watched`, `watching`, or `want_to_watch` (friends with `progressHidden: true` or not in watchlist remain visible).
    2. **Matching streaming only** (*Com streaming compatível*): shows only friends with at least one matching current streaming subscription (`matchingStreamings.length > 0`).
  - Friends already selected remain visible in the selected chips summary bar even if toggled out of the visible list by a filter, matching existing CircleFriendPicker behavior.
  - Submitting a recommendation immediately refreshes the Series Profile's Recommendations section without requiring a full page reload.

## Acceptance criteria

- **AC-01 (US1, FR1, FR3):** Given User A recommended series X (28 episodes) to accepted friend User B, and User B (`watchingProgress = friends`) is `watching` with 12 episodes watched up to Season 2 Episode 4, when User A opens `/series/X`, then the Series Recommendations section lists User B with `Watching`, `42%` (or exact rounded %), `12/28 eps`, `up to S2E04` (`até T2E04` in `pt-BR`), and a visual progress bar.
- **AC-02 (US2, FR1, FR2):** Given User B dismisses User A's recommendation from User B's inbox, when User A reloads `/series/X`, then User B still appears in User A's Series Recommendations section with live progress; if User A and User B unfriend or block each other, User B immediately disappears.
- **AC-03 (US3, FR4):** Given User B is listed in User A's Series Recommendations section, when User A clicks *Update note / Resend*, updates the note, and submits, then the share is updated (with a single deduplicated row for User B) and the new note appears immediately in the section.
- **AC-04 (US4, FR5):** Given User C recommended series X to User A with note `"Don't miss episode 5!"`, when User A opens `/series/X`, then the Recommendations section displays a compact received notice crediting User C and showing their note.
- **AC-05 (US5, FR6, FR9):** Given User B already has series X as `Watched` and in a `friends`-visible custom list `"Sci-Fi Classics"` plus a `private` custom list `"Secret Guilty Pleasures"`, when User A opens the Recommend Series modal on `/series/X`, then User B's row displays `Watched` and `"Sci-Fi Classics"`, does **not** display `"Secret Guilty Pleasures"`, and User B's checkbox remains enabled and selectable.
- **AC-06 (US6, FR7, FR8):** Given series X is currently available on *Rakuten Viki* (`subtitledOnly = true`, `subtitleLanguages = ['pt-BR']`) and User B (`subscriptions = friends`, `audioPreference = friends`) subscribes to *Rakuten Viki* and has `audioPreference = dubbed_only` (`pt-BR`), when User A opens the Recommend Series modal on `/series/X`, then User B's row shows a streaming match badge (`Subscribes to Rakuten Viki ✓`) alongside a clear audio warning (`Dubbed only PT-BR ⚠ Subtitled only on Rakuten Viki`), while keeping User B selectable.
- **AC-07 (US6, FR8):** Given series Y has *Netflix* availability with no language metadata recorded (`subtitledOnly = false`, empty language arrays), when User A opens the Recommend Series modal and views User B (`dubbed_only`, `pt-BR`), then User B's preference is displayed neutrally with **no** incompatibility warning.
- **AC-08 (US7, FR9):** Given User A has 3 friends (Friend 1 already `watched` + matching Netflix, Friend 2 not saved + matching Netflix, Friend 3 not saved + no matching streaming), when User A enables both *Hide already watched/saved* and *Matching streaming only*, then only Friend 2 is shown in the visible list; clearing filters restores all 3 friends.
- **AC-09 (US8, FR3, FR6, FR7, FR8):** Given User D sets `watchingProgress = private`, `subscriptions = private`, and `audioPreference = private`, when User A views `/series/X`'s Recommendations section and opens the Recommend Series modal, then API responses omit all of User D's status, progress, lists, subscriptions, and audio preferences, and the UI displays only a neutral `Private progress` indicator without leaking data.
- **AC-10 (FR1, FR9):** Given an unauthenticated visitor opens `/series/X`, then the Series Recommendations section is not shown and no authenticated social API calls fail with `401` errors in the background.

## User experience

### User Profiles and Needs
- **Active Recommenders:** Want to share shows their friends will genuinely enjoy and follow along safely without ruining plot twists.
- **Friends Receiving Recommendations:** Want their privacy boundaries respected while letting trusted friends know where they are in a show so conversations stay spoiler-free.

### Main Flows and Interactions
1. **Viewing Anti-Spoiler Progress on Series Profile:**
   - Authenticated user opens `/series/:id` and sees the **Friend Recommendations** section (positioned cleanly alongside existing series tracking/streaming sections, before Cast/Crew).
   - If friends recommended the series to the user, a compact notice appears at the top of the section.
   - Each friend the user recommended the series to appears as a structured row/card with avatar, name/handle link, status badge, percentage + progress bar, episode count + furthest episode milestone (`up to S2E04` / `até T2E04`), recommendation date/note, and a quick *Resend / Update note* button.
2. **Recommending with Smart Context:**
   - User clicks **Recommend to friends** (from the section or header).
   - Modal opens with Circle filter pills, name/`@username` search, and the two new quick-filter toggles (*Hide already watched/saved*, *Matching streaming*).
   - Each friend row displays concise, scannable contextual pills: series status/visible lists, `Already recommended`, matching/active streaming subscriptions, and audio/subtitle preference with ✓ match or ⚠ warning badge.
   - User selects one or more friends, adds an optional note, submits, and immediately sees the updated friends list in the Series Profile's Recommendations section.

### UI/UX and Accessibility Requirements
- **Visual Clarity & Anti-Clutter:** Contextual pills in each modal friend row must wrap cleanly with consistent hierarchy (identity on top, compact status/streaming/audio chips below) so mobile (`375px`) and desktop dialogs stay readable and scrollable.
- **Accessible Progress & Warnings:** Progress bars must expose `role="progressbar"` with localized `aria-label`, `aria-valuenow`, `aria-valuemin="0"`, and `aria-valuemax="100"`. Warning states must pair color with explicit icons (`⚠` / `✓`) and text—never relying on color alone.
- **Keyboard & Focus Management:** Quick-filter toggles use `aria-pressed` (or checkbox inputs with labels), modal retains Escape-to-close and focus management, and unauthenticated visitors trigger zero unnecessary authenticated social requests.
- **Bilingual Copy:** 100% of labels, milestones (`S2E04` vs `T2E04`), compatibility badges, warnings, filter labels, and empty states localized in `en` and `pt-BR`.

## High-level technical constraints

- **Cache Isolation:** Live friend progress and recommendation candidate data must be served through dedicated authenticated endpoints separate from the Layer 2 cached Series Profile payload (`user_series_profile_cache`), avoiding cross-user cache invalidation fan-out while guaranteeing real-time progress accuracy.
- **Dependency on Delivery 2:** Requires Delivery 2's (`prd-audio-subtitle-preferences-and-availability`) user `audioPreference`/`preferredAudioLanguage`, `visibility.audioPreference`, `visibility.watchingProgress`, and Series Streaming Availability `dubbedLanguages`/`subtitleLanguages`/`subtitledOnly` fields.
- **Batched Data Retrieval:** All friend progress, visible custom lists, active subscriptions, and audio preferences must be aggregated in batched database queries per request (no N+1 per friend).
- **Server-Side Privacy Enforcement:** Every privacy boundary (`watchingProgress`, `subscriptions`, `audioPreference`, `displayName`, `avatar`, and individual custom list visibility) must be enforced strictly on the backend before constructing API responses.
- **Unauthenticated Safety:** The frontend must only fetch recommendation tracking/candidate endpoints when the user is authenticated (preventing background `401` noise for anonymous visitors).

## Out of scope

- Allowing users to message/chat back-and-forth or post episode comments/reactions inside the Series Profile (keeping the platform strictly non-social-network).
- Showing progress of friends to whom the user did **not** recommend the series on the main Series Recommendations list (pre-send status is surfaced inside the Recommend Series modal instead).
- Automatic push notifications, email alerts, or in-app activity feed when a friend finishes an episode.
- Deleting or revoking a previously sent recommendation from the recipient's history (senders can update/resend notes; recipients control inbox dismissal).
- Episode-level spoiler notes or timestamps beyond the furthest watched `(season, episode)` milestone.
