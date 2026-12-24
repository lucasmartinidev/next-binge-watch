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
    userId: profile.userId, username: profile.username,
    displayName: isVisibleToFriend(profile.visibility.displayName) ? profile.displayName : null,
    avatarColor: isVisibleToFriend(profile.visibility.avatar) ? profile.avatarColor : null,
  };
}

export type SentItemInput = {
  share: StoredSentSeriesShare; profile: FriendContextProfileRecord;
  episodes: TvmazeEpisode[]; watchState: FriendsWatchStateMap;
};

export function buildSentItem(input: SentItemInput): SentSeriesRecommendationItem {
  if (!isVisibleToFriend(input.profile.visibility.watchingProgress)) {
    return {
      shareId: input.share.shareId, recipient: buildFriendIdentity(input.profile),
      note: input.share.note, sharedAt: input.share.sharedAt, progressHidden: true,
      watchStatus: null, watchedEpisodes: null, totalEpisodes: null, progressPercent: null, furthestWatchedEpisode: null,
    };
  }
  const progress = evaluateFriendSeriesProgress(
    input.episodes, input.watchState.watchedIds.get(input.profile.userId) ?? new Set(),
    input.watchState.statuses.get(input.profile.userId) ?? null,
  );
  return {
    shareId: input.share.shareId, recipient: buildFriendIdentity(input.profile),
    note: input.share.note, sharedAt: input.share.sharedAt, progressHidden: false, ...progress,
  };
}

export type CandidateBuildInput = {
  profile: FriendContextProfileRecord; latestSent: StoredSentSeriesShare | undefined;
  episodes: TvmazeEpisode[]; watchState: FriendsWatchStateMap; visibleListNames: string[];
  subscriptions: CandidateStreamingSummary[]; currentAvailability: SeriesStreamingAvailability[];
};

function resolveAudioFields(
  profile: FriendContextProfileRecord,
  matchingStreamings: CandidateStreamingSummary[],
  currentAvailability: SeriesStreamingAvailability[],
) {
  const visible = isVisibleToFriend(profile.visibility.audioPreference);
  const audioPreference = visible ? profile.audioPreference : null;
  const preferredAudioLanguage = visible ? profile.preferredAudioLanguage : null;
  const audioCompatibility = audioPreference !== null
    ? evaluateAudioCompatibility({ audioPreference, preferredAudioLanguage, matchingStreamings, currentAvailability })
    : null;
  return { audioPreferenceHidden: !visible, audioPreference, preferredAudioLanguage, audioCompatibility };
}

export function buildCandidate(input: CandidateBuildInput): SeriesRecommendationCandidate {
  const { profile } = input;
  const progressVisible = isVisibleToFriend(profile.visibility.watchingProgress);
  const subsVisible = isVisibleToFriend(profile.visibility.subscriptions);
  const progress = progressVisible
    ? evaluateFriendSeriesProgress(
        input.episodes, input.watchState.watchedIds.get(profile.userId) ?? new Set(),
        input.watchState.statuses.get(profile.userId) ?? null,
      )
    : null;
  const activeSubscriptions = subsVisible ? input.subscriptions : [];
  const matchingStreamings = subsVisible ? matchStreamingSubscriptions(activeSubscriptions, input.currentAvailability) : [];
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
    subscriptionsHidden: !subsVisible, activeSubscriptions, matchingStreamings,
    ...resolveAudioFields(profile, matchingStreamings, input.currentAvailability),
  };
}