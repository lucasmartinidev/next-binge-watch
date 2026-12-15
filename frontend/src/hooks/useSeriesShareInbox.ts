import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import {
  dismissSeriesShare, listSeriesShareInbox, markAllSeriesSharesRead, markSeriesShareRead,
} from '@/services/seriesShareApi';
import { addToWatchlist } from '@/services/watchlistService';
import { ApiClientError } from '@/types/api';
import type { Locale } from '@/types/locale';
import type { SeriesShareInboxItem } from '@/types/seriesShare';
import { useI18n } from './useI18n';
import { useSeriesShareSummary } from './useSeriesShareSummary';

type ActionDeps = {
  locale: Locale;
  setItems: Dispatch<SetStateAction<SeriesShareInboxItem[]>>;
  setActingId: Dispatch<SetStateAction<string | null>>;
  refreshUnreadCount: () => Promise<void>;
};

function useInboxMutations({ locale, setItems, setActingId, refreshUnreadCount }: ActionDeps) {
  const run = useCallback(async (id: string, fn: () => Promise<void>) => {
    setActingId(id);
    try { await fn(); await refreshUnreadCount(); } finally { setActingId(null); }
  }, [setActingId, refreshUnreadCount]);
  const markRead = useCallback((shareId: string) => run(shareId, async () => {
    await markSeriesShareRead(shareId, locale);
    setItems((prev) => prev.map((i) => (i.id === shareId ? { ...i, isRead: true } : i)));
  }), [locale, run, setItems]);
  const markAllRead = useCallback(() => run('all', async () => {
    await markAllSeriesSharesRead(locale);
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
  }), [locale, run, setItems]);
  const dismiss = useCallback((shareId: string) => run(shareId, async () => {
    await dismissSeriesShare(shareId, locale);
    setItems((prev) => prev.filter((i) => i.id !== shareId));
  }), [locale, run, setItems]);
  const addToWatchlistAndMarkRead = useCallback((item: SeriesShareInboxItem) => run(item.id, async () => {
    await addToWatchlist({ seriesId: item.series.id, status: 'want_to_watch', locale });
    if (!item.isRead) await markSeriesShareRead(item.id, locale);
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true, viewerInWatchlist: true, viewerStatus: 'want_to_watch' } : i)));
  }), [locale, run, setItems]);
  return { markRead, markAllRead, dismiss, addToWatchlistAndMarkRead };
}

export function useSeriesShareInbox() {
  const { locale, t } = useI18n();
  const { refreshUnreadCount } = useSeriesShareSummary();
  const [items, setItems] = useState<SeriesShareInboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try { setItems((await listSeriesShareInbox(locale, signal)).items); } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally { setLoading(false); }
  }, [locale, t]);
  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);
  const mutations = useInboxMutations({ locale, setItems, setActingId, refreshUnreadCount });
  return { items, unreadCount: items.filter((i) => !i.isRead).length, loading, actingId, error, reload, ...mutations };
}
