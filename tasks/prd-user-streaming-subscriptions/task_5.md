# Task 5.0: Build subscription UI components, `/subscriptions` view, protected route, and Header link

## Overview

Implement the authenticated `/subscriptions` dashboard UI—reusing Delivery 1's `StreamingServiceLogo` and existing `ConfirmDialog`—including the estimated monthly spend summary card, status filter tabs (`Active`, `Inactive`, `All`), responsive subscription cards, create/edit modal with `0 / 500` notes counter and local date bounds, dedicated inactivation modal with mandatory `endDate`, `ProtectedRoute` registration, authenticated Header navigation link, and component unit tests.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Every React component must remain `<= 30` lines with a single responsibility; declare explicit props (zero `{...props}` spread); consume backend data exclusively via `useSubscriptions`; style exclusively with Tailwind CSS utilities matching the Cyber-Neon Design System; implement full WCAG 2.1 Level AA ARIA semantics (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-modal`, `aria-invalid`, `aria-describedby`, `aria-busy`, `role="alert"`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Format calendar dates (`YYYY-MM-DD`) without timezone day-shift bugs and format `BRL` amounts cleanly in `en` and `pt-BR`.
- Open external service links safely with `target="_blank" rel="noopener noreferrer"`.
- Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR6–FR12: Provide create (active or pre-ended inactive), edit (read-only service, non-clearable `endDate` on inactive), dedicated inactivate modal requiring `endDate`, delete confirmation dialog, status filter tabs, estimated monthly spend summary card (`BRL`), and resilient rendering of catalog-inactive services.
- FR14, FR15: Protect `/subscriptions` behind `ProtectedRoute`, show the Header link only to authenticated users, and localize 100% of labels, badges, currency/date formats, and validation messages in `en` and `pt-BR` across `1280px+` and `375px` with zero overflow.
</requirements>

## Subtasks

- [x] 5.1 Create `frontend/src/components/subscriptions/subscriptionValidation.ts` providing pure form validation, `getLocalTodayDate`, safe `YYYY-MM-DD` display formatting, and `BRL` currency formatting.
- [x] 5.2 Create `frontend/src/components/subscriptions/SubscriptionSummaryCard.tsx` and `frontend/src/components/subscriptions/SubscriptionStatusTabs.tsx` (`Active` / `Inactive` / `All` with live counts).
- [x] 5.3 Create `frontend/src/components/subscriptions/SubscriptionCard.tsx` (reusing `StreamingServiceLogo`, displaying external service link, catalog-inactive pill if `!service.isActive`, status & renewal badges, start/end dates, formatted price, notes, and Edit/Inactivate/Delete buttons) and `frontend/src/components/subscriptions/SubscriptionList.tsx`.
- [x] 5.4 Create `frontend/src/components/subscriptions/SubscriptionFormFields.tsx`, `frontend/src/components/subscriptions/SubscriptionModal.tsx` (create/edit modal with `0 / 500` notes counter and `useEscapeKey`), and `frontend/src/components/subscriptions/InactivateSubscriptionModal.tsx` (mandatory `endDate` defaulting to today, `min = startDate`, `max = today`).
- [x] 5.5 Create `frontend/src/views/SubscriptionsView.tsx` composing header CTA, summary card, status tabs, loading/error/empty states, list, create/edit modal, inactivate modal, and `ConfirmDialog`.
- [x] 5.6 Register `/subscriptions` wrapped in `ProtectedRoute` in `frontend/src/App.tsx` and add the authenticated **Subscriptions** `NavLink` in `frontend/src/components/layout/Header.tsx`.
- [x] 5.7 Create `frontend/src/views/SubscriptionsView.test.tsx` covering `UT-11` and `UT-12`, then run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/`.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Integration points**, **Technical considerations > Skill compliance**, and **Development sequencing > Build order (step 5)**.

## Related acceptance criteria

- AC-01
- AC-02
- AC-03
- AC-04
- AC-05
- AC-06
- AC-07
- AC-08

## Task tests

### Unit tests

- [x] UT-11 - `SubscriptionSummaryCard`: formats `BRL` estimated monthly spend and unpriced count in `en` and `pt-BR`
- [x] UT-12 - `SubscriptionsView`: renders active/inactive tabs, creates active & historical entries, edits, inactivates, deletes

### Integration tests

Not applicable to Task 5.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 5.0 (covered in Task 6.0).

## Relevant files

- `tasks/prd-user-streaming-subscriptions/prd.md`
- `tasks/prd-user-streaming-subscriptions/techspec.md`
- `frontend/src/components/subscriptions/subscriptionValidation.ts` (new)
- `frontend/src/components/subscriptions/SubscriptionSummaryCard.tsx` (new)
- `frontend/src/components/subscriptions/SubscriptionStatusTabs.tsx` (new)
- `frontend/src/components/subscriptions/SubscriptionCard.tsx` (new)
- `frontend/src/components/subscriptions/SubscriptionList.tsx` (new)
- `frontend/src/components/subscriptions/SubscriptionFormFields.tsx` (new)
- `frontend/src/components/subscriptions/SubscriptionModal.tsx` (new)
- `frontend/src/components/subscriptions/InactivateSubscriptionModal.tsx` (new)
- `frontend/src/views/SubscriptionsView.tsx` (new)
- `frontend/src/views/SubscriptionsView.test.tsx` (new)
- `frontend/src/App.tsx` (modified)
- `frontend/src/components/layout/Header.tsx` (modified)
- `frontend/src/components/streaming/StreamingServiceLogo.tsx` (from Delivery 1)
- `frontend/src/components/auth/ProtectedRoute.tsx`
- `frontend/src/components/common/ConfirmDialog.tsx`
- `frontend/src/hooks/useEscapeKey.ts`
