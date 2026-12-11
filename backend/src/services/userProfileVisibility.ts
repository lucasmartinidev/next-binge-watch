import type {
  OwnerUserProfile,
  ProfileSubscriptionItem,
  ProfileVisibility,
  PublicUserProfile,
  StoredUserProfileRecord,
  UserProfileStats,
  ViewerRelationship,
  ViewerRelationshipResolver,
} from '../types/userProfile';

export type ProfileExtras = {
  stats: UserProfileStats | null;
  subscriptions: ProfileSubscriptionItem[] | null;
};

export const DEFAULT_VIEWER_RELATIONSHIP_RESOLVER: ViewerRelationshipResolver = {
  async resolve(viewerUserId: string, targetUserId: string): Promise<ViewerRelationship> {
    return viewerUserId === targetUserId ? 'owner' : 'authenticated';
  },
};

export function canViewField(visibility: ProfileVisibility, relationship: ViewerRelationship): boolean {
  if (relationship === 'owner') return true;
  if (relationship === 'blocked') return false;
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
    memberSince: record.memberSince,
    stats: extras.stats,
    subscriptions: extras.subscriptions,
    visibility: record.visibility,
    updatedAt: record.updatedAt,
  };
}

export function buildPublicProfile(
  record: StoredUserProfileRecord,
  extras: ProfileExtras,
  relationship: Exclude<ViewerRelationship, 'owner' | 'blocked'>,
): PublicUserProfile {
  const { visibility } = record;
  return {
    userId: record.userId,
    username: record.username,
    isOwner: false,
    displayName: canViewField(visibility.displayName, relationship) ? record.displayName : null,
    avatarColor: canViewField(visibility.avatar, relationship) ? record.avatarColor : null,
    bio: canViewField(visibility.bio, relationship) ? record.bio : null,
    country: canViewField(visibility.country, relationship) ? record.country : null,
    memberSince: canViewField(visibility.memberSince, relationship) ? record.memberSince : null,
    stats: canViewField(visibility.stats, relationship) ? extras.stats : null,
    subscriptions: canViewField(visibility.subscriptions, relationship) ? extras.subscriptions : null,
  };
}
