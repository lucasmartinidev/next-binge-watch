# Task 1.0: Add database migration, shared audio/language types, error catalog, and validation helper

## Overview

Create the reversible migration extending `user_profiles` and `series_streaming_availability`, define the shared curated `AudioPreference` and `AudioLanguageCode` types, add localized error keys, and implement the pure backend validation helper for audio preferences, language arrays, and `subtitledOnly` consistency.

<skills>
### Skill compliance

No frontend React skill is needed for this backend-only task.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `node.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Manage PostgreSQL changes via a reversible `node-pg-migrate` migration in `backend/migrations/`.
- Load migrations dynamically via `path.resolve` in unit tests (never statically import `../../migrations/*.ts` from `src/`).
- Maintain `>= 80%` coverage and run `cd backend && npm test && npm run build`.
</rules>

<requirements>
- FR1: Support 5 structured `audioPreference` values (`dubbed_only`, `prefer_dubbed`, `no_preference`, `prefer_subtitled`, `subtitled_only`) or `null`.
- FR2: Support curated standardized `preferredAudioLanguage` codes (`pt-BR`, `en`, `es`, `ja`, `ko`, `fr`, `de`, `it`, `zh`, `pt-PT`) or `null`.
- FR3: Reject unrecognized preference or language values with localized validation errors.
- FR5, FR6: Default `visibility_audio_preference` and `visibility_watching_progress` to `'friends'` for existing and new accounts.
- FR8, FR9: Support `dubbed_languages`, `subtitle_languages`, `subtitled_only` with deduplication and `subtitled_only` conflict check.
</requirements>

## Subtasks

- [ ] 1.1 Create reversible migration `backend/migrations/1765700000000_audio-preferences-and-availability-languages.ts` adding the 4 columns on `user_profiles` and 3 columns + consistency CHECK constraint on `series_streaming_availability`.
- [ ] 1.2 Create `backend/src/types/audioPreference.ts` exporting `AUDIO_PREFERENCE_VALUES`, `SUPPORTED_AUDIO_LANGUAGES`, `AudioPreference`, and `AudioLanguageCode`.
- [ ] 1.3 Add localized error keys (`profile.invalidAudioPreference`, `profile.invalidPreferredAudioLanguage`, `seriesAvailability.invalidLanguageList`, `seriesAvailability.subtitledOnlyConflict`) to `backend/src/types/error.ts` and backend error messages (`en` + `pt-BR`).
- [ ] 1.4 Create `backend/src/services/audioPreferenceValidation.ts` implementing `validateAudioPreference`, `validatePreferredAudioLanguage`, `validateLanguageCodeList`, and `validateSubtitledOnlyConsistency`.
- [ ] 1.5 Add unit tests (`UT-01`, `UT-04`) verifying migration `up`/`down` and all validation/deduplication/conflict edge cases.

## Implementation details

See `techspec.md` sections:
- **Implementation design -> Primary interfaces**
- **Implementation design -> Data models -> `AudioPreference` & `AudioLanguageCode`, Error envelope additions, Database schema delta**

## Related acceptance criteria

- AC-03
- AC-04
- AC-06
- AC-07

## Task tests

### Unit tests

- [ ] UT-01 - `audioPreferenceValidation` validates 5 levels, curated languages, dedup & conflict
- [ ] UT-04 - Migration `1765700000000_audio-preferences-and-availability-languages` `up`/`down`

### Integration tests

Not applicable for this task (covered in Tasks 2.0 and 3.0).

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `backend/migrations/1765700000000_audio-preferences-and-availability-languages.ts` (new)
- `backend/src/data/migrationAudioPreferences.test.ts` (new)
- `backend/src/types/audioPreference.ts` (new)
- `backend/src/services/audioPreferenceValidation.ts` (new)
- `backend/src/services/audioPreferenceValidation.test.ts` (new)
- `backend/src/types/error.ts`
- `backend/src/i18n/messages.ts`
