# Task 2.0: Integrate credit sorting into `PersonService` and update service unit tests

## Overview

Wire `extractPremieredYear` and `sortPersonCredits` (from Task 1.0) into `backend/src/services/personService.ts` so `getPersonProfile` returns both `castCredits` and `crewCredits` sorted by descending premiere recency while preserving list badges and partial-failure degradation, and update `backend/src/services/personService.test.ts`.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:

- Keep `backend/src/services/personService.ts` ≤ 100 lines, every function/method ≤ 30 lines, ≤ 3 parameters, 0 comments, 0 blank lines inside functions, and no `any`.
- Preserve the existing `PersonProfile` and `PersonSeriesCredit` contracts without adding or renaming fields.
- Mock only external boundaries (`TvmazeClient` / repository boundaries) in `backend/src/services/personService.test.ts`.
- No deviations.
</rules>

<requirements>
- FR1: Sort `castCredits` returned by `PersonService.getPersonProfile` by descending `premieredYear`.
- FR2: Sort `crewCredits` returned by `PersonService.getPersonProfile` using the same descending recency rules.
- FR3: Break same-year ties by full `show.premiered` descending.
- FR4: Preserve original upstream order on ties.
- FR5: Place credits with missing or invalid `show.premiered` (`premieredYear: null`) at the end of each list.
- FR6: Preserve `null` credit list semantics and `partialData: true` when either cast or crew retrieval fails upstream.
- FR7: Preserve all existing `PersonSeriesCredit` attributes and authenticated `lists` badges on the sorted arrays.
</requirements>

## Subtasks

- [ ] 2.1 Update `buildCredit`, `mapCastCredits`, and `mapCrewCredits` in `backend/src/services/personService.ts` to use `extractPremieredYear` and `sortPersonCredits` from `./personCreditSort` before `loadBadges` and `attachSeriesBadges`.
- [ ] 2.2 Verify `backend/src/services/personService.ts` remains ≤ 100 lines and complies with all code standards.
- [ ] 2.3 Update `backend/src/services/personService.test.ts` to cover `UT-06`, `UT-07`, and `UT-08` (both credit lists sorted with tie-breaking and undated items last, partial degradation with sorted surviving list, and accurate watchlist `lists` badges on sorted credits).
- [ ] 2.4 Run `personService.test.ts` via Vitest in `backend/` to confirm all tests pass.

## Implementation details

See `techspec.md` sections **System architecture > Component overview**, **Implementation design > Primary interfaces**, and **Implementation design > Data models**. Depends on Task 1.0.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07

## Task tests

### Unit tests

- [ ] UT-06 - `PersonService.getPersonProfile` sorts both `castCredits` and `crewCredits`
- [ ] UT-07 - `PersonService.getPersonProfile` preserves partial degradation when one list fails
- [ ] UT-08 - `PersonService.getPersonProfile` retains accurate `lists` badges after sorting

### Integration tests

Not applicable to Task 2.0 (covered in Task 3.0).

### E2E tests

Not applicable per `techspec.md`.

## Relevant files

- `tasks/prd-person-credits-sort/prd.md`
- `tasks/prd-person-credits-sort/techspec.md`
- `backend/src/services/personCreditSort.ts`
- `backend/src/services/personService.ts`
- `backend/src/services/personService.test.ts`
- `backend/src/types/person.ts`
- `backend/src/types/tvmaze.ts`
