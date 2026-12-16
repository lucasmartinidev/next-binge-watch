import type { Locale } from '@/types/locale';
import type { OwnerUserProfile, UpdateUserProfileInput, UserProfile } from '@/types/userProfile';
import { apiRequest } from './apiClient';

export async function getOwnProfile(locale: Locale, signal?: AbortSignal): Promise<OwnerUserProfile> {
  const response = await apiRequest<{ profile: OwnerUserProfile }>('/api/profile', { locale, signal });
  return response.profile;
}

export async function getUserProfile(username: string, locale: Locale, signal?: AbortSignal): Promise<UserProfile> {
  const response = await apiRequest<{ profile: UserProfile }>(
    `/api/profiles/${encodeURIComponent(username)}`,
    { locale, signal },
  );
  return response.profile;
}

export async function updateOwnProfile(
  input: UpdateUserProfileInput,
  locale: Locale,
): Promise<OwnerUserProfile> {
  const response = await apiRequest<{ profile: OwnerUserProfile }>('/api/profile', {
    method: 'PATCH',
    locale,
    body: input,
  });
  return response.profile;
}
