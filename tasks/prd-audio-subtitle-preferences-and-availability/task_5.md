# Task 5.0: Implement frontend Series Streaming Availability language selection and row badges

## Overview

Extend frontend Series Streaming Availability types, modal form controls (checkbox "Subtitled only (no dubbing)" + multi-select toggle chips for dubbed and subtitle languages), and availability row badges (`Subtitled only`, `Dubbed: ...`, `Subtitles: ...`), with bilingual copy and unit tests.

<skills>
### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Must be loaded before authoring or modifying any frontend component or test. Use accessible `aria-pressed` toggle chips, clear disabled states, and modular `<= 100`-line files.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Localize all availability badge labels, modal controls, and helper copy in `en` and `pt-BR`.
- Maintain `>= 80%` coverage and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.
</rules>

<requirements>
- FR8: Allow optional dubbed languages, subtitle languages, and `subtitledOnly` flag in availability create/edit form.
- FR9: Toggling "Subtitled only (no dubbing)" automatically clears and disables dubbed language selection.
- FR10: Display concise `Subtitled only`, `Dubbed: ...`, and `Subtitles: ...` badges on availability rows only when metadata is present.
</requirements>

## Subtasks

- [ ] 5.1 Update `frontend/src/types/seriesAvailability.ts` adding `dubbedLanguages`, `subtitleLanguages`, and `subtitledOnly`.
- [ ] 5.2 Add localized labels for availability language fields, badges, and helper hints in `frontend/src/i18n/en.ts` and `frontend/src/i18n/pt-BR.ts`.
- [ ] 5.3 Create `frontend/src/components/series/AvailabilityLanguageFields.tsx` (checkbox + `aria-pressed` dubbed/subtitle toggle chips with auto-clear/disable behavior) and `AvailabilityLanguageBadges.tsx`.
- [ ] 5.4 Update `SeriesAvailabilityFormFields.tsx`, `SeriesAvailabilityModal.tsx`, `SeriesAvailabilityRow.tsx`, and `seriesAvailabilityUtils.ts` to wire language fields into draft state, payload builder, and row display.
- [ ] 5.5 Add/update component tests (`UT-06`) verifying modal toggling, payload submission, badge rendering, and clean legacy rows with no badges.

## Implementation details

See `techspec.md` sections:
- **System architecture -> Component overview**
- **Implementation design -> Data models -> `SeriesStreamingAvailability`**

## Related acceptance criteria

- AC-05
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

- [ ] UT-06 - `SeriesAvailabilityModal` & `SeriesAvailabilityRow` handle chips, subtitled-only & badges

### Integration tests

Not applicable for this task (covered in Task 3.0).

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/types/seriesAvailability.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
- `frontend/src/components/series/AvailabilityLanguageFields.tsx` (new)
- `frontend/src/components/series/AvailabilityLanguageBadges.tsx` (new)
- `frontend/src/components/series/SeriesAvailabilityFormFields.tsx`
- `frontend/src/components/series/SeriesAvailabilityModal.tsx`
- `frontend/src/components/series/SeriesAvailabilityRow.tsx`
- `frontend/src/components/series/seriesAvailabilityUtils.ts`
- `frontend/src/components/series/SeriesAvailabilitySection.test.tsx`
