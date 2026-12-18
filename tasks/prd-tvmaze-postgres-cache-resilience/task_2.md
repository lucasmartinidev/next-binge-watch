# Task 2.0: Implement search query normalization/hashing, TVmaze credit pre-sorting, and cache `.env` config

## Overview

Implement deterministic accent/punctuation-insensitive search query normalization and SHA-256 hashing, chronological pre-sorting for raw TVmaze person cast/crew credits, and validated `.env` configuration for Layer 1 TTLs, rate limits, and cleanup intervals.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Follow strict TypeScript typing (zero `any`), pure immutable array sorting (copy before `.sort`), named constants (no magic numbers), `<= 100` lines/file, `<= 30` lines/function, and `.env.example` documentation.
</rules>

<requirements>
- FR1, FR2: NFD accent removal, lowercase, single-space alphanumeric normalization, and SHA-256 hashing.
- FR4: Chronological pre-sorting of `TvmazeCastCredit[]` and `TvmazeCrewCredit[]` preserving full `_embedded` structure.
- FR9, FR13: Validated `.env` configuration with safe defaults.
</requirements>

## Subtasks

- [x] 2.1 Create `backend/src/data/searchQueryNormalizer.ts` exporting `normalizeSearchQuery` and `hashNormalizedSearchQuery` (handling empty normalized fallback safely).
- [x] 2.2 Create `backend/src/data/tvmazeCreditSorter.ts` exporting `sortTvmazeCastCredits` and `sortTvmazeCrewCredits` reusing date comparison rules from `personCreditSort.ts` (extract shared premiere comparator if needed to avoid circular `data -> services` dependency!).
- [x] 2.3 Create `backend/src/config/tvmazeCacheConfig.ts`, wire it into `backend/src/config/env.ts`, and document all new optional env keys in `backend/.env.example`.
- [x] 2.4 Write unit tests for normalization/hashing, credit pre-sorting, and env config validation.

## Implementation details

Follow "Primary interfaces", `TvmazeCacheConfig`, and "External source to contract mapping" in `tasks/prd-tvmaze-postgres-cache-resilience/techspec.md`. Keep dependency direction strictly `config -> routes -> services -> data -> types` (move shared premiere comparison helper to a neutral module if shared between `data/` and `services/`).

## Related acceptance criteria

- AC-01
- AC-02
- AC-04
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-01 - `searchQueryNormalizer` strips accents, punctuation, casing, and hashes cleanly
- [x] UT-02 - `tvmazeCreditSorter` pre-sorts cast and crew credits newest-premiere-first
- [x] UT-03 - `tvmazeCacheConfig` parses valid defaults and rejects invalid env integers

### Integration tests (if applicable)

- N/A for this task.

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/data/searchQueryNormalizer.ts`
- `backend/src/data/searchQueryNormalizer.test.ts`
- `backend/src/data/tvmazeCreditSorter.ts`
- `backend/src/data/tvmazeCreditSorter.test.ts`
- `backend/src/config/tvmazeCacheConfig.ts`
- `backend/src/config/tvmazeCacheConfig.test.ts`
- `backend/src/config/env.ts`
- `backend/.env.example`
