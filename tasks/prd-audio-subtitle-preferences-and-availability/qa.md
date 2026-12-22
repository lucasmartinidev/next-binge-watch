# QA report - Audio/Subtitle Preferences, Progress Privacy & Series Availability Languages

Browser-tool evidence saved in [`tasks/prd-audio-subtitle-preferences-and-availability/evidences/`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/).

## Summary

- Date: 2026-12-22
- Status: **APPROVED**
- Total acceptance criteria: 8
- Acceptance criteria met: 8
- Bugs found: 0

## Verified acceptance criteria

| ID    | Acceptance criterion                                                                                     | Test cases               | Status | Evidence |
| ----- | -------------------------------------------------------------------------------------------------------- | ------------------------ | ------ | -------- |
| AC-01 | Authenticated user sets `Dubbed only` (`dubbed_only`) and `Portuguese (Brazil)` (`pt-BR`) and sees updated card with visibility badge | UT-05, IT-01, E2E-01     | PASS   | [`01-profile-edit-modal-audio-and-privacy.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/01-profile-edit-modal-audio-and-privacy.png), [`02-owner-profile-audio-preference-card.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/02-owner-profile-audio-preference-card.png) |
| AC-02 | `visibility.audioPreference = friends` reveals preference to accepted friend (`qa-friend`) and returns `null` / renders nothing to non-friend (`qa-stranger`) or when `private` | UT-02, IT-01, E2E-01     | PASS   | [`05-friend-profile-view-audio-preference.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/05-friend-profile-view-audio-preference.png) |
| AC-03 | Existing & newly created accounts default both `audioPreference` and `watchingProgress` visibility to `friends`, independently editable to `private`/`friends`/`public` | UT-04, UT-05, IT-01, E2E-01 | PASS | [`01-profile-edit-modal-audio-and-privacy.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/01-profile-edit-modal-audio-and-privacy.png) |
| AC-04 | Invalid `audioPreference` or `preferredAudioLanguage` returns HTTP `400` localized `VALIDATION_ERROR` without mutating profile | UT-01, IT-01             | PASS   | Live API check (`PATCH /api/profile?lang=pt-BR` -> `400`: `"A preferência de áudio deve ser um modo válido ou nulo."`) |
| AC-05 | Adding *Rakuten Viki* with `subtitledOnly = true` and `subtitleLanguages = ['pt-BR', 'en']` renders `Subtitled only` and `Subtitles: PT-BR, EN` badges | UT-06, IT-02, E2E-01     | PASS   | [`04-series-profile-availability-badges-desktop.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/04-series-profile-availability-badges-desktop.png), [`06-mobile-375px-ptbr-availability-badges.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/06-mobile-375px-ptbr-availability-badges.png) |
| AC-06 | Submitting `subtitledOnly = true` with non-empty `dubbedLanguages` returns localized `400`; UI checkbox clears and disables dubbed chips | UT-01, UT-03, UT-06, IT-02, E2E-01 | PASS | [`03-availability-modal-subtitled-only-chips.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/03-availability-modal-subtitled-only-chips.png) + Live API check (`400`: `"Um registro marcado como apenas legendado não pode incluir idiomas dublados."`) |
| AC-07 | Legacy availability entry with no language metadata renders cleanly with zero language badges and no false `Subtitled only` assumption | UT-04, UT-06, IT-02      | PASS   | [`04-series-profile-availability-badges-desktop.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/04-series-profile-availability-badges-desktop.png) (Netflix row) |
| AC-08 | Updating availability language metadata invalidates Layer 2 `user_series_profile_cache` so subsequent series views reflect updated badges immediately | IT-03, E2E-01            | PASS   | [`04-series-profile-availability-badges-desktop.png`](file:///Users/lucasmartini/repos/next-binge-watch%C2%A0/tasks/prd-audio-subtitle-preferences-and-availability/evidences/04-series-profile-availability-badges-desktop.png) |

## Executed E2E tests

| ID     | Flow                                                                                                      | Result | Notes |
| ------ | --------------------------------------------------------------------------------------------------------- | ------ | ----- |
| E2E-01 | `e2e/audio-preferences-and-availability.spec.ts` (owner profile edit, friend/stranger visibility, Rakuten Viki subtitled-only badges) | PASS   | `1/1 passed` (`7.2s`) via `cd e2e && npx playwright test audio-preferences-and-availability.spec.ts` |
| LIVE   | Isolated QA servers (`http://localhost:5124` / `http://localhost:3024` against `next_binge_watch_test`)   | PASS   | Verified all 8 ACs, `pt-BR` copy, `375px` mobile layout, zero page errors, and captured 6 visual evidences |

## Automated tests and coverage

| Layer            | ID                     | Result | Validation/command                                                              | Notes |
| ---------------- | ---------------------- | ------ | ------------------------------------------------------------------------------- | ----- |
| Unit/Integration | UT-01..UT-04, IT-01..IT-03 | PASS | `cd backend && npm test && npm run build`                                       | `100/100` test files passing; `tsc` 0 errors |
| Unit (Frontend)  | UT-05, UT-06           | PASS   | `cd frontend && npm test && npm run lint && npm run typecheck && npm run build` | `71/71` test files passing; ESLint/tsc/Vite 0 errors |
| E2E              | E2E-01                 | PASS   | `cd e2e && npx playwright test audio-preferences-and-availability.spec.ts`      | `1/1` passing (`7.2s`) |

- Coverage: Backend and frontend both exceed the `>= 80%` thresholds across statements, branches, functions, and lines (enforced by Vitest coverage thresholds).

## Accessibility

- [x] Keyboard navigation (Tab, Enter, Esc — verified Esc closes `ProfileEditModal` cleanly)
- [x] Interactive elements have descriptive labels (`aria-pressed` and full language `aria-label` on dubbed/subtitle toggle chips, `disabled` state on dubbed chips when *Subtitled only* is checked)
- [x] Images have appropriate alternative text (`alt`) / decorative icons use `aria-hidden="true"`
- [x] Adequate color contrast across dark neon theme surfaces, amber/sky/cyan badges, and disabled states
- [x] Forms have labels associated with fields (`htmlFor`/`id` and `<fieldset>`/`<legend>`)
- [x] Error messages are clear and accessible (`role="alert"`, localized in `en` and `pt-BR`)
- [x] Fonts have an appropriate size and wrap cleanly at mobile `375px` with zero horizontal overflow (`scrollWidth <= innerWidth`)

## Bugs found and fixed

| ID | Description | Severity | Status | Fix | Regression test | Evidence |
| -- | ----------- | -------- | ------ | --- | --------------- | -------- |
| —  | No bugs found during QA. | — | — | — | — | — |

## Conclusion

All 8 acceptance criteria (`AC-01` through `AC-08`), unit/integration/E2E test suites, accessibility checks, bilingual (`en` and `pt-BR`) copy, and desktop (`1280px`) + mobile (`375px`) responsiveness checks passed with zero defects. Isolated QA servers on ports `3024` and `5124` were terminated and confirmed released. QA verdict: **APPROVED**.
