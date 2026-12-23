import type { AudioLanguageCode, AudioPreference } from '../types/audioPreference';
import type { FriendContextProfileRecord } from '../types/seriesShareContext';
import type { ProfileAvatarColor, ProfileVisibility } from '../types/userProfile';

export function mapFriendContextProfile(row: Record<string, unknown>): FriendContextProfileRecord {
  return {
    userId: String(row.user_id),
    username: String(row.username),
    displayName: row.display_name === null ? null : String(row.display_name),
    avatarColor: (row.avatar_color === null ? 'cyan' : String(row.avatar_color)) as ProfileAvatarColor,
    audioPreference: row.audio_preference === null ? null : (String(row.audio_preference) as AudioPreference),
    preferredAudioLanguage: row.preferred_audio_language === null ? null : (String(row.preferred_audio_language) as AudioLanguageCode),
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
  };
}
