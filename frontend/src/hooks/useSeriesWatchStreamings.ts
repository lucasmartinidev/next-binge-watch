import { useCallback, useEffect, useState } from 'react';
import { isAbortError, toErrorMessage } from '@/hooks/asyncErrors';
import { useI18n } from '@/hooks/useI18n';
import { listActiveStreamingServices } from '@/services/streamingServiceApi';
import { listSubscriptions } from '@/services/subscriptionApi';
import {
  createSeriesWatchStreaming,
  deleteSeriesWatchStreaming,
  listSeriesWatchStreamings,
  updateSeriesWatchStreaming,
} from '@/services/watchStreamingApi';
import type { Locale } from '@/types/locale';
import type { StreamingService } from '@/types/streamingService';
import type {
  CreateWatchStreamingInput,
  SeriesWatchStreaming,
  UpdateWatchStreamingInput,
} from '@/types/watchStreaming';

type UseSeriesWatchStreamingsOptions = {
  seriesId: number;
  enabled: boolean;
  inWatchlist: boolean;
  syncVersion?: number;
};

async function fetchWatchStreamingBundle(
  params: { seriesId: number; inWatchlist: boolean; locale: Locale },
  signal?: AbortSignal,
) {
  const [services, subs, entries] = await Promise.all([
    listActiveStreamingServices(params.locale),
    listSubscriptions('active', params.locale, signal),
    params.inWatchlist ? listSeriesWatchStreamings(params.seriesId, params.locale, signal) : Promise.resolve([]),
  ]);
  return { services, activeServiceIds: subs.summary.activeServiceIds, entries };
}

function useWatchStreamingQuery({ seriesId, enabled, inWatchlist, syncVersion = 0 }: UseSeriesWatchStreamingsOptions) {
  const { locale, t } = useI18n();
  const [entries, setEntries] = useState<SeriesWatchStreaming[]>([]);
  const [services, setServices] = useState<StreamingService[]>([]);
  const [activeServiceIds, setActiveServiceIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchAll = useCallback(async (signal?: AbortSignal, silent = false) => {
    if (!enabled) { setEntries([]); setLoading(false); return; }
    if (!silent) setLoading(true);
    setError(null);
    try {
      const bundle = await fetchWatchStreamingBundle({ seriesId, inWatchlist, locale }, signal);
      if (signal?.aborted) return;
      setServices(bundle.services);
      setActiveServiceIds(bundle.activeServiceIds);
      setEntries(bundle.entries);
    } catch (err: unknown) {
      if (!isAbortError(err)) setError(toErrorMessage(err, t('genericError')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [enabled, inWatchlist, locale, seriesId, t]);
  useEffect(() => { const c = new AbortController(); void fetchAll(c.signal); return () => c.abort(); }, [fetchAll, syncVersion]);
  return { entries, services, activeServiceIds, loading, error, setError, refresh: () => fetchAll(undefined, true) };
}

function useWatchStreamingMutations(
  seriesId: number,
  refresh: () => Promise<void>,
  setError: (message: string | null) => void,
) {
  const { locale, t } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const createEntry = async (input: CreateWatchStreamingInput) => {
    const created = await createSeriesWatchStreaming(seriesId, input, locale);
    await refresh();
    return created;
  };
  const updateEntry = async (entryId: string, patch: UpdateWatchStreamingInput) => {
    const updated = await updateSeriesWatchStreaming({ seriesId, entryId }, patch, locale);
    await refresh();
    return updated;
  };
  const deleteEntry = async (entryId: string) => {
    setBusyId(entryId);
    setError(null);
    try { await deleteSeriesWatchStreaming(seriesId, entryId, locale); await refresh(); }
    catch (err: unknown) { setError(toErrorMessage(err, t('genericError'))); }
    finally { setBusyId(null); }
  };
  return { busyId, createEntry, updateEntry, deleteEntry };
}

export function useSeriesWatchStreamings(options: UseSeriesWatchStreamingsOptions) {
  const queryState = useWatchStreamingQuery(options);
  const actions = useWatchStreamingMutations(options.seriesId, queryState.refresh, queryState.setError);
  return { ...queryState, ...actions };
}
