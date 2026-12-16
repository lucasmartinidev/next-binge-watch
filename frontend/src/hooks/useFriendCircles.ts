import { useCallback, useEffect, useState } from 'react';
import {
  createCircle, deleteCircle, listCircles, setCircleMembers, setFriendCircles, updateCircle,
} from '@/services/friendCircleApi';
import { ApiClientError } from '@/types/api';
import type { CreateFriendCircleInput, FriendCircleSummary, UpdateFriendCircleInput } from '@/types/friendCircle';
import { useI18n } from './useI18n';

export function useFriendCircles() {
  const { locale, t } = useI18n();
  const [circles, setCircles] = useState<FriendCircleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      setCircles(await listCircles(locale, signal));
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

  const runMutation = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setSaving(true);
    setError(null);
    try {
      return await fn();
    } catch (err: unknown) {
      const msg = err instanceof ApiClientError ? err.message : t('genericError');
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [t]);

  return {
    circles, loading, saving, error, reload,
    create: (input: CreateFriendCircleInput) => runMutation(async () => {
      const created = await createCircle(input, locale);
      await reload();
      return created;
    }),
    update: (id: string, input: UpdateFriendCircleInput) => runMutation(async () => {
      const updated = await updateCircle(id, input, locale);
      await reload();
      return updated;
    }),
    remove: (id: string) => runMutation(async () => {
      await deleteCircle(id, locale);
      setCircles((prev) => prev.filter((c) => c.id !== id));
    }),
    saveMembers: (circleId: string, friendUserIds: string[]) => runMutation(async () => {
      const updated = await setCircleMembers(circleId, friendUserIds, locale);
      setCircles((prev) => prev.map((c) => (c.id === circleId ? updated : c)));
      return updated;
    }),
    saveFriendCircles: (friendUserId: string, circleIds: string[]) => runMutation(async () => {
      const next = await setFriendCircles(friendUserId, circleIds, locale);
      setCircles(next);
      return next;
    }),
  };
}
