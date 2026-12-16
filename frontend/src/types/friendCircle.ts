import type { FriendUserPreview } from './friendship';

export type FriendCircleColor =
  | 'cyan'
  | 'violet'
  | 'pink'
  | 'amber'
  | 'emerald'
  | 'orange'
  | 'sky'
  | 'yellow';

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
