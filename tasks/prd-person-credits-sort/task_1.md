# Task 1.0: Implement `personCreditSort` helper and unit tests

## Overview

Create the pure backend helper module `backend/src/services/personCreditSort.ts` to validate/normalize upstream TVmaze `show.premiered` strings (`YYYY-MM-DD` or `YYYY`) and stably sort person credit entries in descending recency order, along with comprehensive isolated unit tests.

<skills>
### Skill compliance

No implementation skills in `.agents/skills/` apply to this backend-only task (`.agents/skills/react/SKILL.md` applies only to frontend React code).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:

- Keep `backend/src/services/personCreditSort.ts` ≤ 100 lines, each function ≤ 30 lines, ≤ 3 parameters, 0 comments, 0 blank lines inside functions, and no `any`.
- Use `const` by default, strict equality (`===`), and pure non-mutating array operations.
- Follow FIRST testing principles in `backend/src/services/personCreditSort.test.ts` with no mocks needed and ≥ 80% coverage.
- No deviations.
</rules>

<requirements>
- FR1: Sort credits in descending order by `premieredYear`.
- FR2: Support the same descending recency rules for both cast and crew credits.
- FR3: Break same-year ties by full premiere date (`premiered`) descending, placing full `YYYY-MM-DD` dates ahead of year-only `YYYY` entries of the same year.
- FR4: Preserve original upstream order (stable sort) on ties without mutating caller arrays.
- FR5: Normalize missing, empty, or invalid `premiered` values to `premieredYear: null` and place them at the end of the sorted list.
</requirements>

## Subtasks

- [ ] 1.1 Create `backend/src/services/personCreditSort.ts` exporting `CreditSortInput`, `extractPremieredYear`, and `sortPersonCredits` following the sorting and calendar-validation rules in `techspec.md`.
- [ ] 1.2 Create `backend/src/services/personCreditSort.test.ts` covering `UT-01` through `UT-05` (descending years, same-year full-date tie-breaking, year-only precedence, stable ties, invalid/empty/`null` dates, and non-mutation of input array).
- [ ] 1.3 Run `npm test` (targeting `personCreditSort.test.ts`) from `backend/` to verify all new unit tests pass.

## Implementation details

See `techspec.md` sections **System architecture > Component overview**, **Implementation design > Primary interfaces**, and **Technical considerations > Key decisions**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05

## Task tests

### Unit tests

- [ ] UT-01 - `sortPersonCredits` sorts credits by descending `premieredYear`
- [ ] UT-02 - `sortPersonCredits` breaks same-year ties by full `premiered` date descending
- [ ] UT-03 - `sortPersonCredits` preserves original order for identical dates
- [ ] UT-04 - `sortPersonCredits` places `null`, empty, and invalid `premiered` values last
- [ ] UT-05 - `extractPremieredYear` validates `YYYY-MM-DD` and `YYYY` and rejects invalid text

### Integration tests

Not applicable to Task 1.0 (covered in Task 3.0).

### E2E tests

Not applicable per `techspec.md`.

## Relevant files

- `tasks/prd-person-credits-sort/prd.md`
- `tasks/prd-person-credits-sort/techspec.md`
- `backend/src/services/personCreditSort.ts` (new)
- `backend/src/services/personCreditSort.test.ts` (new)
- `backend/src/types/person.ts`
