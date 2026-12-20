# Task 5.0: Upgrade `ShareSeriesModal` with smart candidate context badges, audio/streaming compatibility alerts, and quick filters

## Overview

Upgrade the Share/Recommend Series modal to load live enriched friend candidates, display per-friend status/visible custom lists, `Already recommended`, streaming subscription matches, and audio/subtitle compatibility indicators or warnings, add two non-blocking quick-filter toggles (*Hide already watched/saved* and *Matching streaming*), and support pre-selected recipient + note when triggered from *Resend / Update note*.

<skills>
### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Must be loaded before authoring or modifying any frontend files. Ensure accessible `aria-pressed` filter buttons, non-color-only warning indicators (icons + text), enabled checkboxes, keyboard navigation, and `<= 100`-line modules.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Localize all candidate badges, compatibility warnings, and quick-filter labels in `en` and `pt-BR`.
- Maintain `>= 80%` coverage and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.
</rules>

<requirements>
- FR6: Show friend status/progress, visible custom list names (never private), `Already recommended`, or neutral `Private progress`.
- FR7: Highlight matching active streaming subscriptions (e.g., `Subscribes to Netflix ✓`) or active subscriptions neutrally when visible.
- FR8: Show audio/subtitle preference and compatibility ✓ or ⚠ warning (e.g., `Dubbed only PT-BR ⚠ Subtitled only on Rakuten Viki`), with zero warning when metadata is unknown.
- FR9: Keep every friend selectable (never disabled); provide *Hide already watched/saved* and *Matching streaming* toggles combining with circles & search; refresh recommendations section on submit.
</requirements>

## Subtasks

- [ ] 5.1 Create `frontend/src/hooks/useSeriesRecommendationCandidates.ts` fetching candidates when the modal is open.
- [ ] 5.2 Create pure filter helper `frontend/src/components/series/shareCandidateFilters.ts` combining circle filter, search query, `hideAlreadySaved`, and `onlyMatchingStreaming`.
- [ ] 5.3 Add localized strings (`en` and `pt-BR`) for candidate badges, compatibility warnings/matches, and quick-filter toggles.
- [ ] 5.4 Create `frontend/src/components/series/ShareCandidateRow.tsx` and `ShareCandidatePicker.tsx` rendering scannable context badges, always-enabled checkboxes, and quick-filter toggles.
- [ ] 5.5 Update `ShareSeriesModal.tsx` and `ShareSeriesModalContent.tsx` to load candidates, support `initialRecipientIds`/`initialNote` prefill (for quick resend/update), and pass candidate picker props.
- [ ] 5.6 Add unit/component tests (`UT-04`, `UT-06`) covering filter combinations, non-blocking selection, Rakuten Viki warning, neutral unknown metadata, private redaction, and resend prefill.

## Implementation details

See `techspec.md` sections:
- **System architecture -> Component overview**
- **Implementation design -> Data models -> `SeriesRecommendationCandidate`, `AudioCompatibilityEvaluation`**

## Related acceptance criteria

- AC-03
- AC-05
- AC-06
- AC-07
- AC-08
- AC-09

## Task tests

### Unit tests

- [ ] UT-04 - `filterShareCandidates` applies circle, search, hide-watched/saved, and matching-streaming
- [ ] UT-06 - `ShareSeriesModal` & `ShareCandidatePicker` render badges, warnings, filters & non-blocking

### Integration tests

Not applicable for this task (covered in Tasks 2.0 and 3.0).

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/hooks/useSeriesRecommendationCandidates.ts` (new)
- `frontend/src/components/series/shareCandidateFilters.ts` (new)
- `frontend/src/components/series/shareCandidateFilters.test.ts` (new)
- `frontend/src/components/series/ShareCandidateRow.tsx` (new)
- `frontend/src/components/series/ShareCandidatePicker.tsx` (new)
- `frontend/src/components/series/ShareSeriesModal.tsx`
- `frontend/src/components/series/ShareSeriesModalContent.tsx`
- `frontend/src/components/series/ShareSeriesModal.test.tsx`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
