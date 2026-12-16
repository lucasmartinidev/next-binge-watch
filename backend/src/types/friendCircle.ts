import type { FriendUserPreview } from './friendship';
import type { ProfileAvatarColor, ProfileVisibility } from './userProfile';

export const FRIEND_CIRCLE_COLORS = [
  'cyan',
  'violet',
  'pink',
  'amber',
  'emerald',
  'orange',
  'sky',
  'yellow',
] as const;

export type FriendCircleColor = (typeof FRIEND_CIRCLE_COLORS)[number];
export type FriendCircleMemberPreview = FriendUserPreview;

export type FriendCircleSummary = {
  id: string;
  name: string;
  color: FriendCircleColor;
  description: string | null;
  memberCount: number;
  memberUserIds: string[];
  members: FriendCircleMemberPreview[];
  createdAt: string;
  updatedAt: string;
};

export type CreateFriendCircleInput = {
  name: string;
  color?: FriendCircleColor;
  description?: string | null;
};

export type UpdateFriendCircleInput = {
  name?: string;
  color?: FriendCircleColor;
  description?: string | null;
};

export type SetCircleMembersInput = { friendUserIds: string[] };
export type SetFriendCirclesInput = { circleIds: string[] };

export type StoredCircleMemberRow = {
  circleId: string;
  userId: string;
  username: string;
  displayName: string | null;
  avatarColor: ProfileAvatarColor;
  visibilityDisplayName: ProfileVisibility;
  visibilityAvatar: ProfileVisibility;
};

export type StoredFriendCircleRow = {
  id: string;
  userId: string;
  name: string;
  color: FriendCircleColor;
  description: string | null;
  members: FriendCircleMemberPreview[];
  createdAt: string;
  updatedAt: string;
};

export type CreateStoredCircleInput = { id: string; userId: string; name: string; color: FriendCircleColor; description: string | null };
export type UpdateStoredCirclePatch = { name?: string; color?: FriendCircleColor; description?: string | null };

export type FriendCircleStore = {
  listByOwner(ownerUserId: string): Promise<StoredFriendCircleRow[]>;
  findByIdForOwner(ownerUserId: string, circleId: string): Promise<StoredFriendCircleRow | null>;
  findByLowerName(ownerUserId: string, lowerName: string, excludeCircleId?: string): Promise<boolean>;
  create(input: CreateStoredCircleInput): Promise<StoredFriendCircleRow>;
  update(ownerUserId: string, circleId: string, patch: UpdateStoredCirclePatch): Promise<StoredFriendCircleRow | null>;
  delete(ownerUserId: string, circleId: string): Promise<boolean>;
  replaceCircleMembers(ownerUserId: string, circleId: string, friendUserIds: string[]): Promise<StoredFriendCircleRow | null>;
  replaceFriendCircles(ownerUserId: string, friendUserId: string, circleIds: string[]): Promise<void>;
};
