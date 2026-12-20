# Task 4.0: Implement frontend User Profile audio/subtitle preference display, edit form, and privacy selectors

## Overview

Add the curated audio preference & language types and localized copy (`en` / `pt-BR`), display the user's audio/subtitle preference card on `/u/:username`, and add controls in `ProfileEditModal` for editing the 5-level audio preference, preferred language, and both `audioPreference` and `watchingProgress` visibility selectors.

<skills>
### Skill compliance

- `react` (`.agents/skills/react/SKILL.md`): Must be loaded before authoring or modifying any frontend components, hooks, types, or tests. Follow accessible fieldset/label conventions, design system tokens, and modular `<= 100`-line components.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` (`code-standards.md`, `javascript-typescript.md`, `folder-structure.md`, `tests.md`) were read and apply:
- Keep every file `<= 100` lines, functions `<= 30` lines, `<= 3` parameters, zero comments, zero blank lines inside functions, zero `any`.
- Localize 100% of labels, language names, privacy options, and helper text in `en` and `pt-BR`.
- Maintain `>= 80%` coverage and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.
</rules>

<requirements>
- FR1, FR2, FR4: Display and edit 5-level audio preference and optional preferred language on the User Profile.
- FR5, FR6, FR7: Expose independent `audioPreference` and `watchingProgress` visibility selectors (`Private`, `Friends only`, `Public`) with clear helper copy in `ProfileEditModal`.
</requirements>

## Subtasks

- [ ] 4.1 Create `frontend/src/types/audioPreference.ts` and extend `frontend/src/types/userProfile.ts` with `audioPreference`, `preferredAudioLanguage`, and the 2 new visibility keys.
- [ ] 4.2 Add localized strings for all 5 preference levels, all 10 language names/short codes, profile audio card, and privacy controls/helpers in `frontend/src/i18n/en.ts` and `frontend/src/i18n/pt-BR.ts`.
- [ ] 4.3 Create `frontend/src/components/profile/ProfileAudioPreferenceCard.tsx` and `ProfileAudioPreferenceFields.tsx`.
- [ ] 4.4 Update `ProfilePrivacyFields.tsx`, `ProfileEditModal.tsx`, `hooks/useProfileEditForm.ts`, `components/profile/userProfileUtils.ts`, and `views/UserProfileView.tsx`.
- [ ] 4.5 Add/update component tests (`UT-05`) verifying rendering for owner vs friend vs hidden viewers and form submission of preferences and privacy keys.

## Implementation details

See `techspec.md` sections:
- **System architecture -> Component overview**
- **Implementation design -> Data models -> `OwnerUserProfile` / `PublicUserProfile`**

## Related acceptance criteria

- AC-01
- AC-02
- AC-03

## Task tests

### Unit tests

- [ ] UT-05 - `ProfileEditModal` & `ProfileAudioPreferenceCard` render and submit preferences/privacy

### Integration tests

Not applicable for this task (covered in Task 2.0).

### E2E tests

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/types/audioPreference.ts` (new)
- `frontend/src/types/userProfile.ts`
- `frontend/src/i18n/en.ts`
- `frontend/src/i18n/pt-BR.ts`
- `frontend/src/hooks/useProfileEditForm.ts`
- `frontend/src/components/profile/userProfileUtils.ts`
- `frontend/src/components/profile/ProfileAudioPreferenceCard.tsx` (new)
- `frontend/src/components/profile/ProfileAudioPreferenceFields.tsx` (new)
- `frontend/src/components/profile/ProfilePrivacyFields.tsx`
- `frontend/src/components/profile/ProfileEditModal.tsx`
- `frontend/src/views/UserProfileView.tsx`
- `frontend/src/views/UserProfileView.test.tsx`
