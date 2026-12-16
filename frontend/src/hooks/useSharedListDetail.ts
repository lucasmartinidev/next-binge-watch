import { useCallback, useEffect, useState } from 'react';
import { getSharedListDetail } from '@/services/sharedListApi';
import { addToWatchlist } from '@/services/watchlistService';
import { ApiClientError } from '@/types/api';
import type { SharedListDetailResponse } from '@/types/sharedList';
import { useI18n } from './useI18n';

type SeriesSharedDetail = Extract<SharedListDetailResponse, { list: { entityType: 'series' } }>;

function isSeriesDetail(detail: SharedListDetailResponse | null): detail is SeriesSharedDetail {
  return detail?.list.entityType === 'series';
}

export function useSharedListDetail(username: string | undefined, listId: string | undefined) {
  const { locale, t } = useI18n();
  const [detail, setDetail] = useState<SharedListDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingSeriesId, setAddingSeriesId] = useState<number | null>(null);

  const reload = useCallback(async (signal?: AbortSignal) => {
    if (!username || !listId) {
      setLoading(false);
      setNotFound(true);
      return;
    }
    setLoading(true);
    setNotFound(false);
    setError(null);
    try {
      setDetail(await getSharedListDetail(username, listId, locale, signal));
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (err instanceof ApiClientError && err.status === 404) {
        setNotFound(true);
        return;
      }
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  }, [username, listId, locale, t]);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  const quickAddSeries = useCallback(async (seriesId: number): Promise<void> => {
    setAddingSeriesId(seriesId);
    setError(null);
    try {
      await addToWatchlist({ seriesId, status: 'want_to_watch', locale });
      setDetail((prev) => {
        if (!isSeriesDetail(prev)) return prev;
        return {
          ...prev,
          items: prev.items.map((item) => (
            item.seriesId === seriesId ? { ...item, viewerInWatchlist: true, viewerStatus: 'want_to_watch' } : item
          )),
        };
      });
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setAddingSeriesId(null);
    }
  }, [locale, t]);

  return { detail, loading, notFound, error, addingSeriesId, reload, quickAddSeries };
}
