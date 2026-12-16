import { useCallback, useEffect, useState } from 'react';
import { useI18n } from './useI18n';
import { ApiClientError } from '@/types/api';
import {
  acceptFriendRequest, blockUser, cancelFriendRequest, declineFriendRequest,
  listBlockedUsers, listFriendRequests, listFriends, unblockUser, unfriendUser,
} from '@/services/friendshipApi';
import type { BlockedUserItem, FriendItem, FriendRequestList } from '@/types/friendship';
import { useFriendshipSummary } from './useFriendshipSummary';

const EMPTY_REQUESTS: FriendRequestList = { incoming: [], sent: [] };

export function useFriendsHub() {
  const { locale, t } = useI18n();
  const { refreshSummary } = useFriendshipSummary();
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [requests, setRequests] = useState<FriendRequestList>(EMPTY_REQUESTS);
  const [blocked, setBlocked] = useState<BlockedUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const reload = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [nextFriends, nextRequests, nextBlocked] = await Promise.all([
        listFriends(locale, signal),
        listFriendRequests(locale, signal),
        listBlockedUsers(locale, signal),
      ]);
      setFriends(nextFriends);
      setRequests(nextRequests);
      setBlocked(nextBlocked);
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

  const runMutation = useCallback(async (id: string, fn: () => Promise<void>) => {
    setActingId(id);
    setError(null);
    try {
      await fn();
      await Promise.all([reload(), refreshSummary()]);
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setActingId(null);
    }
  }, [reload, refreshSummary, t]);

  return {
    friends, requests, blocked, loading, error, actingId, reload,
    accept: (id: string) => runMutation(id, () => acceptFriendRequest(id, locale)),
    decline: (id: string) => runMutation(id, () => declineFriendRequest(id, locale)),
    cancel: (id: string) => runMutation(id, () => cancelFriendRequest(id, locale)),
    unfriend: (userId: string) => runMutation(userId, () => unfriendUser(userId, locale)),
    block: (userId: string) => runMutation(userId, async () => { await blockUser(userId, locale); }),
    unblock: (userId: string) => runMutation(userId, () => unblockUser(userId, locale)),
  };
}
