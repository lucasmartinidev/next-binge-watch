# QA report - User Profile & Granular Privacy Controls

Browser-tool evidence is saved in `tasks/prd-user-profile-privacy/evidences/`.

## Summary

- Date: 2026-12-11
- Status: **APPROVED**
- Total acceptance criteria: 7
- Acceptance criteria met: 7
- Bugs found: 5 (5 fixed & revalidated, 0 open)

## Verified acceptance criteria

| ID    | Acceptance criterion | Test cases | Status | Evidence |
| ----- | -------------------- | ---------- | ------ | -------- |
| AC-01 | Unauthenticated visitors navigating to `/u/:username` redirect to `/login`; profile API endpoints reject unauthenticated callers with `401 Unauthorized`. | `UT-04`, `IT-03`, `IT-04`, `E2E-01` | PASS | [01-anonymous-redirect.png](evidences/01-anonymous-redirect.png) |
| AC-02 | Existing and newly created users have privacy-first defaults (`displayName` & `avatar` = `public`; `bio`, `country`, `memberSince`, `stats`, `subscriptions` = `private`), live watching stats, active subscriptions, and owner visibility badges. | `UT-03`, `UT-06`, `IT-01`, `IT-02`, `IT-03`, `E2E-01` | PASS | [02-owner-default-profile-en.png](evidences/02-owner-default-profile-en.png) |
| AC-03 | Owner edits profile details and per-field/per-section visibility in the accessible Edit Profile & Privacy modal; invalid inputs are rejected with localized accessible alerts while valid changes persist across reloads. | `UT-01`, `UT-04`, `UT-05`, `UT-06`, `IT-03`, `E2E-02` | PASS | [03-edit-modal-validation-error.png](evidences/03-edit-modal-validation-error.png), [04-owner-updated-profile-en.png](evidences/04-owner-updated-profile-en.png) |
| AC-04 | Cross-user case-insensitive `/u/:username` lookup shows only fields/sections permitted to the viewer and omits `email`, `visibility`, `updatedAt`, and hidden fields/sections from both UI and raw API JSON. | `UT-02`, `UT-03`, `UT-06`, `IT-04`, `E2E-02` | PASS | [05-cross-user-filtered-view.png](evidences/05-cross-user-filtered-view.png) |
| AC-05 | When all 7 controllable items are set to `private`, non-owners see only `@username`, neutral fallback avatar, and a clean localized private-profile notice with zero leaked JSON attributes. | `UT-02`, `UT-03`, `UT-05`, `UT-06`, `IT-04`, `E2E-03` | PASS | [06-all-private-fallback.png](evidences/06-all-private-fallback.png) |
| AC-06 | Requests for nonexistent or inactive (`isActive = false`) usernames return indistinguishable `404 Not Found` API payloads and render the localized "User not found" state. | `UT-03`, `UT-06`, `IT-04`, `E2E-03` | PASS | [07-user-not-found.png](evidences/07-user-not-found.png) |
| AC-07 | Header **My Profile / Meu Perfil** navigation, `/u/:username`, and the Edit Profile & Privacy modal render fully localized in `en` and `pt-BR` across desktop (`1280px+`) and mobile (`375px`) with zero horizontal overflow and WCAG 2.1 Level AA compliance. | `UT-05`, `UT-06`, `UT-07`, `E2E-01`, `E2E-04` | PASS | [08-owner-profile-ptbr-desktop.png](evidences/08-owner-profile-ptbr-desktop.png), [09-owner-profile-ptbr-mobile.png](evidences/09-owner-profile-ptbr-mobile.png), [10-edit-modal-ptbr-mobile.png](evidences/10-edit-modal-ptbr-mobile.png) |

## Executed E2E tests

| ID     | Flow | Result | Notes |
| ------ | ---- | ------ | ----- |
| E2E-01 | Anonymous redirect to `/login` & owner default profile via header **My Profile** link | PASS | Verified both in live Chrome QA (`http://localhost:5165` / `http://localhost:3065`) and Playwright (`user-profile-privacy.spec.ts`). |
| E2E-02 | Owner edits profile & granular visibility; second user visits case-insensitive `/u/QA-ALICE` and inspects filtered UI + raw JSON payload | PASS | Confirmed zero leakage (`country: null`, `memberSince: null`, `subscriptions: null`, `email`/`visibility` omitted). Updated Playwright selectors to use contextual accessible combobox names introduced by `BUG-03`. |
| E2E-03 | All-private profile fallback with neutral avatar + identical `404` for inactive & nonexistent accounts | PASS | Verified byte-for-byte identical `404` (`66` bytes) for `qa-inactive` and `nonexistent-user-xyz`, plus valid `<h1>` heading after `BUG-01` fix. |
| E2E-04 | Bilingual (`en` & `pt-BR`) and responsive (`375x812` mobile & `1280x720` desktop) layout & modal | PASS | Zero horizontal overflow (`scrollWidth <= innerWidth`) across both viewports and both locales; Lighthouse mobile Accessibility 100/100 & Best Practices 100/100. |

