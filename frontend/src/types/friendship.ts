import type { ProfileAvatarColor } from './userProfile';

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
