import { useCallback, useEffect, useState } from 'react';
import { getProfileLists } from '@/services/sharedListApi';
import { ApiClientError } from '@/types/api';
import type { ProfileVisibleListItem } from '@/types/sharedList';
import { useI18n } from './useI18n';

export function useProfileLists(username: string | undefined) {
  const { locale, t } = useI18n();
  const [lists, setLists] = useState<ProfileVisibleListItem[]>([]);
  const [loading, setLoading] = useState(Boolean(username));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (signal?: AbortSignal) => {
    if (!username) {
      setLists([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setLists(await getProfileLists(username, locale, signal));
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  }, [username, locale, t]);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  return { lists, loading, error, reload };
}