## Automated tests and coverage

| Layer | ID | Result | Validation/command | Notes |
| ----- | -- | ------ | ------------------ | ----- |
| Backend Unit/Integration | `UT-01`, `UT-02`, `UT-03`, `IT-01`, `IT-02`, `IT-03`, `IT-04` | PASS | `cd backend && npm test && npm run build` | **66 test files / 191 tests passed**; TypeScript build (`tsc`) clean (`exit 0`). |
| Frontend Unit/Component | `UT-04`, `UT-05`, `UT-06`, `UT-07` | PASS | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | **56 test files / 135 tests passed** (including `BUG-01`–`BUG-05` regression tests); ESLint, `tsc -b`, and Vite production build clean (`exit 0`). |
| Playwright E2E | `E2E-01`, `E2E-02`, `E2E-03`, `E2E-04` (+ full regression) | PASS | `cd e2e && npx playwright test` and `npx playwright test user-profile-privacy.spec.ts` | **40/40 E2E tests passing** (36 prior specs + 4 `user-profile-privacy.spec.ts` specs). |

- Coverage (target ≥ 80% per `AGENTS.md` and `.agents/rules/tests.md`):
  - **Backend:** **94.99% Statements / 84.33% Branches / 98.19% Functions / 97.42% Lines** (all above 80% threshold).
  - **Frontend:** **92.27% Statements / 85.50% Branches / 90.17% Functions / 95.22% Lines** (all above 80% threshold).

## Accessibility

Checked across `/u/:username` (owner default, owner populated, cross-user filtered, all-private fallback, 404 not-found) and the **Edit Profile & Privacy** modal in both `en` and `pt-BR` (plus Lighthouse mobile accessibility audit **100/100**):

