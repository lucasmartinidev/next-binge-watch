# Task 4.0: Frontend series-share types, API client, i18n, unread summary context, hooks, and header badge

## Overview

Implement frontend TypeScript DTOs, `seriesShareApi`, complete `en` and `pt-BR` dictionaries, the navigation/action-triggered `SeriesShareSummaryContext` (zero background polling), `useSeriesShareInbox` hook, and the discreet unread badge on **Shared with Me** in `Header.tsx`.

<skills>
### Skill compliance

Load and follow `.agents/skills/react/SKILL.md` (`$react`) for context/hook design, keeping components ≤ 30 lines, avoiding unnecessary `useEffect`/memoization, encapsulating HTTP calls in `services/`, accessible `aria-label` badge markup, and Tailwind Cyber-Neon tokens.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed reading and compliance with `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`). Relevant constraints: `hooks → services → backend`, ≤ 100 lines/file, ≤ 30 lines/function/component, zero blank lines inside functions, zero `any`, bilingual parity, and ≥ 80% coverage.
</rules>

<requirements>
- FR10, FR11, FR13: Render a discreet numeric badge on **Shared with Me** in `Header.tsx` whenever `unreadCount > 0`, synced on login, route navigation, and action completions (`refreshUnreadCount`) without `setInterval` polling, with localized `en`/`pt-BR` dictionaries.
</requirements>

## Subtasks

- [x] 4.1 Create `frontend/src/types/seriesShare.ts` and `frontend/src/services/seriesShareApi.ts` with unit tests in `frontend/src/services/seriesShareApi.test.ts` (`UT-03`).
- [x] 4.2 Create `frontend/src/i18n/seriesShareEn.ts` and `frontend/src/i18n/seriesSharePtBR.ts`, and spread them into `frontend/src/i18n/en.ts` and `frontend/src/i18n/ptBR.ts`.
- [x] 4.3 Create `seriesShareSummaryContextValue.ts`, `SeriesShareSummaryContext.tsx` (zero polling), `useSeriesShareSummary.ts`, and `useSeriesShareInbox.ts` under `frontend/src/hooks/`.
- [x] 4.4 Update `frontend/src/components/layout/Header.tsx` to display the unread count badge with descriptive `aria-label` on **Shared with Me**, and add unit tests in `frontend/src/components/layout/layoutAndCommon.test.tsx` (`UT-04`).

## Implementation details

Follow `techspec.md` sections **System architecture → Component overview (Frontend)** and **Development sequencing → Build order (step 4)**.

## Related acceptance criteria

- AC-03
- AC-04
- AC-06

## Task tests

### Unit tests (if applicable)

- [x] UT-03 - `seriesShareApi` sends authenticated requests with locale and normalizes error envelopes
- [x] UT-04 - `SeriesShareSummaryContext` & `Header` display unread badge on login/navigation and refresh immediately without background polling

### Integration tests (if applicable)

Not applicable (unit/hook tests mock API responses).

### E2E tests (if applicable)

Not applicable (covered in Task 6.0).

## Relevant files

- `frontend/src/types/seriesShare.ts`
- `frontend/src/services/seriesShareApi.ts`
- `frontend/src/services/seriesShareApi.test.ts`
- `frontend/src/i18n/seriesShareEn.ts`
- `frontend/src/i18n/seriesSharePtBR.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/ptBR.ts`
- `frontend/src/hooks/seriesShareSummaryContextValue.ts`
- `frontend/src/hooks/SeriesShareSummaryContext.tsx`
- `frontend/src/hooks/useSeriesShareSummary.ts`
- `frontend/src/hooks/useSeriesShareInbox.ts`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/layoutAndCommon.test.tsx`
