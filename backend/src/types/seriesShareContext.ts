import type { AudioLanguageCode, AudioPreference } from './audioPreference';
import type { ProfileAvatarColor, ProfileVisibilitySettings } from './userProfile';
import type { WatchStatus } from './watchlist';

export type FurthestEpisodeMilestone = { season: number; number: number };
export type FriendIdentitySummary = {
  userId: string;
  username: string;
  displayName: string | null;
  avatarColor: ProfileAvatarColor | null;
};
export type CandidateStreamingSummary = {
  streamingServiceId: string;
  name: string;
  logoUrl: string | null;
};
export type AudioCompatibilityStatus = 'compatible' | 'incompatible' | 'unknown' | 'neutral';
export type AudioCompatibilitySeverity = 'none' | 'info' | 'warning';
export type AudioCompatibilityReason =
  | 'dubbed_available'
  | 'subtitled_available'
  | 'subtitled_only_platform'
  | 'missing_dubbed_language'
  | 'missing_subtitle_language'
  | 'no_metadata'
  | 'no_preference';
export type AudioCompatibilityEvaluation = {
  status: AudioCompatibilityStatus;
  severity: AudioCompatibilitySeverity;
  reason: AudioCompatibilityReason;
  matchingPlatformNames: string[];
  conflictingPlatformNames: string[];
};
export type FriendSeriesProgress = {
  watchStatus: WatchStatus | 'not_in_watchlist';
  watchedEpisodes: number;
  totalEpisodes: number;
  progressPercent: number;
  furthestWatchedEpisode: FurthestEpisodeMilestone | null;
};
export type SentSeriesRecommendationItem = {
  shareId: string;
  recipient: FriendIdentitySummary;
  note: string | null;
  sharedAt: string;
  progressHidden: boolean;
  watchStatus: WatchStatus | 'not_in_watchlist' | null;
  watchedEpisodes: number | null;
  totalEpisodes: number | null;
  progressPercent: number | null;
  furthestWatchedEpisode: FurthestEpisodeMilestone | null;
};
export type ReceivedSeriesRecommendationSummary = {
  shareId: string;
  sender: FriendIdentitySummary;
  note: string | null;
  sharedAt: string;
  isRead: boolean;
};
export type SeriesRecommendationTrackingResponse = {
  seriesId: number;
  sent: SentSeriesRecommendationItem[];
  received: ReceivedSeriesRecommendationSummary[];
};
export type SeriesRecommendationCandidate = FriendIdentitySummary & {
  alreadyRecommendedByMe: boolean;
  lastRecommendedAt: string | null;
  progressHidden: boolean;
  watchStatus: WatchStatus | null;
  watchedEpisodes: number | null;
  totalEpisodes: number | null;
  progressPercent: number | null;
  visibleCustomListNames: string[];
  subscriptionsHidden: boolean;
  activeSubscriptions: CandidateStreamingSummary[];
  matchingStreamings: CandidateStreamingSummary[];
  audioPreferenceHidden: boolean;
  audioPreference: AudioPreference | null;
  preferredAudioLanguage: AudioLanguageCode | null;
  audioCompatibility: AudioCompatibilityEvaluation | null;
};
export type SeriesRecommendationCandidatesResponse = {
  seriesId: number;
  candidates: SeriesRecommendationCandidate[];
};
export type FriendContextProfileRecord = {
  userId: string;
  username: string;
  displayName: string | null;
  avatarColor: ProfileAvatarColor;
  audioPreference: AudioPreference | null;
  preferredAudioLanguage: AudioLanguageCode | null;
  visibility: ProfileVisibilitySettings;
};
