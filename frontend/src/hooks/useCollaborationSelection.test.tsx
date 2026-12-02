import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CollaborationPersonSummary } from '@/types/collaboration';
import { useCollaborationSelection } from './useCollaborationSelection';

function makePerson(id: number): CollaborationPersonSummary {
  return { id, name: `Person ${id}`, imageUrl: null, country: 'US', tvmazeUrl: '' };
}

describe('useCollaborationSelection (UT-06)', () => {
  it('disables start when availableCount is 0 and prevents entering selection mode', () => {
    const { result } = renderHook(() => useCollaborationSelection(0));
    expect(result.current.canStart).toBe(false);
    act(() => result.current.startSelection());
    expect(result.current.isSelecting).toBe(false);
  });

  it('enables Explore at >= 1 selected, enforces 8-person cap, and resets cleanly on cancel', () => {
    const { result } = renderHook(() => useCollaborationSelection(12));
    expect(result.current.canStart).toBe(true);
    act(() => result.current.startSelection());
    expect(result.current.isSelecting).toBe(true);
    expect(result.current.canExplore).toBe(false);

    act(() => result.current.togglePerson(makePerson(1)));
    expect(result.current.selectedCount).toBe(1);
    expect(result.current.canExplore).toBe(true);
    expect(result.current.isSelected(1)).toBe(true);

    act(() => result.current.togglePerson(makePerson(1)));
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.canExplore).toBe(false);

    act(() => {
      for (let id = 1; id <= 8; id += 1) result.current.togglePerson(makePerson(id));
    });
    expect(result.current.selectedCount).toBe(8);
    expect(result.current.isAtLimit).toBe(true);
    expect(result.current.limitAttempted).toBe(false);

    act(() => result.current.togglePerson(makePerson(9)));
    expect(result.current.selectedCount).toBe(8);
    expect(result.current.limitAttempted).toBe(true);

    act(() => result.current.togglePerson(makePerson(3)));
    expect(result.current.selectedCount).toBe(7);
    expect(result.current.limitAttempted).toBe(false);

    act(() => result.current.cancelSelection());
    expect(result.current.isSelecting).toBe(false);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.canExplore).toBe(false);
    expect(result.current.wasCancelled).toBe(true);
  });

  it('discards draft selection when scopeKey changes across routes', () => {
    const { result, rerender } = renderHook(
      ({ count, scope }: { count: number; scope: string }) => useCollaborationSelection(count, scope),
      { initialProps: { count: 5, scope: 'series-169' } },
    );
    act(() => result.current.startSelection());
    act(() => result.current.togglePerson(makePerson(1)));
    expect(result.current.isSelecting).toBe(true);
    expect(result.current.selectedCount).toBe(1);

    rerender({ count: 5, scope: 'series-82' });
    expect(result.current.isSelecting).toBe(false);
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.wasCancelled).toBe(false);
  });
});
