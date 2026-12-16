import type {
  CreateFriendCircleInput,
  FriendCircleSummary,
  UpdateFriendCircleInput,
} from '@/types/friendCircle';
import type { Locale } from '@/types/locale';
import { apiRequest } from './apiClient';

export async function listCircles(locale: Locale, signal?: AbortSignal): Promise<FriendCircleSummary[]> {
  return (await apiRequest<{ circles: FriendCircleSummary[] }>('/api/circles', { locale, signal })).circles;
}

export async function createCircle(input: CreateFriendCircleInput, locale: Locale): Promise<FriendCircleSummary> {
  return (await apiRequest<{ circle: FriendCircleSummary }>('/api/circles', { method: 'POST', locale, body: input })).circle;
}

export async function updateCircle(
  circleId: string,
  input: UpdateFriendCircleInput,
  locale: Locale,
): Promise<FriendCircleSummary> {
  return (await apiRequest<{ circle: FriendCircleSummary }>(`/api/circles/${encodeURIComponent(circleId)}`, {
    method: 'PATCH',
    locale,
    body: input,
  })).circle;
}

export async function deleteCircle(circleId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/circles/${encodeURIComponent(circleId)}`, { method: 'DELETE', locale });
}

export async function setCircleMembers(
  circleId: string,
  friendUserIds: string[],
  locale: Locale,
): Promise<FriendCircleSummary> {
  return (await apiRequest<{ circle: FriendCircleSummary }>(`/api/circles/${encodeURIComponent(circleId)}/members`, {
    method: 'PUT',
    locale,
    body: { friendUserIds },
  })).circle;
}

export async function setFriendCircles(
  friendUserId: string,
  circleIds: string[],
  locale: Locale,
): Promise<FriendCircleSummary[]> {
  return (await apiRequest<{ circles: FriendCircleSummary[] }>(`/api/friends/${encodeURIComponent(friendUserId)}/circles`, {
    method: 'PUT',
    locale,
    body: { circleIds },
  })).circles;
}
