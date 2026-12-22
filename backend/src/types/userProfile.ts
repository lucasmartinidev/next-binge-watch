import type { AudioLanguageCode, AudioPreference } from './audioPreference';
import type { ProfileRelationshipSummary } from './friendship';

export type ProfileVisibility = 'private' | 'friends' | 'public';
export type ProfileAvatarColor = 'cyan' | 'violet' | 'pink' | 'amber' | 'emerald' | 'orange' | 'sky' | 'yellow';
export type ProfileVisibilityKey =
  | 'displayName'
  | 'avatar'
  | 'bio'
  | 'country'
  | 'memberSince'
  | 'stats'
  | 'subscriptions'
  | 'audioPreference'
  | 'watchingProgress';
export type ProfileVisibilitySettings = Record<ProfileVisibilityKey, ProfileVisibility>;

export type UserProfileStats = {
  totalSeries: number;
  wantToWatch: number;
  watching: number;
  watched: number;
  watchedEpisodes: number;
};

export type ProfileSubscriptionItem = {
  id: string;
  streamingService: {
    id: string;
    name: string;
    websiteUrl: string;
    logoUrl: string | null;
    isActive: boolean;
  };
};

export type StoredUserProfileRecord = {
  userId: string;
  username: string;
  email: string;
  isActive: boolean;
  memberSince: string;
  displayName: string | null;
  bio: string | null;
  avatarColor: ProfileAvatarColor;
  country: string | null;
  audioPreference: AudioPreference | null;
  preferredAudioLanguage: AudioLanguageCode | null;
  visibility: ProfileVisibilitySettings;
  updatedAt: string;
};

export type OwnerUserProfile = {
  userId: string;
  username: string;
  isOwner: true;
  email: string;
  displayName: string | null;
  avatarColor: ProfileAvatarColor;
  bio: string | null;
  country: string | null;
  audioPreference: AudioPreference | null;
  preferredAudioLanguage: AudioLanguageCode | null;
  memberSince: string;
  stats: UserProfileStats;
  subscriptions: ProfileSubscriptionItem[];
  visibility: ProfileVisibilitySettings;
  updatedAt: string;
};

export type PublicUserProfile = {
  userId: string;
  username: string;
  isOwner: false;
  displayName: string | null;
  avatarColor: ProfileAvatarColor | null;
  bio: string | null;
  country: string | null;
  audioPreference: AudioPreference | null;
  preferredAudioLanguage: AudioLanguageCode | null;
  memberSince: string | null;
  stats: UserProfileStats | null;
  subscriptions: ProfileSubscriptionItem[] | null;
  relationship: ProfileRelationshipSummary;
};

export type UserProfile = OwnerUserProfile | PublicUserProfile;

export type UpdateUserProfileInput = {
  displayName?: string | null;
  bio?: string | null;
  avatarColor?: ProfileAvatarColor;
  country?: string | null;
  audioPreference?: AudioPreference | null;
  preferredAudioLanguage?: AudioLanguageCode | null;
  visibility?: Partial<ProfileVisibilitySettings>;
};

export type StoredUserProfilePatch = UpdateUserProfileInput;
export type ViewerRelationshipKind = 'owner' | 'friend' | 'authenticated' | 'blocked_by_me' | 'blocked_by_target';
export type ResolvedViewerRelationship = { kind: ViewerRelationshipKind; relationship: ProfileRelationshipSummary | null };
export type ViewerRelationshipResolver = { resolve(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship> };
