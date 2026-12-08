# Task 5.0: Build shared streaming components and integrate into `ListMembershipModal` and `SeriesProfileView`

## Overview

Implement reusable subscription-aware streaming form/display components (`StreamingServiceSelect`, `WatchStreamingDateFields`, `WatchStreamingBadges`), add the optional streaming subsection to `ListMembershipModal` (saving atomically alongside primary/custom lists), build the dedicated **"Where I Watch / Watched"** section on `SeriesProfileView` (supporting multi-entry add, edit, and delete), and verify with component unit tests.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every React component must stay `<= 30` lines (keeping `ListMembershipModal.tsx` strictly `<= 100` lines by extracting `ListMembershipStreamingSection.tsx`); declare explicit props (zero `{...props}` spread); consume backend APIs exclusively via hooks/services; style solely with Tailwind CSS utilities matching the Cyber-Neon Design System; provide full WCAG 2.1 Level AA ARIA semantics (`<optgroup>`, `aria-expanded`, `aria-invalid`, `aria-describedby`, `aria-modal`, `role="alert"`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Reuse `StreamingServiceLogo` (Delivery 1) and existing `ConfirmDialog` / `useEscapeKey`.
- Validate visible behavior and ARIA roles in Vitest component tests (`UT-09`–`UT-11`) across `en` and `pt-BR`.
- No deviations.
</rules>

<requirements>
- FR8, FR9, FR10: Provide a collapsible optional streaming section in `ListMembershipModal` (for series) grouping `"My Active Subscriptions"` first, pre-filling `watchStatus` from the selected primary status, validating status-dependent dates inline, and passing optional `watchStreaming` atomically to `onSave`.
- FR11, FR12: Display the dedicated **"Where I Watch / Watched"** section on `SeriesProfileView` for authenticated tracked series with add/edit/delete controls and subscribed indicators, plus reusable `WatchStreamingBadges` (up to 2 visible + `+N` overflow).
- FR15: Full `en` and `pt-BR` localization and WCAG 2.1 Level AA compliance.
</requirements>

## Subtasks

- [x] 5.1 Create `frontend/src/components/streaming/StreamingServiceSelect.tsx` (semantic `<optgroup>` placing `"My Active Subscriptions"` ahead of `"Other Services"`), `WatchStreamingDateFields.tsx` (dynamic status-driven date inputs and helper hints), and `WatchStreamingBadges.tsx` + `WatchStreamingBadges.test.tsx` covering `UT-09`.
- [x] 5.2 Create `frontend/src/components/lists/ListMembershipStreamingSection.tsx` and integrate it into `frontend/src/components/lists/ListMembershipModal.tsx` (keeping `ListMembershipModal.tsx <= 100` lines and preserving person-list modal behavior untouched), plus tests covering `UT-10`.
- [x] 5.3 Create `frontend/src/components/series/SeriesWatchStreamingRow.tsx`, `SeriesWatchStreamingModal.tsx`, and `SeriesWatchStreamingsSection.tsx`, mount it in `frontend/src/views/SeriesProfileView.tsx` (for authenticated users with tracked series), and update `SeriesProfileView` list-save handler to forward optional `watchStreaming`.
- [x] 5.4 Create `frontend/src/components/series/SeriesWatchStreamingsSection.test.tsx` covering `UT-11` (multiple entries, dynamic status date validation, edit, delete confirmation, subscribed badge, admin-deactivated service display, and `en`/`pt-BR` copy).
- [x] 5.5 Run `npm test` (targeting the new/updated component tests), `npm run lint`, and `npm run typecheck` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Technical considerations > Key decisions**, **Technical considerations > Skill compliance**, and **Development sequencing > Build order (step 5)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-08

## Task tests

### Unit tests

- [x] UT-09 - `WatchStreamingBadges`: displays up to 2 streaming chips with subscribed badge and `+N` overflow
- [x] UT-10 - `ListMembershipModal`: saves without streaming, saves atomically with optional streaming, validates dates
- [x] UT-11 - `SeriesWatchStreamingsSection`: adds, edits, and deletes multiple entries with dynamic status date fields

### Integration tests

Not applicable to Task 5.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 5.0 (covered in Task 7.0).

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `frontend/src/components/streaming/StreamingServiceSelect.tsx` (new)
- `frontend/src/components/streaming/WatchStreamingDateFields.tsx` (new)
- `frontend/src/components/streaming/WatchStreamingBadges.tsx` (new)
- `frontend/src/components/streaming/WatchStreamingBadges.test.tsx` (new)
- `frontend/src/components/lists/ListMembershipStreamingSection.tsx` (new)
- `frontend/src/components/lists/ListMembershipModal.tsx` (modified)
- `frontend/src/components/series/SeriesWatchStreamingRow.tsx` (new)
- `frontend/src/components/series/SeriesWatchStreamingModal.tsx` (new)
- `frontend/src/components/series/SeriesWatchStreamingsSection.tsx` (new)
- `frontend/src/components/series/SeriesWatchStreamingsSection.test.tsx` (new)
- `frontend/src/views/SeriesProfileView.tsx` (modified)
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (from Delivery 1)
- `frontend/src/components/common/ConfirmDialog.tsx`
- `frontend/src/hooks/useEscapeKey.ts`
