import type {
  BlockedUserItem,
  FriendItem,
  FriendRequestItem,
  FriendRequestList,
  FriendshipSummary,
  SendFriendRequestInput,
  UsernameLookupResult,
} from '@/types/friendship';
import type { Locale } from '@/types/locale';
import { apiRequest } from './apiClient';

export async function getFriendshipSummary(locale: Locale, signal?: AbortSignal): Promise<FriendshipSummary> {
  return apiRequest<FriendshipSummary>('/api/friendships/summary', { locale, signal });
}

export async function lookupUserByUsername(
  username: string,
  locale: Locale,
  signal?: AbortSignal,
): Promise<UsernameLookupResult> {
  const query = new URLSearchParams({ username }).toString();
  const res = await apiRequest<{ user: UsernameLookupResult }>(`/api/friendships/lookup?${query}`, { locale, signal });
  return res.user;
}

export async function listFriends(locale: Locale, signal?: AbortSignal): Promise<FriendItem[]> {
  return (await apiRequest<{ friends: FriendItem[] }>('/api/friends', { locale, signal })).friends;
}

export async function unfriendUser(userId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/friends/${encodeURIComponent(userId)}`, { method: 'DELETE', locale });
}

export async function listFriendRequests(locale: Locale, signal?: AbortSignal): Promise<FriendRequestList> {
  return apiRequest<FriendRequestList>('/api/friend-requests', { locale, signal });
}

export async function sendFriendRequest(
  input: SendFriendRequestInput,
  locale: Locale,
): Promise<FriendRequestItem> {
  const res = await apiRequest<{ request: FriendRequestItem }>('/api/friend-requests', {
    method: 'POST',
    locale,
    body: input,
  });
  return res.request;
}

export async function acceptFriendRequest(requestId: string, locale: Locale): Promise<void> {
  await apiRequest<{ status: string }>(`/api/friend-requests/${encodeURIComponent(requestId)}/accept`, {
    method: 'POST',
    locale,
  });
}

export async function declineFriendRequest(requestId: string, locale: Locale): Promise<void> {
  await apiRequest<{ status: string }>(`/api/friend-requests/${encodeURIComponent(requestId)}/decline`, {
    method: 'POST',
    locale,
  });
}

export async function cancelFriendRequest(requestId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/friend-requests/${encodeURIComponent(requestId)}`, { method: 'DELETE', locale });
}

export async function listBlockedUsers(locale: Locale, signal?: AbortSignal): Promise<BlockedUserItem[]> {
  return (await apiRequest<{ blocks: BlockedUserItem[] }>('/api/blocks', { locale, signal })).blocks;
}

export async function blockUser(targetUserId: string, locale: Locale): Promise<BlockedUserItem> {
  const res = await apiRequest<{ block: BlockedUserItem }>('/api/blocks', {
    method: 'POST',
    locale,
    body: { targetUserId },
  });
  return res.block;
}

export async function unblockUser(userId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/blocks/${encodeURIComponent(userId)}`, { method: 'DELETE', locale });
}
