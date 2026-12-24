# Task 1.0: Add `series_shares` tracking indexes migration, backend types, and pure progress & compatibility evaluators

## Overview

Create the reversible index migration on `series_shares`, define backend contracts in `seriesShareContext.ts`, and implement pure domain evaluators for anti-spoiler episode progress (`furthestWatchedEpisode`, percentage) and streaming/audio compatibility matching.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Load migrations dynamically via `path.resolve` in unit tests (never statically import `../../migrations/*.ts`).
- Maintain `>= 80%` coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR3: Compute watch status, `watchedEpisodes`, `totalEpisodes`, integer `progressPercent` (0 when 0 episodes), and `furthestWatchedEpisode` (`{ season, number } | null`).
- FR7: Intersect active friend streaming subscriptions with current (`availabilityStatus === 'current'`) series availability entries.
- FR8: Deterministically evaluate audio/subtitle compatibility (`compatible`, `incompatible`, `unknown`, `neutral`) with severity (`none`, `info`, `warning`) and zero false warnings when availability metadata is unset.
</requirements>

## Subtasks

- [x] 1.1 Create reversible migration `backend/migrations/1765800000000_series-shares-tracking-indexes.ts` adding `idx_series_shares_sender_series` and `idx_series_shares_recipient_series`.
- [x] 1.2 Create `backend/src/types/seriesShareContext.ts` with all tracking, candidate, milestone, and compatibility types.
- [x] 1.3 Create `backend/src/services/seriesProgressEvaluator.ts` implementing `evaluateFriendSeriesProgress`.
- [x] 1.4 Create `backend/src/services/recommendationCompatibility.ts` implementing `matchStreamingSubscriptions` and `evaluateAudioCompatibility`.
- [x] 1.5 Add unit tests (`UT-01`, `UT-02`, `UT-03`, `UT-07`) covering 0-episode/partial/100% progress, Rakuten Viki subtitled-only warning, soft vs strict preferences, missing metadata neutrality, and migration `up`/`down`.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> Primary interfaces**
- **Implementation design -> Data models** (`SentSeriesRecommendationItem`, `AudioCompatibilityEvaluation`, `SeriesRecommendationCandidate`, Database schema delta).

## Related acceptance criteria

- AC-01
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

- [x] UT-01 - `evaluateFriendSeriesProgress` computes status, %, episode counts, and furthest milestone
- [x] UT-02 - `evaluateAudioCompatibility` covers dubbed_only, prefer_dubbed, subtitled_only & no-metadata
- [x] UT-03 - `matchStreamingSubscriptions` intersects active subscriptions with current availability
- [x] UT-07 - Migration `1765800000000_series-shares-tracking-indexes` `up` and `down`

### Integration tests

Not applicable for this task (covered in Tasks 2.0 and 3.0).

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/migrations/1765800000000_series-shares-tracking-indexes.ts` (new)
- `backend/src/data/migrationSeriesSharesTrackingIndexes.test.ts` (new)
- `backend/src/types/seriesShareContext.ts` (new)
- `backend/src/services/seriesProgressEvaluator.ts` (new)
- `backend/src/services/seriesProgressEvaluator.test.ts` (new)
- `backend/src/services/recommendationCompatibility.ts` (new)
- `backend/src/services/recommendationCompatibility.test.ts` (new)
