import { describe, expect, it, vi } from 'vitest';
import type { SeriesShareStore } from '../data/seriesShareRepository';
import { SeriesShareService } from './seriesShareService';

const SENDER = '11111111-1111-4111-8111-111111111111';
const FRIEND = '22222222-2222-4222-8222-222222222222';
const STRANGER = '33333333-3333-4333-8333-333333333333';
const SHARE_ID = '44444444-4444-4444-8444-444444444444';

function makeService(overrides: Partial<SeriesShareStore> = {}, show: unknown = {
  id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/shows/169', genres: ['Drama'],
  rating: { average: 9.2 }, image: { medium: 'https://img/169.jpg' }, _embedded: { akas: [] },
}) {
  const store: SeriesShareStore = {
    upsertActiveShares: vi.fn().mockResolvedValue(1),
    listActiveInbox: vi.fn().mockResolvedValue([]),
    getUnreadSummary: vi.fn().mockResolvedValue({ unreadCount: 2 }),
    markAsRead: vi.fn().mockResolvedValue(true),
    markAllAsRead: vi.fn().mockResolvedValue(2),
    dismissShare: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
  const service = new SeriesShareService({
    store,
    friendshipStore: { listFriends: vi.fn().mockResolvedValue([{ userId: FRIEND, username: 'bob', displayName: 'Bob', avatarColor: 'cyan', friendsSince: '2026-12-01T00:00:00Z' }]) },
    tvmaze: { getShowWithEmbeds: vi.fn().mockResolvedValue(show as never) },
  });
  return { store, service };
}

describe('SeriesShareService (UT-02)', () => {
  it('enforces friend-only recipients and captures server-side TVmaze snapshot', async () => {
    const { store, service } = makeService();
    await expect(service.shareSeries(SENDER, { seriesId: 169, recipientUserIds: [STRANGER] }, 'en')).rejects.toMatchObject({ messageKey: 'seriesShares.recipientMustBeFriend' });
    const res = await service.shareSeries(SENDER, { seriesId: 169, recipientUserIds: [FRIEND], note: ' Watch! ' }, 'en');
    expect(res.deliveredCount).toBe(1);
    expect(store.upsertActiveShares).toHaveBeenCalledWith(expect.objectContaining({
      senderUserId: SENDER,
      recipientUserIds: [FRIEND],
      note: 'Watch!',
      series: expect.objectContaining({ id: 169, name: 'Breaking Bad', rating: 9.2 }),
    }));
  });

  it('returns 404 when series does not exist or shareId is foreign on markAsRead/dismissShare', async () => {
    const { service: noShow } = makeService({}, null);
    await expect(noShow.shareSeries(SENDER, { seriesId: 999999, recipientUserIds: [FRIEND] }, 'en')).rejects.toMatchObject({ messageKey: 'series.notFound' });

    const { service } = makeService({ markAsRead: vi.fn().mockResolvedValue(false), dismissShare: vi.fn().mockResolvedValue(false) });
    await expect(service.markAsRead(FRIEND, SHARE_ID)).rejects.toMatchObject({ messageKey: 'seriesShares.notFound' });
    await expect(service.dismissShare(FRIEND, SHARE_ID)).rejects.toMatchObject({ messageKey: 'seriesShares.notFound' });
  });
});
