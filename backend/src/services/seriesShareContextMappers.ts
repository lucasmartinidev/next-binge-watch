import type { FriendsWatchStateMap, StoredSentSeriesShare } from '../data/seriesShareContextRepository';
import type { SeriesStreamingAvailability } from '../types/seriesAvailability';
import type {
  CandidateStreamingSummary, FriendContextProfileRecord, FriendIdentitySummary,
  SentSeriesRecommendationItem, SeriesRecommendationCandidate,
} from '../types/seriesShareContext';
import type { TvmazeEpisode } from '../types/tvmaze';
import type { ProfileVisibility } from '../types/userProfile';
import { evaluateAudioCompatibility, matchStreamingSubscriptions } from './recommendationCompatibility';
import { evaluateFriendSeriesProgress } from './seriesProgressEvaluator';

function isVisibleToFriend(visibility: ProfileVisibility): boolean {
  return visibility === 'friends' || visibility === 'public';
}

export function buildFriendIdentity(profile: FriendContextProfileRecord): FriendIdentitySummary {
  return {
    userId: profile.userId,
    username: profile.username,
    displayName: isVisibleToFriend(profile.visibility.displayName) ? profile.displayName : null,
    avatarColor: isVisibleToFriend(profile.visibility.avatar) ? profile.avatarColor : null,
  };
}

export type SentItemInput = {
  share: StoredSentSeriesShare;
  profile: FriendContextProfileRecord;
  episodes: TvmazeEpisode[];
  watchState: FriendsWatchStateMap;
};

export function buildSentItem(input: SentItemInput): SentSeriesRecommendationItem {
  const progressVisible = isVisibleToFriend(input.profile.visibility.watchingProgress);
  if (!progressVisible) {
    return {
      shareId: input.share.shareId, recipient: buildFriendIdentity(input.profile),
      note: input.share.note, sharedAt: input.share.sharedAt, progressHidden: true,
      watchStatus: null, watchedEpisodes: null, totalEpisodes: null, progressPercent: null, furthestWatchedEpisode: null,
    };
  }
  const progress = evaluateFriendSeriesProgress(
    input.episodes,
    input.watchState.watchedIds.get(input.profile.userId) ?? new Set(),
    input.watchState.statuses.get(input.profile.userId) ?? null,
  );
  return {
    shareId: input.share.shareId, recipient: buildFriendIdentity(input.profile),
    note: input.share.note, sharedAt: input.share.sharedAt, progressHidden: false,
    ...progress,
  };
}

export type CandidateBuildInput = {
  profile: FriendContextProfileRecord;
  latestSent: StoredSentSeriesShare | undefined;
  episodes: TvmazeEpisode[];
  watchState: FriendsWatchStateMap;
  visibleListNames: string[];
  subscriptions: CandidateStreamingSummary[];
  currentAvailability: SeriesStreamingAvailability[];
};

export function buildCandidate(input: CandidateBuildInput): SeriesRecommendationCandidate {
  const { profile } = input;
  const progressVisible = isVisibleToFriend(profile.visibility.watchingProgress);
  const subsVisible = isVisibleToFriend(profile.visibility.subscriptions);
  const audioVisible = isVisibleToFriend(profile.visibility.audioPreference);
  const progress = progressVisible
    ? evaluateFriendSeriesProgress(
        input.episodes,
        input.watchState.watchedIds.get(profile.userId) ?? new Set(),
        input.watchState.statuses.get(profile.userId) ?? null,
      )
    : null;
  const activeSubscriptions = subsVisible ? input.subscriptions : [];
  const matchingStreamings = subsVisible ? matchStreamingSubscriptions(activeSubscriptions, input.currentAvailability) : [];
  const audioPreference = audioVisible ? profile.audioPreference : null;
  const preferredAudioLanguage = audioVisible ? profile.preferredAudioLanguage : null;
  const audioCompatibility = audioPreference !== null
    ? evaluateAudioCompatibility({ audioPreference, preferredAudioLanguage, matchingStreamings, currentAvailability: input.currentAvailability })
    : null;
  return {
    ...buildFriendIdentity(profile),
    alreadyRecommendedByMe: input.latestSent !== undefined,
    lastRecommendedAt: input.latestSent?.sharedAt ?? null,
    progressHidden: !progressVisible,
    watchStatus: progress && progress.watchStatus !== 'not_in_watchlist' ? progress.watchStatus : null,
    watchedEpisodes: progress ? progress.watchedEpisodes : null,
    totalEpisodes: progress ? progress.totalEpisodes : null,
    progressPercent: progress ? progress.progressPercent : null,
    visibleCustomListNames: progressVisible ? input.visibleListNames : [],
    subscriptionsHidden: !subsVisible,
    activeSubscriptions,
    matchingStreamings,
    audioPreferenceHidden: !audioVisible,
    audioPreference,
    preferredAudioLanguage,
    audioCompatibility,
  };
}
