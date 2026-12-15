import { describe, expect, it, vi } from 'vitest';
import type { ListShareStore } from '../data/listShareRepository';
import { SharedListService } from './sharedListService';

const OWNER = '11111111-1111-4111-8111-111111111111';
const FRIEND = '22222222-2222-4222-8222-222222222222';
const STRANGER = '33333333-3333-4333-8333-333333333333';

function makeDeps(overrides: Partial<ListShareStore> = {}, tvmazeImpl?: () => Promise<null | { _embedded?: { episodes?: unknown[] } }>) {
  const store: ListShareStore = {
    getSharingConfig: vi.fn().mockResolvedValue({ listId: 'l1', visibility: 'private', recipients: [] }),
    updateSharingTransactional: vi.fn().mockResolvedValue({ listId: 'l1', visibility: 'selected', recipients: [] }),
    listAuthorizedForProfile: vi.fn().mockResolvedValue([]),
    findAuthorizedList: vi.fn().mockResolvedValue({
      id: 'l1', isSystem: false, systemKey: null, entityType: 'series',
      row: { id: 'l1', is_system: false, system_key: null, entity_type: 'series', name: 'Sci-Fi', description: null, icon: 'star', color: 'cyan', tags: [], item_count: 1, updated_at: '2026-12-12T00:00:00Z' },
    }),
    listDirectlySharedWithUser: vi.fn().mockResolvedValue([]),
    leaveDirectShare: vi.fn().mockResolvedValue(true),
    loadSharedSeriesRows: vi.fn().mockResolvedValue([
      { seriesId: 169, name: 'Breaking Bad', localizedName: null, imageUrl: null, genres: ['Drama'], rating: 9.2, tvmazeUrl: 'https://tvmaze.com/shows/169', ownerStatus: 'watching', ownerWatchedEpisodes: 31, viewerStatus: null },
    ]),
    loadSharedPeopleRows: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
  const service = new SharedListService({
    store,
    friendshipStore: { listFriends: vi.fn().mockResolvedValue([{ userId: FRIEND, username: 'bob', displayName: 'Bob', avatarColor: 'cyan', friendsSince: '2026-12-01T00:00:00Z' }]) },
    profileStore: {
      findByLowerUsername: vi.fn().mockResolvedValue({
        userId: OWNER, username: 'alice', email: 'a@e.com', isActive: true, memberSince: '2026-01-01T00:00:00Z',
        displayName: 'Alice', bio: null, avatarColor: 'violet', country: null,
        visibility: { displayName: 'public', avatar: 'public', bio: 'private', country: 'private', memberSince: 'private', stats: 'private', subscriptions: 'private' },
        updatedAt: '2026-12-01T00:00:00Z',
      }),
    },
    relationshipResolver: { resolve: vi.fn().mockResolvedValue({ kind: 'friend', relationship: null }) },
    tvmaze: { getShowWithEmbeds: vi.fn().mockImplementation(tvmazeImpl ?? (async () => ({ _embedded: { episodes: new Array(62).fill({}) } }))) as never },
  });
  return { store, service };
}

describe('SharedListService & Projection (UT-02)', () => {
  it('rejects non-friend recipients on updateListSharing and clears recipients on mode switch', async () => {
    const { store, service } = makeDeps();
    await expect(service.updateListSharing(OWNER, 'l1', { visibility: 'selected', recipientUserIds: [STRANGER] })).rejects.toMatchObject({ messageKey: 'sharedLists.recipientMustBeFriend' });
    await service.updateListSharing(OWNER, 'l1', { visibility: 'friends', recipientUserIds: [FRIEND] });
    expect(store.updateSharingTransactional).toHaveBeenCalledWith({ ownerUserId: OWNER, listId: 'l1', visibility: 'friends', recipientUserIds: [] });
  });

  it('builds zero-leakage SharedSeriesListItem with progress and degrades gracefully when TVmaze fails', async () => {
    const { service } = makeDeps();
    const ok = await service.getSharedListDetail({ viewerUserId: FRIEND, username: 'alice', listId: 'l1', locale: 'en' });
    expect(ok.list.entityType).toBe('series');
    if (ok.list.entityType === 'series') {
      expect(ok.items[0]).toMatchObject({ ownerWatchedEpisodes: 31, ownerTotalEpisodes: 62, ownerProgressPercent: 50, viewerInWatchlist: false });
      expect('watchStreamings' in ok.items[0]).toBe(false);
      expect('lists' in ok.items[0]).toBe(false);
    }
    const degraded = makeDeps({}, async () => { throw new Error('TVmaze down'); }).service;
    const res = await degraded.getSharedListDetail({ viewerUserId: FRIEND, username: 'alice', listId: 'l1', locale: 'en' });
    if (res.list.entityType === 'series') {
      expect(res.items[0]).toMatchObject({ ownerWatchedEpisodes: 31, ownerTotalEpisodes: null, ownerProgressPercent: null });
    }
  });

  it('returns 404 for unauthorized list detail and shareNotFound on missing leaveDirectShare', async () => {
    const { service } = makeDeps({ findAuthorizedList: vi.fn().mockResolvedValue(null), leaveDirectShare: vi.fn().mockResolvedValue(false) });
    await expect(service.getSharedListDetail({ viewerUserId: FRIEND, username: 'alice', listId: 'l1', locale: 'en' })).rejects.toMatchObject({ messageKey: 'sharedLists.notFound' });
    await expect(service.leaveSharedList(FRIEND, 'l1')).rejects.toMatchObject({ messageKey: 'sharedLists.shareNotFound' });
  });
});
