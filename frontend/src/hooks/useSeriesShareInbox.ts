import { useCallback, useEffect, useState } from 'react';
import {
  dismissSeriesShare, listSeriesShareInbox, markAllSeriesSharesRead, markSeriesShareRead,
} from '@/services/seriesShareApi';
import { addToWatchlist } from '@/services/watchlistService';
import { ApiClientError } from '@/types/api';
import type { SeriesShareInboxItem } from '@/types/seriesShare';
import { useI18n } from './useI18n';
import { useSeriesShareSummary } from './useSeriesShareSummary';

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
    try {
      const res = await listSeriesShareInbox(locale, signal);
      setItems(res.items);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  }, [locale, t]);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  const markRead = useCallback(async (shareId: string) => {
    setActingId(shareId);
    try {
      await markSeriesShareRead(shareId, locale);
      setItems((prev) => prev.map((i) => (i.id === shareId ? { ...i, isRead: true } : i)));
      await refreshUnreadCount();
    } finally { setActingId(null); }
  }, [locale, refreshUnreadCount]);

  const markAllRead = useCallback(async () => {
    setActingId('all');
    try {
      await markAllSeriesSharesRead(locale);
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
      await refreshUnreadCount();
    } finally { setActingId(null); }
  }, [locale, refreshUnreadCount]);

  const dismiss = useCallback(async (shareId: string) => {
    setActingId(shareId);
    try {
      await dismissSeriesShare(shareId, locale);
      setItems((prev) => prev.filter((i) => i.id !== shareId));
      await refreshUnreadCount();
    } finally { setActingId(null); }
  }, [locale, refreshUnreadCount]);

  const addToWatchlistAndMarkRead = useCallback(async (item: SeriesShareInboxItem) => {
    setActingId(item.id);
    try {
      await addToWatchlist({ seriesId: item.series.id, status: 'want_to_watch', locale });
      if (!item.isRead) await markSeriesShareRead(item.id, locale);
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true, viewerInWatchlist: true, viewerStatus: 'want_to_watch' } : i)));
      await refreshUnreadCount();
    } finally { setActingId(null); }
  }, [locale, refreshUnreadCount]);

  const unreadCount = items.filter((i) => !i.isRead).length;
  return { items, unreadCount, loading, actingId, error, reload, markRead, markAllRead, dismiss, addToWatchlistAndMarkRead };
}
