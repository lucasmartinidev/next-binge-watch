import { useCallback, useEffect, useState } from 'react';
import { getListSharing, updateListSharing } from '@/services/sharedListApi';
import { ApiClientError } from '@/types/api';
import type { ListSharingConfig, UpdateListSharingInput } from '@/types/sharedList';
import { useI18n } from './useI18n';

export function useListSharing(listId: string | null) {
  const { locale, t } = useI18n();
  const [sharing, setSharing] = useState<ListSharingConfig | null>(null);
  const [loading, setLoading] = useState(Boolean(listId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (signal?: AbortSignal) => {
    if (!listId) {
      setSharing(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setSharing(await getListSharing(listId, locale, signal));
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setLoading(false);
    }
  }, [listId, locale, t]);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  const save = useCallback(async (input: UpdateListSharingInput): Promise<ListSharingConfig | null> => {
    if (!listId) return null;
    setSaving(true);
    setError(null);
    try {
      const updated = await updateListSharing(listId, input, locale);
      setSharing(updated);
      return updated;
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
      return null;
    } finally {
      setSaving(false);
    }
  }, [listId, locale, t]);

  return { sharing, loading, saving, error, reload, save };
}
