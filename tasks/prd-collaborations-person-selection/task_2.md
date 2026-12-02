# Task 2.0: Frontend Core: 8-person limit, multi-person URL/state handoff, and shared selection foundation

## Overview

Update the frontend Collaborations Explorer to enforce `MAX_COLLABORATION_PEOPLE = 8` with bilingual (`en`/`pt-BR`) copy, implement multi-person URL/state handoff (`?personIds=1,2,3` + `location.state.preselectedPeople` with legacy `?personId=` support, reload hydration, and no auto-search), and build the reusable selection hook (`useCollaborationSelection`) and sticky toolbar (`CollaborationSelectionBar`) that will power both Series Profile and Custom People Lists identically.

<skills>
### Skill compliance

- `.agents/skills/react/SKILL.md` (`$react`): Load and apply before implementing or modifying any React component or hook (components `<= 30` lines, explicit props with zero `{...props}` spreading, `useEffect` only for external URL hydration, derived values computed directly during render, semantic buttons + `aria-pressed`/`aria-live`/`aria-describedby`, Tailwind CSS utilities).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `tests.md`, `folder-structure.md`) were read and apply to this task:
- Keep every non-test `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, `<= 3` parameters, zero blank lines inside functions, zero unnecessary comments, and zero `any`.
- Keep all user-facing strings localized in both `en` and `pt-BR`.
- Follow `tests.md` and `AGENTS.md`: run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` with `>= 80%` coverage.
</rules>

<requirements>
- FR1, FR3: Raise `MAX_COLLABORATION_PEOPLE` to `8` in frontend state, counters, and `en`/`pt-BR` copy.
- FR4, FR6, FR7, FR10, FR11: Provide reusable selection-mode state and sticky toolbar (`0` disabled start state, `X / 8` counter, Cancel, Explore Collaborations enabled at `>= 1` selected person, 8-person cap warning, clean cancel reset).
- FR14, FR15, FR16, FR17, FR18: Handoff exclusively the selected 1–8 people to `/collaborations` without auto-running the search, keeping Search disabled at 1 person and enabled at 2–8, deduplicating/capping URL IDs at 8, and surviving reload and `ProtectedRoute` login redirects.
</requirements>

## Subtasks

- [ ] 2.1 Update `frontend/src/i18n/collaborationsEn.ts` and `frontend/src/i18n/collaborationsPtBR.ts` to replace 5-person copy with 8-person copy and add all localized selection-mode, ARIA, and multi-person hydration keys.
- [ ] 2.2 Create `frontend/src/hooks/collaborationNavigation.ts` (`parseInitialPersonIds`, `buildCollaborationsHandoffTarget`, `countDistinctSeriesPeople`, `toCollaborationPersonSummary`) and unit tests (`collaborationNavigation.test.ts`).
- [ ] 2.3 Update `frontend/src/hooks/collaborationHookHelpers.ts` (`MAX_COLLABORATION_PEOPLE = 8`, `useInitialPeopleHydration` via `Promise.allSettled`), `frontend/src/hooks/useCollaborations.ts`, and `frontend/src/views/CollaborationsView.tsx` to support multi-person `?personIds=` + `preselectedPeople` (preserving legacy `?personId=` + `preselectedPerson`) without auto-searching.
- [ ] 2.4 Create `frontend/src/hooks/useCollaborationSelection.ts` and `frontend/src/components/collaborations/CollaborationSelectionBar.tsx` (idle/disabled button + sticky active toolbar with `X / 8`, Cancel, Explore Collaborations enabled at `>= 1`, 8-person limit notice, and polite `aria-live` announcements).
- [ ] 2.5 Add `useCollaborationSelection.test.tsx` and `CollaborationSelectionBar.test.tsx`, and update `useCollaborations.test.tsx`, `CollaborationsView.test.tsx`, and `PersonSearchCombobox.test.tsx` to cover `UT-04`–`UT-08` and `IT-05`; run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.

## Implementation details

Follow [techspec.md](techspec.md) sections **System architecture → Frontend**, **Implementation design → Primary interfaces (`collaborationNavigation.ts`, `useCollaborationSelection.ts`, `CollaborationSelectionBar.tsx`)**, **Data models (`CollaborationsHandoffQuery`)**, and **Technical considerations → Key decisions (URL + `location.state` Dual Handoff, Shared Hook + Sticky Bar)**.

## Related acceptance criteria

- AC-01
- AC-03
- AC-04
- AC-06
- AC-08
- AC-09
- AC-10

## Task tests

### Unit tests (if applicable)

- [ ] UT-04 - `parseInitialPersonIds` and `buildCollaborationsHandoffTarget` normalize, deduplicate, and cap at 8
- [ ] UT-05 - `countDistinctSeriesPeople` deduplicates people across Cast and Crew (including `crew: null`)
- [ ] UT-06 - `useCollaborationSelection` lifecycle: disabled at 0, enables Explore at `>= 1`, caps at 8, cancels
- [ ] UT-07 - `CollaborationSelectionBar` renders idle/disabled/active states, counter `X / 8`, limit notice, ARIA
- [ ] UT-08 - `useCollaborations` pre-populates exclusively from `initialPersonIds`/`initialPeople` without auto-search

### Integration tests (if applicable)

- [ ] IT-05 - `CollaborationsView` + `ProtectedRoute` handles 1-person vs multi-person handoff, reload hydration, and login redirect

### E2E tests (if applicable)

Not applicable for this task (covered in Task 4.0).

## Relevant files

- `frontend/src/i18n/collaborationsEn.ts`
- `frontend/src/i18n/collaborationsPtBR.ts`
- `frontend/src/hooks/collaborationNavigation.ts`
- `frontend/src/hooks/collaborationNavigation.test.ts`
- `frontend/src/hooks/collaborationHookHelpers.ts`
- `frontend/src/hooks/useCollaborations.ts`
- `frontend/src/hooks/useCollaborations.test.tsx`
- `frontend/src/hooks/useCollaborationSelection.ts`
- `frontend/src/hooks/useCollaborationSelection.test.tsx`
- `frontend/src/components/collaborations/CollaborationSelectionBar.tsx`
- `frontend/src/components/collaborations/CollaborationSelectionBar.test.tsx`
- `frontend/src/components/collaborations/PersonSearchCombobox.test.tsx`
- `frontend/src/views/CollaborationsView.tsx`
- `frontend/src/views/CollaborationsView.test.tsx`
