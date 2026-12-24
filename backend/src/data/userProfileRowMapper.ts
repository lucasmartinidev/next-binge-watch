import type { AudioLanguageCode, AudioPreference } from '../types/audioPreference';
import type {
  ProfileAvatarColor,
  ProfileSubscriptionItem,
  ProfileVisibility,
  StoredUserProfileRecord,
  UserProfileStats,
} from '../types/userProfile';
import { toIsoTimestamp } from './watchlistRowMapper';

export function mapUserProfileRow(row: Record<string, unknown>): StoredUserProfileRecord {
  return {
    userId: String(row.user_id),
    username: String(row.username),
    email: String(row.email),
    isActive: Boolean(row.is_active),
    memberSince: toIsoTimestamp(row.member_since),
    displayName: row.display_name === null ? null : String(row.display_name),
    bio: row.bio === null ? null : String(row.bio),
    avatarColor: String(row.avatar_color) as ProfileAvatarColor,
    country: row.country === null ? null : String(row.country),
    audioPreference: row.audio_preference === null ? null : (String(row.audio_preference) as AudioPreference),
    preferredAudioLanguage:
      row.preferred_audio_language === null ? null : (String(row.preferred_audio_language) as AudioLanguageCode),
    visibility: {
      displayName: String(row.visibility_display_name) as ProfileVisibility,
      avatar: String(row.visibility_avatar) as ProfileVisibility,
      bio: String(row.visibility_bio) as ProfileVisibility,
      country: String(row.visibility_country) as ProfileVisibility,
      memberSince: String(row.visibility_member_since) as ProfileVisibility,
      stats: String(row.visibility_stats) as ProfileVisibility,
      subscriptions: String(row.visibility_subscriptions) as ProfileVisibility,
      audioPreference: String(row.visibility_audio_preference) as ProfileVisibility,
      watchingProgress: String(row.visibility_watching_progress) as ProfileVisibility,
    },
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export function mapWatchingStatsRow(row?: Record<string, unknown>): UserProfileStats {
  return {
    totalSeries: Number(row?.total_series ?? 0),
    wantToWatch: Number(row?.want_to_watch ?? 0),
    watching: Number(row?.watching ?? 0),
    watched: Number(row?.watched ?? 0),
    watchedEpisodes: Number(row?.watched_episodes ?? 0),
  };
}

export function mapProfileSubscriptionRow(row: Record<string, unknown>): ProfileSubscriptionItem {
  return {
    id: String(row.id),
    streamingService: {
      id: String(row.service_id),
      name: String(row.service_name),
      websiteUrl: String(row.service_website_url),
      logoUrl: row.service_logo_url === null ? null : String(row.service_logo_url),
      isActive: Boolean(row.service_is_active),
    },
  };
}
