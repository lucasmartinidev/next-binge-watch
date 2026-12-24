# Code review report - Series Recommendations Anti-Spoiler Tracking & Smart Context Modal

## Summary

- Date: 2026-12-22
- Branch: `feat/user-share-preferences`
- Status: **APPROVED**

## Rule compliance

| Rule                                                    | Status | Notes                                                                                                       |
| ------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| File length `<= 100` lines (`code-standards.md`)        | OK     | Refactored `seriesShareContextRepository.ts` (103 -> 95) and `seriesShareContextMappers.ts` (101 -> 92); all 29 production files `<= 100` lines |
| Function/component length `<= 30` lines (`code-standards.md`, `react` skill) | OK | Extracted helpers/subcomponents in `seriesShareContextMappers.ts`, `useSeriesRecommendations.ts`, `SeriesRecommendationsSection.tsx`, `ShareCandidatePicker.tsx`, `ShareSeriesModal.tsx`, and `SeriesProfileView.tsx`; all functions `<= 30` lines |
| Zero blank lines inside functions (`code-standards.md`) | OK     | Removed internal blank lines from `useSeriesRecommendations.ts` and `useSeriesRecommendationCandidates.ts`  |
| Zero comments & zero `any` (`javascript-typescript.md`) | OK     | Verified across all 29 PRD 3 production files                                                               |
| Reversible migrations (`AGENTS.md`)                     | OK     | `1765800000000_series-shares-tracking-indexes.ts` implements symmetric `up`/`down` with unit test (`UT-07`) |
| React 19 + accessibility + Tailwind (`react` skill)     | OK     | Explicit props, `role="progressbar"`, `aria-pressed` filter toggles, `aria-hidden="true"` icons, responsive mobile stacking |
| Testing & `>= 80%` coverage (`tests.md`)                | OK     | Backend 94.69% stmts / 81.90% branches / 97.69% fns / 97.28% lines; Frontend 88.19% stmts / 80.31% branches / 83.24% fns / 92.38% lines |

## TechSpec alignment

| Technical decision                                                         | Implemented | Notes                                                                                           |
| -------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| Dedicated live endpoints isolated from Layer 2 `user_series_profile_cache` | YES         | `GET /api/series-shares/series/:seriesId` and `/candidates` behind `requireAuth`                |
| Batched PostgreSQL queries (zero N+1 per friend)                           | YES         | `SeriesShareContextRepository` batches profiles, watch state, visible lists, and subscriptions  |
| SQL-level custom list visibility filtering                                 | YES         | `SELECT_FRIENDS_VISIBLE_CUSTOM_LISTS` enforces `public`, `friends`, or `selected` + `list_shares` |
| Server-side privacy redaction (`watchingProgress`, `subscriptions`, `audioPreference`) | YES | Enforced in `seriesShareContextMappers.ts` before building API payloads                         |
| Subscribed-platform-first audio compatibility evaluation                   | YES         | `recommendationCompatibility.ts` + `audioCompatibilityRules.ts` with neutral unknown handling   |
| Authenticated-only frontend tracking hook (zero anonymous `401` noise)     | YES         | `useSeriesRecommendations` gated by `enabled: isAuthenticated`                                  |
| Non-blocking smart Share modal with quick filters and resend prefill       | YES         | Always-enabled checkboxes, `Hide already watched/saved` + `Matching streaming only`, prefill state |

## Verified tasks

| Task                                                                                          | Status   | Notes                                                              |
| --------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------ |
| 1.0 Add `series_shares` tracking indexes migration, backend types, and pure evaluators        | COMPLETE | Migration, types, evaluators, and `UT-01`, `UT-02`, `UT-03`, `UT-07` |
| 2.0 Implement batched `SeriesShareContextRepository` and privacy-enforcing service            | COMPLETE | Batched queries, repository, mappers, service, and service tests   |
| 3.0 Expose live series tracking and candidate context HTTP endpoints in `seriesShareRoutes`   | COMPLETE | Endpoints wired in social routers + `IT-01..IT-04` route tests     |
| 4.0 Implement frontend Series Recommendations & Anti-Spoiler Tracking section                 | COMPLETE | Hook, API client, i18n, section/rows, `SeriesProfileView`, `UT-05` |
| 5.0 Upgrade `ShareSeriesModal` with smart candidate context badges, alerts, and quick filters | COMPLETE | Candidates hook, filters, row/picker, modal prefill, `UT-04`/`UT-06` |
| 6.0 Add Playwright E2E test for anti-spoiler tracking and smart recommendation modal flow     | COMPLETE | `e2e/series-recommendations-tracking.spec.ts` (`E2E-01`) passing   |

## Tests

- Total tests: **469** (`291` backend + `177` frontend + `1` Playwright E2E)
- Passing: **469**
- Failing: **0**
- Coverage:
  - **Backend (`cd backend && npm test && npm run build`):** 94.69% statements | 81.90% branches | 97.69% functions | 97.28% lines (target `>= 80%`)
  - **Frontend (`cd frontend && npm test && npm run lint && npm run typecheck && npm run build`):** 88.19% statements | 80.31% branches | 83.24% functions | 92.38% lines (target `>= 80%`)

## Issues found

| Severity | File                                                                 | Line | Description                                                       | Suggestion                                                       |
| -------- | -------------------------------------------------------------------- | ---- | ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| Low      | `backend/src/data/seriesShareContextRepository.ts`                   | 1-103 | Exceeded 100-line file limit (103 lines)                          | Fixed: extracted `appendToMap` helper (now 95 lines)             |
| Low      | `backend/src/services/seriesShareContextMappers.ts`                  | 63   | Exceeded 100-line limit & `buildCandidate` exceeded 30 lines      | Fixed: extracted `resolveAudioFields` helper (92 lines, `<= 30`) |
| Low      | `frontend/src/hooks/useSeriesRecommendations.ts`, `useSeriesRecommendationCandidates.ts` | 12-44 | Internal blank lines inside hook functions & 35-line hook body | Fixed: removed internal blank lines and tightened to `<= 28` lines |
| Low      | `frontend/src/components/series/SeriesRecommendationsSection.tsx`, `ShareCandidatePicker.tsx`, `ShareSeriesModal.tsx`, `frontend/src/views/SeriesProfileView.tsx` | — | Components exceeded 30-line limit | Fixed: extracted `RecommendationsBody`, `CircleFilterBar`, `CandidateRows`, `SeriesProfileBanners` |

## Strengths

- Clean architectural isolation: live friend tracking and smart candidate context bypass Layer 2 `user_series_profile_cache`, preventing N-to-N cross-user cache invalidation while reusing L1 TVmaze cache and batched SQL queries.
- Strong defense-in-depth privacy: private custom lists are filtered directly in PostgreSQL, and `watchingProgress`, `subscriptions`, and `audioPreference` are redacted server-side with explicit `*Hidden` flags.
- Deterministic audio/subtitle compatibility evaluation cleanly handles strict vs soft preferences, Rakuten Viki subtitled-only warnings, and neutral missing-metadata fallbacks.

## Recommendations

- Consider adding a dedicated unit test for `frontend/src/services/seriesShareContextApi.ts` in a future iteration to raise its file-level coverage from 0% (currently mocked at module level in UI tests).

## Conclusion

The implementation of **Delivery 3 (`prd-series-recommendations-tracking-and-context`)** is **APPROVED**. All code-standards findings were refactored and revalidated across the complete backend (`105/105` files), frontend (`73/73` files, ESLint, TypeScript, Vite build), and Playwright E2E (`1/1`) suites with zero failures and `>= 80%` coverage across every metric.
