import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getUserProfile, updateOwnProfile } from '@/services/userProfileApi';
import { ApiClientError } from '@/types/api';
import type { OwnerUserProfile } from '@/types/userProfile';
import { useUserProfile } from './useUserProfile';

vi.mock('@/services/userProfileApi', () => ({
  getUserProfile: vi.fn(),
  updateOwnProfile: vi.fn(),
}));

const OWNER_PROFILE: OwnerUserProfile = {
  userId: 'u1',
  username: 'lucas',
  isOwner: true,
  email: 'lucas@example.com',
  displayName: 'Lucas',
  avatarColor: 'cyan',
  bio: null,
  country: null,
  audioPreference: null,
  preferredAudioLanguage: null,
  memberSince: '2026-01-01T00:00:00.000Z',
  stats: { totalSeries: 0, wantToWatch: 0, watching: 0, watched: 0, watchedEpisodes: 0 },
  subscriptions: [],
  visibility: {
    displayName: 'public', avatar: 'public', bio: 'private', country: 'private',
    memberSince: 'private', stats: 'private', subscriptions: 'private',
    audioPreference: 'friends', watchingProgress: 'friends',
  },
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('useUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads profile by username and updates state via updateProfile', async () => {
    vi.mocked(getUserProfile).mockResolvedValue(OWNER_PROFILE);
    vi.mocked(updateOwnProfile).mockResolvedValue({ ...OWNER_PROFILE, displayName: 'Lucas M.' });
    const { result } = renderHook(() => useUserProfile('lucas', 'en'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.profile?.username).toBe('lucas');
    await act(async () => {
      await result.current.updateProfile({ displayName: 'Lucas M.' });
    });
    expect(result.current.profile?.displayName).toBe('Lucas M.');
  });

  it('sets notFound when backend returns 404', async () => {
    vi.mocked(getUserProfile).mockRejectedValue(new ApiClientError(404, 'NOT_FOUND', 'User profile not found.'));
    const { result } = renderHook(() => useUserProfile('missing', 'en'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.notFound).toBe(true);
    expect(result.current.profile).toBeNull();
  });
});
