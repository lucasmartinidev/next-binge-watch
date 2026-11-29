import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as collaborationService from '@/services/collaborationService';
import * as personService from '@/services/personService';
import type { CollaborationPersonSummary, CollaborationSeriesItem } from '@/types/collaboration';
import type { ListBadgeSummary } from '@/types/list';
import { useCollaborations } from './useCollaborations';
import { usePersonSuggestions } from './usePersonSuggestions';

function wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider>{children}</I18nProvider>;
}

function makePerson(id: number): CollaborationPersonSummary {
  return { id, name: `Person ${id}`, imageUrl: null, country: 'US', tvmazeUrl: `https://tvmaze.com/people/${id}` };
}

function makeSeries(seriesId: number, lists: ListBadgeSummary[] = []): CollaborationSeriesItem {
  return {
    seriesId, seriesName: `Series ${seriesId}`, imageUrl: null, premieredYear: '2020', rating: 8.5, genres: ['Drama'],
    tvmazeUrl: `https://tvmaze.com/shows/${seriesId}`, matchCount: 2, totalSelected: 2, isFullMatch: true, contributors: [], lists,
  };
}

describe('useCollaborations & usePersonSuggestions (UT-08, UT-09)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('UT-08: enforces 2-5 bounds, prevents duplicates, and guards search below 2 people', async () => {
    const searchSpy = vi.spyOn(collaborationService, 'searchCollaborations');
    const { result } = renderHook(() => useCollaborations(), { wrapper });
    act(() => result.current.addPerson(makePerson(1)));
    expect(result.current.canSearch).toBe(false);
    await act(async () => { await result.current.runSearch(); });
    expect(searchSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.addPerson(makePerson(1));
      result.current.addPerson(makePerson(2));
      result.current.addPerson(makePerson(3));
      result.current.addPerson(makePerson(4));
      result.current.addPerson(makePerson(5));
      result.current.addPerson(makePerson(6));
    });
    expect(result.current.selectedPeople.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
    expect(result.current.isAtLimit).toBe(true);
    expect(result.current.canSearch).toBe(true);

    act(() => result.current.removePerson(3));
    expect(result.current.isAtLimit).toBe(false);
    expect(result.current.selectedPeople).toHaveLength(4);
  });

  it('UT-08: hydrates pre-selected person from initialPersonId via getPersonProfile', async () => {
    vi.spyOn(personService, 'getPersonProfile').mockResolvedValue({
      id: 42, name: 'Vince Gilligan', imageUrl: null, country: 'United States', birthday: null, deathday: null,
      gender: null, tvmazeUrl: 'https://tvmaze.com/people/42', lists: [], castCredits: [], crewCredits: [], partialData: false,
    });
    const { result } = renderHook(() => useCollaborations({ initialPersonId: 42 }), { wrapper });
    await waitFor(() => expect(result.current.selectedPeople).toHaveLength(1));
    expect(result.current.selectedPeople[0].name).toBe('Vince Gilligan');
    expect(result.current.canSearch).toBe(false);
  });

  it('UT-09: filters results (all / not_in_lists / in_lists) and updates series badges in place', async () => {
    const badge: ListBadgeSummary = { id: 'watched', name: 'Watched', icon: 'check-circle', color: 'emerald', isSystem: true, systemKey: 'watched' };
    vi.spyOn(collaborationService, 'searchCollaborations').mockResolvedValue({
      selectedPeople: [makePerson(1), makePerson(2)],
      total: 2,
      items: [makeSeries(10, [badge]), makeSeries(20, [])],
      partialData: false,
      failedPersonIds: [],
    });
    const { result } = renderHook(() => useCollaborations(), { wrapper });
    act(() => { result.current.addPerson(makePerson(1)); result.current.addPerson(makePerson(2)); });
    await act(async () => { await result.current.runSearch(); });

    expect(result.current.filterCounts).toEqual({ all: 2, inLists: 1, notInLists: 1 });
    act(() => result.current.setListFilter('not_in_lists'));
    expect(result.current.filteredItems.map((s) => s.seriesId)).toEqual([20]);
    act(() => result.current.setListFilter('in_lists'));
    expect(result.current.filteredItems.map((s) => s.seriesId)).toEqual([10]);

    act(() => result.current.updateSeriesBadges(20, [badge]));
    expect(result.current.filterCounts).toEqual({ all: 2, inLists: 2, notInLists: 0 });
    expect(result.current.filteredItems.map((s) => s.seriesId)).toEqual([10, 20]);
  });

  it('debounces person suggestions by 300ms and skips blank queries', async () => {
    vi.useFakeTimers();
    const suggestSpy = vi.spyOn(collaborationService, 'suggestCollaborationPeople').mockResolvedValue({
      query: 'bryan', total: 1, items: [{ ...makePerson(1), lists: [] }],
    });
    const { result, rerender } = renderHook(
      ({ query, disabled }: { query: string; disabled: boolean }) => usePersonSuggestions({ query, disabled }),
      { initialProps: { query: '  ', disabled: false }, wrapper },
    );
    expect(result.current.suggestions).toEqual([]);
    rerender({ query: 'bryan', disabled: false });
    expect(suggestSpy).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(suggestSpy).toHaveBeenCalledTimes(1);
    expect(result.current.suggestions).toHaveLength(1);
  });
});
