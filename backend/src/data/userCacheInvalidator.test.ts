import { describe, expect, it, vi } from 'vitest';
import { PostgresUserCacheInvalidator } from './userCacheInvalidator';
import type { UserResponseCacheRepository } from './userResponseCacheRepository';

function makeRepoMock() {
  return {
    deleteSeriesForUser: vi.fn().mockResolvedValue(1),
    deleteSeriesBadgesForUser: vi.fn().mockResolvedValue(2),
    deletePersonBadgesForUser: vi.fn().mockResolvedValue(2),
    deleteAllForUser: vi.fn().mockResolvedValue(5),
    deleteAllSeriesForUser: vi.fn().mockResolvedValue(3),
    deleteSeriesForAllUsers: vi.fn().mockResolvedValue(4),
    deleteSeriesIdsForAllUsers: vi.fn().mockResolvedValue(2),
    deleteAllSeriesGlobal: vi.fn().mockResolvedValue(10),
  } as unknown as UserResponseCacheRepository;
}

describe('PostgresUserCacheInvalidator (UT-01)', () => {
  it('UT-01: dispatches exact surgical repository calls for all 8 mutation domains', async () => {
    const repo = makeRepoMock();
    const invalidator = new PostgresUserCacheInvalidator(repo);
    await invalidator.onSeriesPersonalStateChanged({ userId: 'u1', seriesId: 169, affectsBadges: false });
    expect(repo.deleteSeriesForUser).toHaveBeenCalledWith('u1', 169);
    expect(repo.deleteSeriesBadgesForUser).not.toHaveBeenCalled();

    await invalidator.onSeriesPersonalStateChanged({ userId: 'u1', seriesId: 169, affectsBadges: true });
    expect(repo.deleteSeriesBadgesForUser).toHaveBeenCalledWith('u1', 169);

    await invalidator.onPersonListMembershipChanged('u1', 42);
    expect(repo.deletePersonBadgesForUser).toHaveBeenCalledWith('u1', 42);

    await invalidator.onUserListMetadataChanged('u1');
    expect(repo.deleteAllForUser).toHaveBeenCalledWith('u1');

    await invalidator.onUserSubscriptionsChanged('u1');
    expect(repo.deleteAllSeriesForUser).toHaveBeenCalledWith('u1');

    await invalidator.onSeriesAvailabilityChanged(169);
    expect(repo.deleteSeriesForAllUsers).toHaveBeenCalledWith(169);

    await invalidator.onGlobalStreamingServiceChanged();
    expect(repo.deleteAllSeriesGlobal).toHaveBeenCalledTimes(1);

    await invalidator.onUserRoleChanged('u1');
    expect(repo.deleteAllSeriesForUser).toHaveBeenCalledTimes(2);

    await invalidator.onUserDeleted('u1', [169, 82]);
    expect(repo.deleteSeriesIdsForAllUsers).toHaveBeenCalledWith([169, 82]);
  });
});
