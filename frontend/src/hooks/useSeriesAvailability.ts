import { useCallback, useEffect, useRef, useState } from 'react';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useI18n } from '@/hooks/useI18n';
import {
  createSeriesAvailability,
  deleteSeriesAvailability,
  listSeriesAvailability,
  updateSeriesAvailability,
} from '@/services/seriesAvailabilityApi';
import { listActiveStreamingServices } from '@/services/streamingServiceApi';
import type { Locale } from '@/types/locale';
import type {
  CreateSeriesAvailabilityInput,
  SeriesStreamingAvailability,
  UpdateSeriesAvailabilityInput,
} from '@/types/seriesAvailability';
import type { StreamingService } from '@/types/streamingService';

type UseSeriesAvailabilityOptions = {
  seriesId: number;
  initialEntries: SeriesStreamingAvailability[];
  isAuthenticated: boolean;
};

function useServiceCatalogOptions(isAuthenticated: boolean) {
  const { locale, t } = useI18n();
  const [services, setServices] = useState<StreamingService[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [loadedLocale, setLoadedLocale] = useState<Locale | null>(null);
  const loadServiceOptions = useCallback(async () => {
    if (!isAuthenticated || loadedLocale === locale) return;
    setServicesLoading(true);
    setServicesError(null);
    try {
      setServices(await listActiveStreamingServices(locale));
      setLoadedLocale(locale);
    } catch (err: unknown) {
      setServicesError(toErrorMessage(err, t('availabilityErrorLoadServices')));
    } finally {
      setServicesLoading(false);
    }
  }, [isAuthenticated, loadedLocale, locale, t]);
  return { services, servicesLoading, servicesError, loadServiceOptions };
}

function useAvailabilityMutations(seriesId: number, syncEntries: () => Promise<void>, setError: (msg: string | null) => void) {
  const { locale, t } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const createEntry = async (input: CreateSeriesAvailabilityInput) => {
    const created = await createSeriesAvailability(seriesId, input, locale);
    await syncEntries();
    return created;
  };
  const updateEntry = async (entryId: string, patch: UpdateSeriesAvailabilityInput) => {
    const updated = await updateSeriesAvailability({ seriesId, entryId }, patch, locale);
    await syncEntries();
    return updated;
  };
  const deleteEntry = async (entryId: string) => {
    setBusyId(entryId);
    setError(null);
    try {
      await deleteSeriesAvailability(seriesId, entryId, locale);
      await syncEntries();
    } catch (err: unknown) {
      setError(toErrorMessage(err, t('genericError')));
    } finally {
      setBusyId(null);
    }
  };
  return { busyId, createEntry, updateEntry, deleteEntry };
}

function sameEntryRefs(a: SeriesStreamingAvailability[], b: SeriesStreamingAvailability[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export function useSeriesAvailability({ seriesId, initialEntries, isAuthenticated }: UseSeriesAvailabilityOptions) {
  const { locale, t } = useI18n();
  const [entries, setEntries] = useState<SeriesStreamingAvailability[]>(initialEntries);
  const prevRef = useRef({ seriesId, initialEntries });
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (prevRef.current.seriesId === seriesId && sameEntryRefs(prevRef.current.initialEntries, initialEntries)) return;
    prevRef.current = { seriesId, initialEntries };
    setEntries(initialEntries);
    setError(null);
  }, [seriesId, initialEntries]);
  const syncEntries = useCallback(async () => {
    try { setEntries(await listSeriesAvailability(seriesId, locale)); }
    catch (err: unknown) { setError(toErrorMessage(err, t('genericError'))); }
  }, [locale, seriesId, t]);
  const catalog = useServiceCatalogOptions(isAuthenticated);
  const mutations = useAvailabilityMutations(seriesId, syncEntries, setError);
  return { entries, error, ...catalog, ...mutations };
}
