import { describe, expect, it, vi } from 'vitest';
import type { UserProfileStore } from '../data/userProfileRepository';
import { AppError } from '../types/error';
import type { StoredUserProfileRecord, ViewerRelationshipResolver } from '../types/userProfile';
import { UserProfileService } from './userProfileService';

function makeRecord(overrides: Partial<StoredUserProfileRecord> = {}): StoredUserProfileRecord {
  return {
    userId: 'u1',
    username: 'lucas',
    email: 'lucas@example.com',
    isActive: true,
    memberSince: '2026-01-01T00:00:00.000Z',
    displayName: 'Lucas',
    bio: 'Sci-fi',
    avatarColor: 'cyan',
    country: 'BR',
    audioPreference: null,
    preferredAudioLanguage: null,
    visibility: {
      displayName: 'public',
      avatar: 'public',
      bio: 'private',
      country: 'friends',
      memberSince: 'private',
      stats: 'private',
      subscriptions: 'private',
      audioPreference: 'friends',
      watchingProgress: 'friends',
    },
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeDeps(record: StoredUserProfileRecord | null, resolver?: ViewerRelationshipResolver) {
  const store: UserProfileStore = {
    findByUserId: vi.fn().mockResolvedValue(record),
    findByLowerUsername: vi.fn().mockResolvedValue(record),
    updateForUser: vi.fn().mockResolvedValue(record),
    getWatchingStats: vi.fn().mockResolvedValue({ totalSeries: 3, wantToWatch: 1, watching: 1, watched: 1, watchedEpisodes: 12 }),
    listActiveSubscriptions: vi.fn().mockResolvedValue([]),
  };
  return { store, service: new UserProfileService({ store, relationshipResolver: resolver }) };
}

describe('UserProfileService (UT-03)', () => {
  it('returns full OwnerUserProfile on getOwnProfile and self lookup', async () => {
    const { service } = makeDeps(makeRecord());
    const own = await service.getOwnProfile('u1');
    expect(own.isOwner).toBe(true);
    expect(own.email).toBe('lucas@example.com');
    const byName = await service.getProfileByUsername({ viewerUserId: 'u1', username: '@LUCAS' });
    expect(byName.isOwner).toBe(true);
  });

  it('skips querying stats and subscriptions when hidden from non-owner viewer', async () => {
    const { store, service } = makeDeps(makeRecord());
    const result = await service.getProfileByUsername({ viewerUserId: 'u2', username: 'lucas' });
    expect(result).toMatchObject({ isOwner: false, displayName: 'Lucas', bio: null, country: null, stats: null, subscriptions: null });
    expect(store.getWatchingStats).not.toHaveBeenCalled();
    expect(store.listActiveSubscriptions).not.toHaveBeenCalled();
  });

  it('loads stats and subscriptions when visible to friend or authenticated viewer', async () => {
    const record = makeRecord({ visibility: { ...makeRecord().visibility, stats: 'friends', subscriptions: 'public' } });
    const friendRel = { status: 'friends' as const, requestId: null, message: null, createdAt: '2026-12-01T00:00:00.000Z' };
    const resolver: ViewerRelationshipResolver = {
      resolve: vi.fn().mockResolvedValue({ kind: 'friend', relationship: friendRel }),
    };
    const { store, service } = makeDeps(record, resolver);
    const result = await service.getProfileByUsername({ viewerUserId: 'u2', username: 'lucas' });
    expect(result.isOwner).toBe(false);
    expect(result.stats?.totalSeries).toBe(3);
    if (!result.isOwner) expect(result.relationship).toEqual(friendRel);
    expect(store.getWatchingStats).toHaveBeenCalledTimes(1);
    expect(store.listActiveSubscriptions).toHaveBeenCalledTimes(1);
  });

  it('returns minimal null-fields profile for blocked_by_me without querying stats or subscriptions', async () => {
    const blockedRel = { status: 'blocked_by_me' as const, requestId: null, message: null, createdAt: '2026-12-01T00:00:00.000Z' };
    const record = makeRecord({ visibility: { ...makeRecord().visibility, stats: 'public', subscriptions: 'public' } });
    const { store, service } = makeDeps(record, {
      resolve: vi.fn().mockResolvedValue({ kind: 'blocked_by_me', relationship: blockedRel }),
    });
    const result = await service.getProfileByUsername({ viewerUserId: 'u2', username: 'lucas' });
    expect(result).toMatchObject({ isOwner: false, displayName: null, avatarColor: null, stats: null, subscriptions: null, relationship: blockedRel });
    expect(store.getWatchingStats).not.toHaveBeenCalled();
    expect(store.listActiveSubscriptions).not.toHaveBeenCalled();
  });

  it('returns identical NOT_FOUND for blank username, missing user, inactive user, or blocked_by_target relationship', async () => {
    const empty = makeDeps(null).service;
    await expect(empty.getProfileByUsername({ viewerUserId: 'u2', username: '  ' })).rejects.toThrow(AppError);
    await expect(empty.getProfileByUsername({ viewerUserId: 'u2', username: 'ghost' })).rejects.toMatchObject({ messageKey: 'profile.notFound' });
    const inactive = makeDeps(makeRecord({ isActive: false })).service;
    await expect(inactive.getProfileByUsername({ viewerUserId: 'u2', username: 'lucas' })).rejects.toMatchObject({ messageKey: 'profile.notFound' });
    const blocked = makeDeps(makeRecord(), {
      resolve: vi.fn().mockResolvedValue({ kind: 'blocked_by_target', relationship: null }),
    }).service;
    await expect(blocked.getProfileByUsername({ viewerUserId: 'u2', username: 'lucas' })).rejects.toMatchObject({ messageKey: 'profile.notFound' });
  });

  it('validates and updates own profile cleanly', async () => {
    const { store, service } = makeDeps(makeRecord({ displayName: 'Updated' }));
    const updated = await service.updateOwnProfile('u1', { displayName: 'Updated', visibility: { bio: 'public' } });
    expect(store.updateForUser).toHaveBeenCalledWith('u1', { displayName: 'Updated', visibility: { bio: 'public' } });
    expect(updated.displayName).toBe('Updated');
  });
});