- [x] Keyboard navigation (Tab, Enter, Esc): modal opens via Enter, Tab cycles through controls, Escape closes modal and restores focus cleanly to **Edit Profile & Privacy**.
- [x] Interactive elements have descriptive labels: distinct contextual accessible names on all 4 Identity visibility comboboxes (`Display Name — Visibility`, `Avatar Color — Visibility`, `Short Bio — Visibility`, `Country (ISO-2) — Visibility`) and localized color radio names in `en` and `pt-BR`; valid `<h1> -> <h2>` heading hierarchy on every profile state.
- [x] Images have appropriate alternative text (`alt`): `StreamingServiceLogo` renders descriptive `alt` text and decorative avatars/icons carry `aria-hidden="true"`.
- [x] Adequate color contrast: Cyber-Neon tokens verified at WCAG 2.1 Level AA contrast ratios (Lighthouse 100/100).
- [x] Forms have labels associated with fields: `<fieldset>`/`<legend>` grouping, explicit `<label htmlFor>`, bio textarea linked to `0/280` counter via `aria-describedby`.
- [x] Error messages are clear and accessible: `role="alert"` banner auto-scrolls into view on validation error, with offending input marked `aria-invalid="true"`, `aria-describedby` pointing to the alert ID, and high-contrast red border.
- [x] Fonts have an appropriate size: legible typography with zero clipping or horizontal overflow on `375px` mobile and `1280px+` desktop.

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| BUG-01 | When `displayName` was `null` or hidden, `/u/:username` had no `<h1>` heading (`@username` rendered as `<p>`), the owner's `Public` badge for `displayName` floated orphaned without a label, and empty owner bio rendered only `—`. | Medium | Fixed | Refactored `ProfileHeaderCard.tsx` (`ProfileIdentityTitle`, `ProfileMetaRow`) to render `@username` as `<h1>` whenever `displayName` is absent, show localized `"Display name not set"` / `"Nome de exibição não informado"` beside the `displayName` visibility badge, and show `"No bio added yet."` / `"Nenhuma bio adicionada ainda."` for empty owner bio. | `UserProfileView.test.tsx` (`renders h1 fallback, owner placeholders...` & `renders h1 on all-private non-owner profile...`) | [02-owner-default-profile-en.png](evidences/02-owner-default-profile-en.png), [06-all-private-fallback.png](evidences/06-all-private-fallback.png) |
| BUG-02 | Validation error in `ProfileEditModal` did not set `aria-invalid`/`aria-describedby` or error border on the offending input, scrolled out of view above the fold on submit, and Bio `<textarea>` was not linked to its `0/280` counter via `aria-describedby`. | Medium | Fixed | Added `resolveProfileErrorTarget` in `userProfileUtils.ts`, extracted `ProfileIdentityFields.tsx` binding `aria-invalid`, `aria-describedby`, and `border-rose-400` per invalid field (plus `aria-describedby` to bio counter), added `noValidate`, and added `alertRef.current.scrollIntoView({ block: 'nearest' })` in `ProfileEditModal.tsx`. | `userProfileUtils.test.ts` (`resolveProfileErrorTarget`) & `UserProfileView.test.tsx` (`links aria-invalid and aria-describedby on invalid country...`) | [03-edit-modal-validation-error.png](evidences/03-edit-modal-validation-error.png) |
| BUG-03 | All 4 field visibility `<select>` controls inside Identity Details shared the ambiguous accessible name `"Visibility"` / `"Visibilidade"`. | Medium | Fixed | Added contextual `ariaLabel` prop to `VisibilitySelect` in `ProfilePrivacyFields.tsx` and passed `${fieldLabel} — ${visWord}` for Display Name, Avatar Color, Short Bio, and Country in `ProfileIdentityFields.tsx`; updated `e2e/user-profile-privacy.spec.ts` to assert exact accessible names. | `UserProfileView.test.tsx` (`getByRole('combobox', { name: 'Display Name — Visibility' })`) & `e2e/user-profile-privacy.spec.ts` (`E2E-02`, `E2E-03`) | [03-edit-modal-validation-error.png](evidences/03-edit-modal-validation-error.png) |
| BUG-04 | `ProfileEditModal` lacked a live avatar preview beside the Avatar Color picker (specified in PRD UX). | Medium | Fixed | Added `size?: 'sm' \| 'lg'` support to `ProfileAvatar.tsx` and mounted live `<ProfileAvatar size="sm" />` (`data-testid="profile-avatar-preview"`) next to the 8 color swatches in `ProfileIdentityFields.tsx`, updating initials and color live as the user edits. | `UserProfileView.test.tsx` (`profile-avatar-preview` updates from `LU` to `LM`) | [03-edit-modal-validation-error.png](evidences/03-edit-modal-validation-error.png), [10-edit-modal-ptbr-mobile.png](evidences/10-edit-modal-ptbr-mobile.png) |
| BUG-05 | Avatar color swatch radio `aria-label`s stayed untranslated English (`cyan`, `violet`, etc.) in `pt-BR`, and mobile `375px` modal wrapped `"País (ISO-2)"` across the hyphen and email mid-handle. | Low | Fixed | Added localized color keys (`profileColorCyan`–`profileColorYellow`) in `userProfileEn.ts` and `userProfilePtBR.ts`, wired localized `aria-label`s in `ProfileIdentityFields.tsx`, added `whitespace-nowrap` on the Country label, and added `break-all` on the private e-mail span in `ProfilePrivacyFields.tsx`. | `UserProfileView.test.tsx` (`getByRole('radio', { name: 'Violeta' })` in `pt-BR`) | [10-edit-modal-ptbr-mobile.png](evidences/10-edit-modal-ptbr-mobile.png) |

## Conclusion

**QA Verdict: APPROVED.** All 7 acceptance criteria (`AC-01`–`AC-07`), all 15 mapped test cases (`UT-01`–`UT-07`, `IT-01`–`IT-04`, `E2E-01`–`E2E-04`), accessibility checks (WCAG 2.1 Level AA / Lighthouse 100/100), bilingual localization (`en` / `pt-BR`), and responsive viewports (`375px` and `1280px+`) pass after fixing and revalidating `BUG-01`–`BUG-05`. Both isolated QA servers (backend on port `3065` and frontend on port `5165`) were gracefully terminated and ports confirmed free via `lsof`.
