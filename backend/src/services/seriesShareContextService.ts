import type { FriendshipStore } from '../data/friendshipRepository';
import type { SeriesShareContextStore } from '../data/seriesShareContextRepository';
import type { TvmazeClient } from '../data/tvmazeClient';
import { AppError } from '../types/error';
import type {
  ReceivedSeriesRecommendationSummary, SentSeriesRecommendationItem,
  SeriesRecommendationCandidate, SeriesRecommendationCandidatesResponse,
  SeriesRecommendationTrackingResponse,
} from '../types/seriesShareContext';
import type { SeriesAvailabilityService } from './seriesAvailabilityService';
import { buildCandidate, buildFriendIdentity, buildSentItem } from './seriesShareContextMappers';

export type SeriesShareContextServiceDeps = {
  contextStore: SeriesShareContextStore;
  friendshipStore: Pick<FriendshipStore, 'listFriends'>;
  tvmaze: Pick<TvmazeClient, 'getShowWithEmbeds'>;
  availabilityService: Pick<SeriesAvailabilityService, 'listForSeries'>;
};

export class SeriesShareContextService {
  constructor(private readonly deps: SeriesShareContextServiceDeps) {}

  async getSeriesTracking(viewerUserId: string, seriesId: number): Promise<SeriesRecommendationTrackingResponse> {
    const show = await this.deps.tvmaze.getShowWithEmbeds(seriesId);
    if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
    const episodes = show._embedded?.episodes ?? [];
    const [sentRows, receivedRows] = await Promise.all([
      this.deps.contextStore.listLatestSentBySeries(viewerUserId, seriesId),
      this.deps.contextStore.listReceivedBySeries(viewerUserId, seriesId),
    ]);
    const sentFriendIds = sentRows.map((row) => row.friendUserId);
    const allFriendIds = [...new Set([...sentFriendIds, ...receivedRows.map((row) => row.friendUserId)])];
    const [profiles, watchState] = await Promise.all([
      this.deps.contextStore.listFriendContextProfiles(allFriendIds),
      this.deps.contextStore.listFriendsWatchStateForSeries(sentFriendIds, seriesId),
    ]);
    const sent: SentSeriesRecommendationItem[] = [];
    for (const share of sentRows) {
      const profile = profiles.get(share.friendUserId);
      if (profile) sent.push(buildSentItem({ share, profile, episodes, watchState }));
    }
    const received: ReceivedSeriesRecommendationSummary[] = [];
    for (const share of receivedRows) {
      const profile = profiles.get(share.friendUserId);
      if (profile) {
        received.push({ shareId: share.shareId, sender: buildFriendIdentity(profile), note: share.note, sharedAt: share.sharedAt, isRead: share.isRead });
      }
    }
    return { seriesId, sent, received };
  }

  async getSeriesCandidates(viewerUserId: string, seriesId: number): Promise<SeriesRecommendationCandidatesResponse> {
    const show = await this.deps.tvmaze.getShowWithEmbeds(seriesId);
    if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
    const episodes = show._embedded?.episodes ?? [];
    const [friends, sentRows, availability] = await Promise.all([
      this.deps.friendshipStore.listFriends(viewerUserId),
      this.deps.contextStore.listLatestSentBySeries(viewerUserId, seriesId),
      this.deps.availabilityService.listForSeries({ seriesId }),
    ]);
    const friendIds = friends.map((friend) => friend.userId);
    const [profiles, watchState, visibleLists, subscriptions] = await Promise.all([
      this.deps.contextStore.listFriendContextProfiles(friendIds),
      this.deps.contextStore.listFriendsWatchStateForSeries(friendIds, seriesId),
      this.deps.contextStore.listFriendsVisibleCustomListsForSeries(viewerUserId, friendIds, seriesId),
      this.deps.contextStore.listFriendsActiveSubscriptions(friendIds),
    ]);
    const sentByFriend = new Map(sentRows.map((row) => [row.friendUserId, row]));
    const candidates: SeriesRecommendationCandidate[] = [];
    for (const friend of friends) {
      const profile = profiles.get(friend.userId);
      if (!profile) continue;
      candidates.push(buildCandidate({
        profile, latestSent: sentByFriend.get(friend.userId), episodes, watchState,
        visibleListNames: visibleLists.get(friend.userId) ?? [],
        subscriptions: subscriptions.get(friend.userId) ?? [],
        currentAvailability: availability,
      }));
    }
    return { seriesId, candidates };
  }
}
