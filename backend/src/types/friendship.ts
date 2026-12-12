import type { ProfileAvatarColor, ProfileVisibility } from './userProfile';

export type ProfileRelationshipStatus =
  | 'none'
  | 'pending_outgoing'
  | 'pending_incoming'
  | 'friends'
  | 'blocked_by_me';

export type ProfileRelationshipSummary = {
  status: ProfileRelationshipStatus;
  requestId: string | null;
  message: string | null;
  createdAt: string | null;
};

export type FriendUserPreview = {
  userId: string;
  username: string;
  displayName: string | null;
  avatarColor: ProfileAvatarColor | null;
};

export type FriendItem = FriendUserPreview & {
  friendsSince: string;
};

export type FriendRequestItem = {
  id: string;
  direction: 'incoming' | 'sent';
  user: FriendUserPreview;
  message: string | null;
  createdAt: string;
};

export type FriendRequestList = {
  incoming: FriendRequestItem[];
  sent: FriendRequestItem[];
};

export type BlockedUserItem = {
  userId: string;
  username: string;
  blockedAt: string;
};

export type UsernameLookupResult = FriendUserPreview & {
  isSelf: boolean;
  relationship: ProfileRelationshipSummary | null;
};

export type FriendshipSummary = {
  pendingIncomingCount: number;
  friendsCount: number;
};

export type SendFriendRequestInput = {
  targetUserId: string;
  message?: string | null;
};

export type StoredLookupCandidate = {
  userId: string;
  username: string;
  isActive: boolean;
  displayName: string | null;
  avatarColor: ProfileAvatarColor;
  visibilityDisplayName: ProfileVisibility;
  visibilityAvatar: ProfileVisibility;
};

export type StoredFriendRow = {
  userId: string;
  username: string;
  displayName: string | null;
  avatarColor: ProfileAvatarColor;
  visibilityDisplayName: ProfileVisibility;
  visibilityAvatar: ProfileVisibility;
  friendsSince: string;
};

export type StoredFriendRequestRow = StoredFriendRow & {
  id: string;
  direction: 'incoming' | 'sent';
  message: string | null;
  createdAt: string;
};

export type QueryRunner = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
};

export type RelationshipCleanupHook = (
  client: QueryRunner,
  userAId: string,
  userBId: string,
) => Promise<void>;
