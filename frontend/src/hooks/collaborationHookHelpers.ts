import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { getPersonProfile } from '@/services/personService';
import type {
  CollaborationListFilter,
  CollaborationPersonSummary,
  CollaborationSeriesItem,
} from '@/types/collaboration';
import type { PersonProfile } from '@/types/person';
import { isAbortError, toErrorMessage } from './asyncErrors';
import { useI18n } from './useI18n';

export const MIN_COLLABORATION_PEOPLE = 2;
export const MAX_COLLABORATION_PEOPLE = 5;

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

export function useInitialPersonHydration(input: {
  initialPersonId: number | null;
  initialPerson: CollaborationPersonSummary | null;
  setSelectedPeople: Dispatch<SetStateAction<CollaborationPersonSummary[]>>;
}) {
  const { locale, t } = useI18n();
  const { initialPersonId, initialPerson, setSelectedPeople } = input;
  const [hydrating, setHydrating] = useState(false);
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  useEffect(() => {
    if (!initialPersonId || !Number.isSafeInteger(initialPersonId) || initialPersonId <= 0) return;
    if (initialPerson && initialPerson.id === initialPersonId) {
      setSelectedPeople((prev) => appendUniquePerson(prev, initialPerson));
      return;
    }
    const controller = new AbortController();
    setHydrating(true);
    setHydrationError(null);
    getPersonProfile({ id: initialPersonId, locale, signal: controller.signal })
      .then((profile) => { setSelectedPeople((prev) => appendUniquePerson(prev, profileToSummary(profile))); setHydrating(false); })
      .catch((err: unknown) => {
        if (!isAbortError(err)) { setHydrationError(toErrorMessage(err, t('collaborationsHydrationError'))); setHydrating(false); }
      });
    return () => controller.abort();
  }, [initialPersonId, initialPerson, locale, t, setSelectedPeople]);
  return { hydrating, hydrationError };
}
