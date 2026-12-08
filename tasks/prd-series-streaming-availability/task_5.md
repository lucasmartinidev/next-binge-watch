# Task 5.0: Build collaborative availability UI components and integrate into `SeriesProfileView`

## Overview

Implement the public **"Where to Watch / Availability"** UI on `SeriesProfileView` (`SeriesAvailabilityRow`, `SeriesAvailabilityFormFields`, `SeriesAvailabilityModal`, and `SeriesAvailabilitySection`)—reusing Delivery 1's `StreamingServiceLogo` and existing `ConfirmDialog`—with `Currently Available`, `Upcoming`, and collapsible `Past` sections, `"Subscribed"` and `"Leaving on"` highlights, `"Former user"` contributor fallback, `canManage`-gated Edit/Delete controls, clear visual separation from Delivery 3's private `"My Streaming Watch Log"`, component tests, and full frontend validation.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Keep every React component `<= 30` lines with a single responsibility and explicit props (zero `{...props}` spread); consume backend mutations solely via `useSeriesAvailability`; style exclusively with Tailwind CSS utilities matching the Cyber-Neon Design System; implement complete WCAG 2.1 Level AA ARIA semantics (`aria-expanded`, `aria-labelledby`, `aria-modal`, `aria-invalid`, `aria-describedby`, `role="alert"`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Open external service links safely with `target="_blank" rel="noopener noreferrer"`.
- Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR9–FR13: Display **"Where to Watch / Availability"** publicly on `SeriesProfileView` ordered `Currently Available` (subscribed first) → `Upcoming` → collapsible `Past`, clearly distinct from Delivery 3's private **"My Streaming Watch Log"**; show contributor username or `"Former user"` fallback; gate Add/Edit/Delete controls to authenticated users and `canManage` (`creator`/`ADMIN`); localize 100% of labels and errors in `en` and `pt-BR` with WCAG 2.1 AA compliance and zero horizontal overflow on `1280px+` and `375px`.
</requirements>

## Subtasks

- [x] 5.1 Create `frontend/src/components/series/SeriesAvailabilityRow.tsx` (reusing `StreamingServiceLogo`, clickable safe external link, `BR` pill, derived status / `"Leaving on"` highlight, `"Subscribed"` pill, contributor username / `"Former user"` fallback, and `canManage`-gated Edit/Delete buttons).
- [x] 5.2 Create `frontend/src/components/series/SeriesAvailabilityFormFields.tsx` and `frontend/src/components/series/SeriesAvailabilityModal.tsx` (active catalog service selector, optional past/present/future `availableFrom`/`availableTo` inputs with `min = availableFrom`, `BR` default badge, `useEscapeKey`, inline validation, and `role="alert"` errors).
- [x] 5.3 Create `frontend/src/components/series/SeriesAvailabilitySection.tsx` composing Currently Available, Upcoming, collapsible Past Availability (`aria-expanded`), empty state with **Add Availability** (authenticated) or **Sign in to add availability** link (anonymous), Add/Edit modal, and `ConfirmDialog` for deletion.
- [x] 5.4 Mount `SeriesAvailabilitySection` in `frontend/src/views/SeriesProfileView.tsx` (visible to all visitors, cleanly titled and visually separated from Delivery 3's `SeriesWatchStreamingsSection`).
- [x] 5.5 Create `frontend/src/components/series/SeriesAvailabilitySection.test.tsx` covering `UT-07` (public read-only, authenticated add/edit/delete, `canManage` gating, subscribed highlighting, `"Former user"` fallback, collapsible past history, `en`/`pt-BR` copy), then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Technical considerations > Skill compliance**, and **Development sequencing > Build order (step 5)**.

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

- [x] UT-07 - `SeriesAvailabilitySection`: public read-only state vs. authenticated add/edit/delete & `canManage` gating

### Integration tests

Not applicable to Task 5.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 5.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-series-streaming-availability/prd.md`
- `tasks/prd-series-streaming-availability/techspec.md`
- `frontend/src/components/series/SeriesAvailabilityRow.tsx` (new)
- `frontend/src/components/series/SeriesAvailabilityFormFields.tsx` (new)
- `frontend/src/components/series/SeriesAvailabilityModal.tsx` (new)
- `frontend/src/components/series/SeriesAvailabilitySection.tsx` (new)
- `frontend/src/components/series/SeriesAvailabilitySection.test.tsx` (new)
- `frontend/src/views/SeriesProfileView.tsx` (modified)
- `frontend/src/components/series/SeriesWatchStreamingsSection.tsx` (from Delivery 3)
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (from Delivery 1)
- `frontend/src/components/common/ConfirmDialog.tsx`
- `frontend/src/hooks/useEscapeKey.ts`
