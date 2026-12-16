import { canViewField } from '../services/userProfileVisibility';
import type {
  FriendCircleColor, FriendCircleMemberPreview, FriendCircleSummary, StoredFriendCircleRow,
} from '../types/friendCircle';
import type { ProfileAvatarColor, ProfileVisibility } from '../types/userProfile';

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

export function mapCircleMemberRow(row: Record<string, unknown>): { circleId: string; preview: FriendCircleMemberPreview } {
  const visName = (row.visibility_display_name as ProfileVisibility | null) ?? 'public';
  const visAvatar = (row.visibility_avatar as ProfileVisibility | null) ?? 'public';
  const displayName = typeof row.display_name === 'string' ? row.display_name : null;
  const avatarColor = (row.avatar_color as ProfileAvatarColor | null) ?? 'cyan';
  return {
    circleId: String(row.circle_id),
    preview: {
      userId: String(row.user_id),
      username: String(row.username),
      displayName: canViewField(visName, 'friend') ? displayName : null,
      avatarColor: canViewField(visAvatar, 'friend') ? avatarColor : null,
    },
  };
}

export function mapStoredCircle(
  row: Record<string, unknown>,
  membersByCircleId: Map<string, FriendCircleMemberPreview[]>,
): StoredFriendCircleRow {
  const id = String(row.id);
  return {
    id,
    userId: String(row.user_id),
    name: String(row.name),
    color: String(row.color) as FriendCircleColor,
    description: typeof row.description === 'string' ? row.description : null,
    members: membersByCircleId.get(id) ?? [],
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export function toFriendCircleSummary(row: StoredFriendCircleRow): FriendCircleSummary {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    description: row.description,
    memberCount: row.members.length,
    memberUserIds: row.members.map((m) => m.userId),
    members: row.members,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
