# Task 5.0: Build reusable `StreamingServiceLogo`, Admin Streaming Services UI, route, and navigation

## Overview

Implement the reusable `StreamingServiceLogo` component (with monogram fallback for missing/broken URLs), the Admin Streaming Services management screen (`/admin/streaming-services`) with search/status filters, responsive desktop table and mobile cards, unified create/edit modal with inline validation and live logo preview, delete confirmation dialog, `AdminRoute` registration, `ADMIN`-only header navigation link, and component unit tests.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every React component must stay `<= 30` lines with a single responsibility; declare explicit props (never use `{...props}` spread); consume data exclusively via `useAdminStreamingServices` (never call `apiRequest` directly in components/views); style exclusively with Tailwind CSS utilities following the Cyber-Neon Design System; implement full WCAG 2.1 Level AA ARIA semantics (`aria-labelledby`, `aria-modal`, `aria-invalid`, `aria-describedby`, `aria-busy`, `role="alert"`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Open external service links safely with `target="_blank" rel="noopener noreferrer"`.
- Validate visible behavior and ARIA interactions in Vitest component tests (`UT-10`–`UT-12`) without coupling to internal styling implementation.
- Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR1, FR2, FR3, FR4, FR5, FR6, FR8: Render logo or monogram fallback, filter/search services, create and edit services with inline validation and live logo preview, toggle active/inactive status, and confirm physical deletion (surfacing `inUse` conflict errors clearly).
- FR12: Restrict `/admin/streaming-services` via `AdminRoute` and render the header navigation link only for `ADMIN` users.
- FR13: Localize 100% of labels, status pills, validation feedback, and dialogs in `en` and `pt-BR` with WCAG 2.1 Level AA compliance and zero horizontal overflow on desktop (`1280px+`) and mobile (`375px`).
</requirements>

## Subtasks

- [x] 5.1 Create reusable `frontend/src/components/streaming/StreamingServiceLogo.tsx` rendering `<img>` when `logoUrl` is set and falling back to an accessible monogram badge when `logoUrl` is `null` or triggers `onError`, plus `StreamingServiceLogo.test.tsx` covering `UT-10`.
- [x] 5.2 Create pure client form validator `frontend/src/components/admin/streamingServiceValidation.ts` and filter bar `frontend/src/components/admin/StreamingServiceFilterBar.tsx`.
- [x] 5.3 Create responsive catalog list components `frontend/src/components/admin/StreamingServiceRow.tsx` and `frontend/src/components/admin/StreamingServiceTable.tsx` displaying logo/monogram, name, safe external `websiteUrl`, `BR` country badges, active/inactive pill, and Edit / Deactivate-Reactivate / Delete actions.
- [x] 5.4 Create accessible create/edit modal components `frontend/src/components/admin/StreamingServiceFormFields.tsx` and `frontend/src/components/admin/StreamingServiceModal.tsx` (using `useEscapeKey`, live `StreamingServiceLogo` preview, default `BR` countries notice, inline validation, and `role="alert"` errors).
- [x] 5.5 Create `frontend/src/views/AdminStreamingServicesView.tsx` integrating `useAdminStreamingServices`, filter bar, loading/error/empty states, table, create/edit modal, and existing `ConfirmDialog`.
- [x] 5.6 Register `/admin/streaming-services` inside `AdminRoute` in `frontend/src/App.tsx` and add the `ADMIN`-only navigation link in `frontend/src/components/layout/AccountMenu.tsx`.
- [x] 5.7 Create `frontend/src/views/AdminStreamingServicesView.test.tsx` covering `UT-11` and `UT-12` (and verify `AccountMenu` hides the link from `USER` accounts), then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Integration points**, **Technical considerations > Skill compliance**, and **Development sequencing > Build order (step 5)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-07
- AC-08

## Task tests

### Unit tests

- [x] UT-10 - `StreamingServiceLogo`: renders `<img>` when `logoUrl` loads and falls back to monogram on `null` or error
- [x] UT-11 - `AdminStreamingServicesView`: renders catalog, filters by name/status, creates, edits, toggles active
- [x] UT-12 - `AdminStreamingServicesView`: opens delete confirmation dialog and surfaces `inUse` error alert

### Integration tests

Not applicable to Task 5.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 5.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-streaming-services-catalog/prd.md`
- `tasks/prd-streaming-services-catalog/techspec.md`
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (new)
- `frontend/src/components/streaming/StreamingServiceLogo.test.tsx` (new)
- `frontend/src/components/admin/streamingServiceValidation.ts` (new)
- `frontend/src/components/admin/StreamingServiceFilterBar.tsx` (new)
- `frontend/src/components/admin/StreamingServiceRow.tsx` (new)
- `frontend/src/components/admin/StreamingServiceTable.tsx` (new)
- `frontend/src/components/admin/StreamingServiceFormFields.tsx` (new)
- `frontend/src/components/admin/StreamingServiceModal.tsx` (new)
- `frontend/src/views/AdminStreamingServicesView.tsx` (new)
- `frontend/src/views/AdminStreamingServicesView.test.tsx` (new)
- `frontend/src/App.tsx` (modified)
- `frontend/src/components/layout/AccountMenu.tsx` (modified)
- `frontend/src/components/auth/AdminRoute.tsx`
- `frontend/src/components/common/ConfirmDialog.tsx`
- `frontend/src/hooks/useEscapeKey.ts`
