import { useCallback, useEffect, useState } from 'react';
import { getSharedWithMeLists, leaveSharedList } from '@/services/sharedListApi';
import { ApiClientError } from '@/types/api';
import type { SharedWithMeListItem } from '@/types/sharedList';
import { useI18n } from './useI18n';

export function useSharedWithMeLists() {
  const { locale, t } = useI18n();
  const [lists, setLists] = useState<SharedWithMeListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      setLists(await getSharedWithMeLists(locale, signal));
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

  const leave = useCallback(async (listId: string): Promise<void> => {
    setLeavingId(listId);
    setError(null);
    try {
      await leaveSharedList(listId, locale);
      setLists((prev) => prev.filter((item) => item.listId !== listId));
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setLeavingId(null);
    }
  }, [locale, t]);

  return { lists, loading, leavingId, error, reload, leave };
}
