import type {
  BlockedUserItem,
  FriendItem,
  FriendRequestItem,
  ProfileRelationshipSummary,
  StoredFriendRequestRow,
  StoredFriendRow,
  StoredLookupCandidate,
} from '../types/friendship';
import type { ProfileAvatarColor, ProfileVisibility, ResolvedViewerRelationship } from '../types/userProfile';

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function toNullableIso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return toIso(value);
}

function canSeePreviewField(visibility: ProfileVisibility, isFriend: boolean): boolean {
  if (visibility === 'public') return true;
  return visibility === 'friends' && isFriend;
}

export function mapLookupCandidate(row: Record<string, unknown>): StoredLookupCandidate {
  return {
    userId: String(row.user_id),
    username: String(row.username),
    isActive: Boolean(row.is_active),
    displayName: typeof row.display_name === 'string' ? row.display_name : null,
    avatarColor: (row.avatar_color as ProfileAvatarColor | null) ?? 'cyan',
    visibilityDisplayName: (row.visibility_display_name as ProfileVisibility | null) ?? 'public',
    visibilityAvatar: (row.visibility_avatar as ProfileVisibility | null) ?? 'public',
  };
}

export function mapResolvedRelationship(viewerUserId: string, row: Record<string, unknown>): ResolvedViewerRelationship {
  if (row.blocked_by_target !== null && row.blocked_by_target !== undefined) {
    return { kind: 'blocked_by_target', relationship: null };
  }
  const blockedAt = toNullableIso(row.blocked_by_me_at);
  if (blockedAt) {
    return { kind: 'blocked_by_me', relationship: { status: 'blocked_by_me', requestId: null, message: null, createdAt: blockedAt } };
  }
  const friendsSince = toNullableIso(row.friends_since);
  if (friendsSince) {
    return { kind: 'friend', relationship: { status: 'friends', requestId: null, message: null, createdAt: friendsSince } };
  }
  const requestId = typeof row.request_id === 'string' ? row.request_id : null;
  if (requestId) {
    const status = String(row.request_sender_id) === viewerUserId ? 'pending_outgoing' : 'pending_incoming';
    const message = typeof row.request_message === 'string' ? row.request_message : null;
    return { kind: 'authenticated', relationship: { status, requestId, message, createdAt: toNullableIso(row.request_created_at) } };
  }
  const summary: ProfileRelationshipSummary = { status: 'none', requestId: null, message: null, createdAt: null };
  return { kind: 'authenticated', relationship: summary };
}

export function mapFriendItem(row: Record<string, unknown>): FriendItem {
  const mapped: StoredFriendRow = {
    userId: String(row.user_id),
    username: String(row.username),
    displayName: typeof row.display_name === 'string' ? row.display_name : null,
    avatarColor: (row.avatar_color as ProfileAvatarColor | null) ?? 'cyan',
    visibilityDisplayName: (row.visibility_display_name as ProfileVisibility | null) ?? 'public',
    visibilityAvatar: (row.visibility_avatar as ProfileVisibility | null) ?? 'public',
    friendsSince: toIso(row.friends_since),
  };
  return {
    userId: mapped.userId,
    username: mapped.username,
    displayName: canSeePreviewField(mapped.visibilityDisplayName, true) ? mapped.displayName : null,
    avatarColor: canSeePreviewField(mapped.visibilityAvatar, true) ? mapped.avatarColor : null,
    friendsSince: mapped.friendsSince,
  };
}

export function mapFriendRequestItem(row: Record<string, unknown>): FriendRequestItem {
  const mapped: StoredFriendRequestRow = {
    id: String(row.id),
    direction: row.direction === 'sent' ? 'sent' : 'incoming',
    message: typeof row.message === 'string' ? row.message : null,
    createdAt: toIso(row.created_at),
    userId: String(row.user_id),
    username: String(row.username),
    displayName: typeof row.display_name === 'string' ? row.display_name : null,
    avatarColor: (row.avatar_color as ProfileAvatarColor | null) ?? 'cyan',
    visibilityDisplayName: (row.visibility_display_name as ProfileVisibility | null) ?? 'public',
    visibilityAvatar: (row.visibility_avatar as ProfileVisibility | null) ?? 'public',
    friendsSince: '',
  };
  return {
    id: mapped.id,
    direction: mapped.direction,
    user: {
      userId: mapped.userId,
      username: mapped.username,
      displayName: canSeePreviewField(mapped.visibilityDisplayName, false) ? mapped.displayName : null,
      avatarColor: canSeePreviewField(mapped.visibilityAvatar, false) ? mapped.avatarColor : null,
    },
    message: mapped.message,
    createdAt: mapped.createdAt,
  };
}

export function mapBlockedUserItem(row: Record<string, unknown>): BlockedUserItem {
  return {
    userId: String(row.user_id),
    username: String(row.username),
    blockedAt: toIso(row.blocked_at),
  };
}
