# Task 4.0: Implement frontend Series Recommendations & Anti-Spoiler Tracking section on `SeriesProfileView`

## Overview

Create frontend types, API client, authenticated-only hook, localized copy (`en` / `pt-BR`), and the `SeriesRecommendationsSection` + `SentRecommendationRow` components on `SeriesProfileView`, displaying live anti-spoiler progress bars/milestones, received recommendation notices, quick resend/update-note triggers, and zero background requests for unauthenticated visitors.

<skills>
### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Must be loaded before authoring or editing any frontend files. Ensure accessible `role="progressbar"` attributes (`aria-label`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`), semantic headings, responsive layout (`375px`+), and clean modular components `<= 100` lines.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Encapsulate API calls inside `frontend/src/services/seriesShareContextApi.ts` (never call `fetch` directly in views/components).
- Guard hook calls with `isAuthenticated` so anonymous visits never trigger `401` errors.
- Maintain `>= 80%` coverage and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.
</rules>

<requirements>
- FR1, FR2, FR3: Show deduplicated sent recommendations with status, progress bar, percentage, episode count, and localized furthest episode milestone (`S2E04` / `T2E04`), or neutral `Private progress` badge when `progressHidden`.
- FR4: Show date/note, quick *Resend / Update note* button per friend, prominent *Recommend to friends* CTA, and clean empty state.
- FR5: Show compact received-recommendations notice when friends recommended this series to the viewer.
</requirements>

## Subtasks

- [ ] 4.1 Create `frontend/src/types/seriesShareContext.ts` and `frontend/src/services/seriesShareContextApi.ts`.
- [ ] 4.2 Create `frontend/src/hooks/useSeriesRecommendations.ts` gated by `enabled: isAuthenticated`.
- [ ] 4.3 Add localized strings (`en` and `pt-BR`) for section headings, status labels, milestone format (`up to S{s}E{e}` / `até T{s}E{e}`), `Private progress`, received notice, resend CTA, and empty state.
- [ ] 4.4 Create `frontend/src/components/series/SentRecommendationRow.tsx` and `SeriesRecommendationsSection.tsx`.
- [ ] 4.5 Wire `SeriesRecommendationsSection` into `frontend/src/views/SeriesProfileView.tsx` (authenticated only) with resend prefill state and post-share reload callback.
- [ ] 4.6 Add component tests (`UT-05`) verifying progress display, `S#E#`/`T#E#` formatting, `Private progress`, received notice, resend trigger, and zero calls when unauthenticated.

## Implementation details

See `techspec.md` sections:
- **System architecture -> Component overview**
- **Implementation design -> Data models -> `SentSeriesRecommendationItem`, `SeriesRecommendationTrackingResponse`**

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-09
- AC-10

## Task tests

### Unit tests

- [ ] UT-05 - `SeriesRecommendationsSection` & `SentRecommendationRow` render progress, private, received

### Integration tests

Not applicable for this task (covered in Tasks 2.0 and 3.0).

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/types/seriesShareContext.ts` (new)
- `frontend/src/services/seriesShareContextApi.ts` (new)
- `frontend/src/hooks/useSeriesRecommendations.ts` (new)
- `frontend/src/components/series/SentRecommendationRow.tsx` (new)
- `frontend/src/components/series/SeriesRecommendationsSection.tsx` (new)
- `frontend/src/components/series/SeriesRecommendationsSection.test.tsx` (new)
- `frontend/src/views/SeriesProfileView.tsx`
- `frontend/src/views/SeriesProfileView.test.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
