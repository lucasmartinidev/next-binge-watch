import type { ProfileRelationshipSummary } from '../types/friendship';
import type {
  OwnerUserProfile, ProfileSubscriptionItem, ProfileVisibility, PublicUserProfile,
  ResolvedViewerRelationship, StoredUserProfileRecord, UserProfileStats, ViewerRelationshipKind, ViewerRelationshipResolver,
} from '../types/userProfile';

export type ProfileExtras = { stats: UserProfileStats | null; subscriptions: ProfileSubscriptionItem[] | null };

export const DEFAULT_RELATIONSHIP_SUMMARY: ProfileRelationshipSummary = {
  status: 'none', requestId: null, message: null, createdAt: null,
};

export const DEFAULT_VIEWER_RELATIONSHIP_RESOLVER: ViewerRelationshipResolver = {
  async resolve(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship> {
    if (viewerUserId === targetUserId) return { kind: 'owner', relationship: null };
    return { kind: 'authenticated', relationship: DEFAULT_RELATIONSHIP_SUMMARY };
  },
};

export function canViewField(visibility: ProfileVisibility, relationship: ViewerRelationshipKind): boolean {
  if (relationship === 'owner') return true;
  if (relationship === 'blocked_by_me' || relationship === 'blocked_by_target') return false;
  if (visibility === 'public') return true;
  return visibility === 'friends' && relationship === 'friend';
}

export function buildOwnerProfile(
  record: StoredUserProfileRecord,
  extras: { stats: UserProfileStats; subscriptions: ProfileSubscriptionItem[] },
): OwnerUserProfile {
  return {
    userId: record.userId,
    username: record.username,
    isOwner: true,
    email: record.email,
    displayName: record.displayName,
    avatarColor: record.avatarColor,
    bio: record.bio,
    country: record.country,
    audioPreference: record.audioPreference,
    preferredAudioLanguage: record.preferredAudioLanguage,
    memberSince: record.memberSince,
    stats: extras.stats,
    subscriptions: extras.subscriptions,
    visibility: record.visibility,
    updatedAt: record.updatedAt,
  };
}

export function buildBlockedPublicProfile(
  record: StoredUserProfileRecord,
  relationship: ProfileRelationshipSummary,
): PublicUserProfile {
  return {
    userId: record.userId,
    username: record.username,
    isOwner: false,
    displayName: null,
    avatarColor: null,
    bio: null,
    country: null,
    audioPreference: null,
    preferredAudioLanguage: null,
    memberSince: null,
    stats: null,
    subscriptions: null,
    relationship,
  };
}

export function buildPublicProfile(
  record: StoredUserProfileRecord,
  extras: ProfileExtras,
  resolved: { kind: 'friend' | 'authenticated'; relationship: ProfileRelationshipSummary },
): PublicUserProfile {
  const { visibility } = record;
  const showAudio = canViewField(visibility.audioPreference, resolved.kind);
  return {
    userId: record.userId,
    username: record.username,
    isOwner: false,
    displayName: canViewField(visibility.displayName, resolved.kind) ? record.displayName : null,
    avatarColor: canViewField(visibility.avatar, resolved.kind) ? record.avatarColor : null,
    bio: canViewField(visibility.bio, resolved.kind) ? record.bio : null,
    country: canViewField(visibility.country, resolved.kind) ? record.country : null,
    audioPreference: showAudio ? record.audioPreference : null,
    preferredAudioLanguage: showAudio ? record.preferredAudioLanguage : null,
    memberSince: canViewField(visibility.memberSince, resolved.kind) ? record.memberSince : null,
    stats: canViewField(visibility.stats, resolved.kind) ? extras.stats : null,
    subscriptions: canViewField(visibility.subscriptions, resolved.kind) ? extras.subscriptions : null,
    relationship: resolved.relationship,
  };
}
