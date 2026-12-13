import type { Locale } from '@/types/locale';
import type {
  ListSharingConfig,
  ProfileVisibleListItem,
  SharedListDetailResponse,
  SharedWithMeListItem,
  UpdateListSharingInput,
} from '@/types/sharedList';
import { apiRequest } from './apiClient';

export async function getListSharing(listId: string, locale: Locale, signal?: AbortSignal): Promise<ListSharingConfig> {
  return (await apiRequest<{ sharing: ListSharingConfig }>(`/api/lists/${encodeURIComponent(listId)}/sharing`, { locale, signal })).sharing;
}

export async function updateListSharing(listId: string, input: UpdateListSharingInput, locale: Locale): Promise<ListSharingConfig> {
  return (await apiRequest<{ sharing: ListSharingConfig }>(`/api/lists/${encodeURIComponent(listId)}/sharing`, {
    method: 'PUT',
    locale,
    body: input,
  })).sharing;
}

export async function getProfileLists(username: string, locale: Locale, signal?: AbortSignal): Promise<ProfileVisibleListItem[]> {
  return (await apiRequest<{ lists: ProfileVisibleListItem[] }>(`/api/profiles/${encodeURIComponent(username)}/lists`, { locale, signal })).lists;
}

export async function getSharedListDetail(
  username: string,
  listId: string,
  locale: Locale,
  signal?: AbortSignal,
): Promise<SharedListDetailResponse> {
  return apiRequest<SharedListDetailResponse>(`/api/profiles/${encodeURIComponent(username)}/lists/${encodeURIComponent(listId)}`, {
    locale,
    signal,
  });
}

export async function getSharedWithMeLists(locale: Locale, signal?: AbortSignal): Promise<SharedWithMeListItem[]> {
  return (await apiRequest<{ lists: SharedWithMeListItem[] }>('/api/shared/lists', { locale, signal })).lists;
}

export async function leaveSharedList(listId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/shared/lists/${encodeURIComponent(listId)}`, { method: 'DELETE', locale });
}
