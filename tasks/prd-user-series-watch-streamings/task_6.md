# Task 6.0: Add card streaming badges and streaming filters to `WatchlistView` and `ListDetailView`

## Overview

Render `WatchStreamingBadges` on `WatchlistCard`, create `WatchStreamingFilterSelect`, integrate instant client-side streaming filtering (`All Services`, `My Active Subscriptions`, specific service, `No Streaming Linked`) into both `WatchlistView` and `ListDetailView` (for series lists) composing cleanly with existing status tabs, add component tests, and verify full frontend quality gates.

<skills>
### Skill compliance

- **`.agents/skills/react/SKILL.md` (applicable):** Keep every modified and new component `<= 30` lines with explicit props (zero `{...props}` spread); derive filtered series synchronously using pure `filterWatchlistByStreaming` (no `useEffect` for derived filtering); style exclusively with Tailwind CSS utilities; ensure accessible `<select>`/`<label>` associations and zero horizontal overflow on desktop (`1280px+`) and mobile (`375px`).
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and every rule in `.agents/rules/` (`code-standards.md`, `folder-structure.md`, `javascript-typescript.md`, `tests.md`) were read and apply to this task:

- Keep every `.ts`/`.tsx` file `<= 100` lines, every function/component `<= 30` lines, `<= 3` parameters, 0 comments, 0 blank lines inside functions, strict `===`/`!==`, and zero `any`.
- Preserve existing `WatchlistView` and `ListDetailView` behavior (including person lists without streaming filter).
- Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` before completing this task.
- No deviations.
</rules>

<requirements>
- FR12: Display compact streaming badges on `WatchlistCard` across Watchlist and Series List Detail views.
- FR13: Provide streaming filter control (`All Services`, `My Active Subscriptions`, specific platform, `No Streaming Linked`) on `WatchlistView` and Series `ListDetailView`, composing cleanly with existing status tabs and empty states.
- FR15: Localize filter labels and empty-filtered states in `en` and `pt-BR`.
</requirements>

## Subtasks

- [ ] 6.1 Create `frontend/src/components/streaming/WatchStreamingFilterSelect.tsx` listing `All Services`, `My Active Subscriptions`, distinct streaming services present in the loaded items/catalog, and `No Streaming Linked`.
- [ ] 6.2 Update `frontend/src/components/watchlist/WatchlistCard.tsx` to render `<WatchStreamingBadges entries={item.watchStreamings} />` alongside `<ListMembershipBadges lists={item.lists} />`.
- [ ] 6.3 Integrate `WatchStreamingFilterSelect` and `filterWatchlistByStreaming` into `frontend/src/views/WatchlistView.tsx` and `frontend/src/views/ListDetailView.tsx` (for `entityType === 'series'` lists only, leaving person lists untouched).
- [ ] 6.4 Add/update tests in `frontend/src/views/WatchlistView.test.tsx` and `frontend/src/views/ListDetailView.test.tsx` covering `UT-12` (card badges, all 4 filter modes, composing with status tabs, clearing filters, and `en`/`pt-BR` labels).
- [ ] 6.5 Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend/` confirming `>= 80%` coverage and zero errors.

## Implementation details

See `techspec.md` sections **System architecture > Component overview (Frontend)**, **Technical considerations > Key decisions (Client-side pure filtering)**, and **Development sequencing > Build order (step 5)**.

## Related acceptance criteria

- AC-05
- AC-07
- AC-08

## Task tests

### Unit tests

- [ ] UT-12 - `WatchlistView` & `ListDetailView`: applies streaming filter alongside status tabs and shows badges

### Integration tests

Not applicable to Task 6.0 (covered in Task 3.0).

### E2E tests

Not applicable to Task 6.0 (covered in Task 7.0).

## Relevant files

- `tasks/prd-user-series-watch-streamings/prd.md`
- `tasks/prd-user-series-watch-streamings/techspec.md`
- `frontend/src/components/streaming/WatchStreamingFilterSelect.tsx` (new)
- `frontend/src/components/streaming/WatchStreamingBadges.tsx`
- `frontend/src/components/streaming/watchStreamingUtils.ts`
- `frontend/src/components/watchlist/WatchlistCard.tsx` (modified)
- `frontend/src/views/WatchlistView.tsx` (modified)
- `frontend/src/views/WatchlistView.test.tsx` (modified)
- `frontend/src/views/ListDetailView.tsx` (modified)
- `frontend/src/views/ListDetailView.test.tsx` (modified)
