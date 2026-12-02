import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { getPersonProfile } from '@/services/personService';
import type {
  CollaborationListFilter,
  CollaborationPersonSummary,
  CollaborationSeriesItem,
} from '@/types/collaboration';
import type { PersonProfile } from '@/types/person';
import { isAbortError, toErrorMessage } from './asyncErrors';
import {
  deduplicatePeople,
  MAX_COLLABORATION_PEOPLE,
  MIN_COLLABORATION_PEOPLE,
} from './collaborationNavigation';
import { useI18n } from './useI18n';

export { MAX_COLLABORATION_PEOPLE, MIN_COLLABORATION_PEOPLE };

export function profileToSummary(profile: PersonProfile): CollaborationPersonSummary {
  return { id: profile.id, name: profile.name, imageUrl: profile.imageUrl, country: profile.country, tvmazeUrl: profile.tvmazeUrl };
}

export function appendUniquePerson(list: CollaborationPersonSummary[], person: CollaborationPersonSummary): CollaborationPersonSummary[] {
  if (list.length >= MAX_COLLABORATION_PEOPLE || list.some((p) => p.id === person.id)) return list;
  return [...list, person];
}

export function filterSeriesItems(items: CollaborationSeriesItem[], filter: CollaborationListFilter): CollaborationSeriesItem[] {
  if (filter === 'not_in_lists') return items.filter((item) => item.lists.length === 0);
  if (filter === 'in_lists') return items.filter((item) => item.lists.length > 0);
  return items;
}

function getMissingInitialIds(idsKey: string, initialPeople: CollaborationPersonSummary[]): number[] {
  const validIds = idsKey ? idsKey.split(',').map(Number).filter((id) => Number.isSafeInteger(id) && id > 0) : [];
  if (validIds.length === 0) return [];
  const providedById = new Map(deduplicatePeople(initialPeople).map((person) => [person.id, person]));
  return validIds.filter((id) => !providedById.has(id)).slice(0, MAX_COLLABORATION_PEOPLE);
}

export function useInitialPeopleHydration(input: {
  initialPersonIds: number[];
  initialPeople: CollaborationPersonSummary[];
  setSelectedPeople: Dispatch<SetStateAction<CollaborationPersonSummary[]>>;
}) {
  const { locale, t } = useI18n();
  const { initialPersonIds, initialPeople, setSelectedPeople } = input;
  const idsKey = initialPersonIds.join(',');
  const [hydrating, setHydrating] = useState(false);
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  useEffect(() => {
    const missingIds = getMissingInitialIds(idsKey, initialPeople);
    if (missingIds.length === 0) return;
    const controller = new AbortController();
    setHydrating(true);
    setHydrationError(null);
    Promise.allSettled(missingIds.map((id) => getPersonProfile({ id, locale, signal: controller.signal }))).then((results) => {
      if (controller.signal.aborted) return;
      const loaded = results.filter((r): r is PromiseFulfilledResult<PersonProfile> => r.status === 'fulfilled').map((r) => profileToSummary(r.value));
      const rejected = results.find((r): r is PromiseRejectedResult => r.status === 'rejected' && !isAbortError(r.reason));
      if (loaded.length > 0) setSelectedPeople((prev) => deduplicatePeople([...prev, ...loaded]));
      if (rejected) setHydrationError(toErrorMessage(rejected.reason, t('collaborationsHydrationError')));
      setHydrating(false);
    });
    return () => controller.abort();
  }, [idsKey, initialPeople, locale, t, setSelectedPeople]);
  return { hydrating, hydrationError };
}
