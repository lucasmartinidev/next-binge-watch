import { describe, expect, it, vi } from 'vitest';
import type { FriendContextProfileRecord } from '../types/seriesShareContext';
import type { SeriesStreamingAvailability } from '../types/seriesAvailability';
import { SeriesShareContextService } from './seriesShareContextService';

function makeProfile(overrides: Partial<FriendContextProfileRecord> & { userId: string; username: string }): FriendContextProfileRecord {
  return {
    displayName: overrides.username.toUpperCase(), avatarColor: 'emerald',
    audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
    visibility: {
      displayName: 'friends', avatar: 'friends', bio: 'friends', country: 'friends',
      memberSince: 'public', stats: 'friends', subscriptions: 'friends',
      audioPreference: 'friends', watchingProgress: 'friends',
    },
    ...overrides,
  };
}

function makeAvailability(overrides: Partial<SeriesStreamingAvailability>): SeriesStreamingAvailability {
  return {
    id: 'av-1', seriesId: 169, streamingServiceId: 'svc-viki',
    service: { id: 'svc-viki', name: 'Rakuten Viki', websiteUrl: 'https://viki.com', logoUrl: null, isActive: true },
    countryCode: 'BR', availableFrom: null, availableTo: null,
    dubbedLanguages: [], subtitleLanguages: ['pt-BR'], subtitledOnly: true,
    availabilityStatus: 'current', isSubscribed: false, canManage: false,
    createdByUsername: 'admin', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('SeriesShareContextService', () => {
  it('redacts private progress, subscriptions, audio preference, and custom lists while exposing visible context', async () => {
    const bob = makeProfile({ userId: 'u-bob', username: 'bob' });
    const dora = makeProfile({
      userId: 'u-dora', username: 'dora',
      visibility: { ...bob.visibility, watchingProgress: 'private', subscriptions: 'private', audioPreference: 'private' },
    });
    const service = new SeriesShareContextService({
      contextStore: {
        listLatestSentBySeries: vi.fn().mockResolvedValue([
          { shareId: 'sh-1', friendUserId: 'u-bob', note: 'Watch S2!', sharedAt: '2026-12-18T12:00:00.000Z' },
          { shareId: 'sh-2', friendUserId: 'u-dora', note: null, sharedAt: '2026-12-17T12:00:00.000Z' },
        ]),
        listReceivedBySeries: vi.fn().mockResolvedValue([
          { shareId: 'sh-3', friendUserId: 'u-bob', note: 'Peak TV', sharedAt: '2026-12-16T12:00:00.000Z', isRead: false },
        ]),
        listFriendContextProfiles: vi.fn().mockResolvedValue(new Map([['u-bob', bob], ['u-dora', dora]])),
        listFriendsWatchStateForSeries: vi.fn().mockResolvedValue({
          statuses: new Map([['u-bob', 'watching'], ['u-dora', 'watched']]),
          watchedIds: new Map([['u-bob', new Set([101])], ['u-dora', new Set([101, 102])]]),
        }),
        listFriendsVisibleCustomListsForSeries: vi.fn().mockResolvedValue(new Map([['u-bob', ['Sci-Fi']], ['u-dora', ['Secret']]])),
        listFriendsActiveSubscriptions: vi.fn().mockResolvedValue(new Map([
          ['u-bob', [{ streamingServiceId: 'svc-viki', name: 'Rakuten Viki', logoUrl: null }]],
          ['u-dora', [{ streamingServiceId: 'svc-viki', name: 'Rakuten Viki', logoUrl: null }]],
        ])),
      },
      friendshipStore: {
        listFriends: vi.fn().mockResolvedValue([
          { userId: 'u-bob', username: 'bob', displayName: 'BOB', avatarColor: 'emerald', friendsSince: '2026-01-01T00:00:00.000Z' },
          { userId: 'u-dora', username: 'dora', displayName: 'DORA', avatarColor: 'emerald', friendsSince: '2026-01-01T00:00:00.000Z' },
        ]),
      },
      tvmaze: {
        getShowWithEmbeds: vi.fn().mockResolvedValue({
          id: 169, url: 'https://tvmaze.com/shows/169', name: 'Breaking Bad',
          _embedded: { episodes: [{ id: 101, name: 'Pilot', season: 1, number: 1 }, { id: 102, name: 'Cat', season: 1, number: 2 }] },
        }),
      },
      availabilityService: { listForSeries: vi.fn().mockResolvedValue([makeAvailability({})]) },
    });

    const tracking = await service.getSeriesTracking('u-alice', 169);
    expect(tracking.sent[0]).toMatchObject({ progressHidden: false, watchStatus: 'watching', progressPercent: 50, furthestWatchedEpisode: { season: 1, number: 1 } });
    expect(tracking.sent[1]).toMatchObject({ progressHidden: true, watchStatus: null, progressPercent: null, watchedEpisodes: null, totalEpisodes: null, furthestWatchedEpisode: null });
    expect(tracking.received).toHaveLength(1);

    const candidates = await service.getSeriesCandidates('u-alice', 169);
    expect(candidates.candidates[0]).toMatchObject({
      alreadyRecommendedByMe: true, visibleCustomListNames: ['Sci-Fi'],
      matchingStreamings: [{ streamingServiceId: 'svc-viki', name: 'Rakuten Viki', logoUrl: null }],
      audioCompatibility: { status: 'incompatible', severity: 'warning', reason: 'subtitled_only_platform' },
    });
    expect(candidates.candidates[1]).toMatchObject({
      progressHidden: true, watchStatus: null, visibleCustomListNames: [],
      subscriptionsHidden: true, activeSubscriptions: [], matchingStreamings: [],
      audioPreferenceHidden: true, audioPreference: null, audioCompatibility: null,
    });
  });

  it('throws NOT_FOUND when series does not exist in TVmaze', async () => {
    const service = new SeriesShareContextService({
      contextStore: {
        listLatestSentBySeries: vi.fn(), listReceivedBySeries: vi.fn(),
        listFriendContextProfiles: vi.fn(), listFriendsWatchStateForSeries: vi.fn(),
        listFriendsVisibleCustomListsForSeries: vi.fn(), listFriendsActiveSubscriptions: vi.fn(),
      },
      friendshipStore: { listFriends: vi.fn() },
      tvmaze: { getShowWithEmbeds: vi.fn().mockResolvedValue(null) },
      availabilityService: { listForSeries: vi.fn() },
    });
    await expect(service.getSeriesTracking('u-alice', 99999)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(service.getSeriesCandidates('u-alice', 99999)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
