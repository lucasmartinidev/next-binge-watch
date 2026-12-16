# Task 4.0: Frontend circle types, API client, i18n, hook, and reusable CircleFriendPicker

## Overview

Implement frontend TypeScript contracts, `friendCircleApi`, bilingual (`en` & `pt-BR`) dictionaries, `useFriendCircles` hook, and the reusable `CircleFriendPicker` component with snapshot selection semantics for Delivery 4 and Delivery 5.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for small single-responsibility components (≤ 30 lines), explicit props, hook encapsulation, WCAG 2.1 Level AA keyboard/ARIA controls, and Cyber-Neon Tailwind tokens.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `components/hooks → services → backend`, ≤ 100 lines/file, ≤ 30 lines/function, zero blank lines inside functions, zero `any`, bilingual parity, and ≥ 80% coverage.
</rules>

<requirements>
- FR13: Build reusable `CircleFriendPicker` supporting optional circle filter pills, one-click **Select circle** / **Deselect circle** expanding current members into deduplicated `selectedUserIds` (snapshot semantics), live search by `@username`/`displayName`, and selected recipient chips with individual remove (`×`).
- FR14: Localize all circle and picker labels, helper text, and errors in `en` and `pt-BR`.
</requirements>

## Subtasks

- [x] 4.1 Create `frontend/src/types/friendCircle.ts` and `frontend/src/services/friendCircleApi.ts` with unit tests in `frontend/src/services/friendCircleApi.test.ts` (`UT-03`).
- [x] 4.2 Create `frontend/src/i18n/friendCircleEn.ts` and `frontend/src/i18n/friendCirclePtBR.ts`, and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [x] 4.3 Create `frontend/src/hooks/useFriendCircles.ts` managing owner circles and CRUD/membership mutations.
- [x] 4.4 Create `frontend/src/components/friends/CircleFriendPicker.tsx` with unit tests in `frontend/src/components/friends/CircleFriendPicker.test.tsx` (`UT-04`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)**, **Implementation design → Primary interfaces (`CircleFriendPickerProps`)**, and **Development sequencing → Build order (step 4)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-07
- AC-08

## Task tests

### Unit tests (if applicable)

- [x] UT-03 - `friendCircleApi` sends authenticated requests with locale and normalizes error envelopes
- [x] UT-04 - `CircleFriendPicker` filters by circle, bulk-selects/deselects circle members into deduplicated individual IDs, and preserves snapshot semantics

### Integration tests (if applicable)

Not applicable (unit/component tests mock API calls).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/types/friendCircle.ts`
- `frontend/src/services/friendCircleApi.ts`
- `frontend/src/services/friendCircleApi.test.ts`
- `frontend/src/i18n/friendCircleEn.ts`
- `frontend/src/i18n/friendCirclePtBR.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/hooks/useFriendCircles.ts`
- `frontend/src/components/friends/CircleFriendPicker.tsx`
- `frontend/src/components/friends/CircleFriendPicker.test.tsx`
