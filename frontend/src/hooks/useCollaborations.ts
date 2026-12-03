import { useCallback, useMemo, useRef, useState } from 'react';
import { searchCollaborations } from '@/services/collaborationService';
import type {
  CollaborationListFilter,
  CollaborationPersonSummary,
  CollaborationSeriesItem,
} from '@/types/collaboration';
import type { ListBadgeSummary } from '@/types/list';
import { isAbortError, toErrorMessage } from './asyncErrors';
import {
  appendUniquePerson,
  filterSeriesItems,
  MAX_COLLABORATION_PEOPLE,
  MIN_COLLABORATION_PEOPLE,
  useInitialPeopleHydration,
} from './collaborationHookHelpers';
import { deduplicatePeople } from './collaborationNavigation';
import { useI18n } from './useI18n';

export { MAX_COLLABORATION_PEOPLE, MIN_COLLABORATION_PEOPLE };

type SearchState = {
  items: CollaborationSeriesItem[];
  partialData: boolean;
  hasSearched: boolean;
  loading: boolean;
  error: string | null;
};

type UseCollaborationsOptions = {
  initialPersonId?: number | null;
  initialPerson?: CollaborationPersonSummary | null;
  initialPersonIds?: number[];
  initialPeople?: CollaborationPersonSummary[];
};

const INITIAL_SEARCH: SearchState = { items: [], partialData: false, hasSearched: false, loading: false, error: null };

function useCollaborationSearchState(selectedPeople: CollaborationPersonSummary[]) {
  const { locale, t } = useI18n();
  const [searchState, setSearchState] = useState<SearchState>(INITIAL_SEARCH);
  const searchAbortRef = useRef<AbortController | null>(null);
  const resetSearch = useCallback(() => setSearchState(INITIAL_SEARCH), []);
  const runSearch = useCallback(async () => {
    if (selectedPeople.length < MIN_COLLABORATION_PEOPLE || selectedPeople.length > MAX_COLLABORATION_PEOPLE) return;
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setSearchState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await searchCollaborations({ personIds: selectedPeople.map((p) => p.id), locale, signal: controller.signal });
      setSearchState({ items: res.items, partialData: res.partialData, hasSearched: true, loading: false, error: null });
    } catch (err: unknown) {
      if (!isAbortError(err)) setSearchState((prev) => ({ ...prev, loading: false, error: toErrorMessage(err, t('genericError')) }));
    }
  }, [selectedPeople, locale, t]);
  const updateSeriesBadges = useCallback((seriesId: number, lists: ListBadgeSummary[]) => {
    setSearchState((prev) => ({ ...prev, items: prev.items.map((item) => (item.seriesId === seriesId ? { ...item, lists } : item)) }));
  }, []);
  return { searchState, resetSearch, runSearch, updateSeriesBadges };
}

export function useCollaborations(options: UseCollaborationsOptions = {}) {
  const initialPeople = useMemo(
    () => deduplicatePeople(options.initialPeople ?? (options.initialPerson ? [options.initialPerson] : [])),
    [options.initialPeople, options.initialPerson],
  );
  const initialPersonIds = useMemo(
    () => options.initialPersonIds ?? (options.initialPersonId ? [options.initialPersonId] : []),
    [options.initialPersonIds, options.initialPersonId],
  );
  const [selectedPeople, setSelectedPeople] = useState<CollaborationPersonSummary[]>(initialPeople);
  const [listFilter, setListFilter] = useState<CollaborationListFilter>('all');
  const { hydrating, hydrationError } = useInitialPeopleHydration({ initialPersonIds, initialPeople, setSelectedPeople });
  const { searchState, resetSearch, runSearch, updateSeriesBadges } = useCollaborationSearchState(selectedPeople);
  const addPerson = useCallback((person: CollaborationPersonSummary) => setSelectedPeople((prev) => appendUniquePerson(prev, person)), []);
  const removePerson = useCallback((personId: number) => setSelectedPeople((prev) => prev.filter((p) => p.id !== personId)), []);
  const clearPeople = useCallback(() => { setSelectedPeople([]); resetSearch(); setListFilter('all'); }, [resetSearch]);
  const inListsCount = searchState.items.filter((item) => item.lists.length > 0).length;
  return {
    selectedPeople, hydrating, hydrationError, ...searchState, listFilter, setListFilter,
    canSearch: selectedPeople.length >= MIN_COLLABORATION_PEOPLE && selectedPeople.length <= MAX_COLLABORATION_PEOPLE && !searchState.loading,
    isAtLimit: selectedPeople.length >= MAX_COLLABORATION_PEOPLE,
    filterCounts: { all: searchState.items.length, inLists: inListsCount, notInLists: searchState.items.length - inListsCount },
    filteredItems: filterSeriesItems(searchState.items, listFilter),
    addPerson, removePerson, clearPeople, runSearch, updateSeriesBadges,
  };
}
