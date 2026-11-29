# Task 4.0: Frontend person search combobox & selected people tray components

## Overview

Build the accessible, keyboard-navigable person autocomplete combobox (`PersonSearchCombobox`, `PersonSuggestionOption`) displaying photo, name, country of origin, and `custom_list_people` tags, alongside the `SelectedPeopleTray` showing the `N / 5` counter, removable chips, 5-person limit notice, and 2-person gated Search button.

<skills>
### Skill compliance

- **`react` (`.agents/skills/react/SKILL.md`):** Load and follow all React 19 + TypeScript standards—small single-responsibility components (`<= 30` lines), explicit props (no `{...props}` spreading), semantic HTML with complete ARIA combobox/listbox attributes (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`, `role="option"`), keyboard accessibility, and Tailwind CSS utility styling.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

Confirmed that `AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `node.md`, `tests.md`) were read. Relevant constraints:
- Non-test `.tsx` files `<= 100` lines; components/helpers `<= 30` lines; `<= 3` parameters; zero blank lines inside functions; zero unnecessary comments; zero `any`.
- Render `custom_list_people` tags inside `PersonSuggestionOption` as non-interactive pill `<span>` badges (reusing `ListIcon` and `LIST_COLOR_STYLES`) rather than nested `<Link>` elements inside `role="option"`.
- Validate visible behavior, ARIA states, keyboard navigation, and selection bounds via Vitest + Testing Library (`>= 80%` coverage).
</rules>

<requirements>
- FR6, FR7: Display autocomplete suggestions with person photo (or `MediaImage` fallback), name, country of origin (or localized fallback), and tags for every custom People list owned by the user containing that person.
- FR8: Indicate already-selected people and prevent adding duplicates.
- FR9: Support keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`) and clear loading, empty, and error states.
- FR10, FR11, FR13, FR14: Show selected people count (`N / 5`), disable adding a 6th person with a localized maximum-reached notice, allow removing individual people or clearing all, and keep the Search button disabled until at least 2 people are selected.
</requirements>

## Subtasks

- [x] 4.1 Create `frontend/src/components/collaborations/PersonSuggestionOption.tsx` rendering portrait (`MediaImage`), name, country, non-interactive custom People list tags (`ListIcon` + `LIST_COLOR_STYLES`), and already-selected indicator.
- [x] 4.2 Create `frontend/src/components/collaborations/PersonSearchCombobox.tsx` implementing ARIA combobox/listbox semantics, keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`), loading/empty/error states, and disabled state at 5 selected people.
- [x] 4.3 Create `frontend/src/components/collaborations/SelectedPeopleTray.tsx` displaying `N / 5` counter, helper status copy, removable chips with accessible labels (`Remove <name>`), "Clear all", and the gated "Search Collaborations" button.
- [x] 4.4 Add component unit tests in `frontend/src/components/collaborations/PersonSearchCombobox.test.tsx` covering `UT-10`, and run `cd frontend && npm test && npm run lint && npm run typecheck && npm run build`.

## Implementation details

Follow the component responsibilities, ARIA semantics, non-nested-link decision, and visual reuse guidelines in `tasks/prd-people-collaborations/techspec.md` under **System architecture → Component overview** and **Technical considerations → Key decisions**.

## Related acceptance criteria

- AC-04
- AC-05
- AC-06
- AC-12

## Task tests

### Unit tests (if applicable)

- [x] UT-10 - `PersonSearchCombobox` & `SelectedPeopleTray` keyboard navigation, tags, and limit UI

### Integration tests (if applicable)

Not applicable for this task.

### E2E tests (if applicable)

Not applicable for this task (covered in Task 6.0).

## Relevant files

- `frontend/src/components/collaborations/PersonSuggestionOption.tsx` (new)
- `frontend/src/components/collaborations/PersonSearchCombobox.tsx` (new)
- `frontend/src/components/collaborations/SelectedPeopleTray.tsx` (new)
- `frontend/src/components/collaborations/PersonSearchCombobox.test.tsx` (new)
- `frontend/src/components/common/MediaImage.tsx` (reused)
- `frontend/src/components/ds/NeonButton.tsx` (reused)
- `frontend/src/components/lists/ListIcon.tsx` (reused)
- `frontend/src/styles/listPalette.ts` (reused)
