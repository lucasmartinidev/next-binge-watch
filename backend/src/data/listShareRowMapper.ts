import { getPrimaryListCopy } from '../config/listCatalog';
import { canViewField } from '../services/userProfileVisibility';
import type { FriendUserPreview } from '../types/friendship';
import type { ListColorId, ListEntityType, ListIconId, ListVisibility } from '../types/list';
import type { Locale } from '../types/locale';
import type { ProfileVisibleListItem, SharedPersonListItem, SharedWithMeListItem } from '../types/sharedList';
import type { ProfileAvatarColor, ProfileVisibility, ViewerRelationshipKind } from '../types/userProfile';
import type { WatchStatus } from '../types/watchlist';

export type StoredSharedSeriesRow = {
  seriesId: number;
  name: string;
  localizedName: string | null;
  imageUrl: string | null;
  genres: string[];
  rating: number | null;
  tvmazeUrl: string;
  ownerStatus: WatchStatus;
  ownerWatchedEpisodes: number;
  viewerStatus: WatchStatus | null;
};

function toIso(v: unknown): string {
  return v instanceof Date ? v.toISOString() : String(v);
}

function parseGenres(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((g) => String(g));
  if (typeof raw === 'string') {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((g) => String(g)) : [];
  }
  return [];
}

export function mapRecipientPreview(row: Record<string, unknown>, kind: ViewerRelationshipKind): FriendUserPreview {
  const visName = (row.visibility_display_name as ProfileVisibility | null) ?? 'public';
  const visAvatar = (row.visibility_avatar as ProfileVisibility | null) ?? 'public';
  const displayName = typeof (row.display_name ?? row.owner_display_name) === 'string' ? String(row.display_name ?? row.owner_display_name) : null;
  const avatarColor = ((row.avatar_color ?? row.owner_avatar_color) as ProfileAvatarColor | null) ?? 'cyan';
  return {
    userId: String(row.user_id ?? row.owner_id),
    username: String(row.username ?? row.owner_username),
    displayName: canViewField(visName, kind) ? displayName : null,
    avatarColor: canViewField(visAvatar, kind) ? avatarColor : null,
  };
}

export function mapProfileVisibleList(row: Record<string, unknown>, isOwner: boolean, locale: Locale): ProfileVisibleListItem {
  const isSystem = Boolean(row.is_system);
  const systemKey = row.system_key ? (String(row.system_key) as WatchStatus) : null;
  const localized = isSystem && systemKey ? getPrimaryListCopy(systemKey, locale) : null;
  const base: ProfileVisibleListItem = {
    id: String(row.id),
    isSystem,
    systemKey,
    entityType: String(row.entity_type) as ListEntityType,
    name: localized ? localized.name : String(row.name),
    description: localized ? localized.description : (typeof row.description === 'string' ? row.description : null),
    icon: String(row.icon) as ListIconId,
    color: String(row.color) as ListColorId,
    tags: parseGenres(row.tags),
    itemCount: Number(row.item_count ?? 0),
    updatedAt: toIso(row.updated_at),
  };
  if (isOwner) {
    base.visibility = (row.visibility as ListVisibility | null) ?? 'private';
    base.sharedWithCount = Number(row.shared_with_count ?? 0);
  }
  return base;
}

export function mapSharedWithMeItem(row: Record<string, unknown>, locale: Locale): SharedWithMeListItem {
  const isSystem = Boolean(row.is_system);
  const systemKey = row.system_key ? (String(row.system_key) as WatchStatus) : null;
  const localized = isSystem && systemKey ? getPrimaryListCopy(systemKey, locale) : null;
  return {
    listId: String(row.list_id),
    isSystem,
    systemKey,
    entityType: String(row.entity_type) as ListEntityType,
    name: localized ? localized.name : String(row.name),
    description: localized ? localized.description : (typeof row.description === 'string' ? row.description : null),
    icon: String(row.icon) as ListIconId,
    color: String(row.color) as ListColorId,
    itemCount: Number(row.item_count ?? 0),
    sharedAt: toIso(row.shared_at),
    owner: mapRecipientPreview(row, 'friend'),
  };
}

export function mapSharedSeriesRow(row: Record<string, unknown>): StoredSharedSeriesRow {
  return {
    seriesId: Number(row.series_id),
    name: String(row.name),
    localizedName: typeof row.localized_name === 'string' ? row.localized_name : null,
    imageUrl: typeof row.image_url === 'string' ? row.image_url : null,
    genres: parseGenres(row.genres),
    rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
    tvmazeUrl: String(row.tvmaze_url),
    ownerStatus: String(row.owner_status) as WatchStatus,
    ownerWatchedEpisodes: Number(row.owner_watched_episodes ?? 0),
    viewerStatus: typeof row.viewer_status === 'string' ? (row.viewer_status as WatchStatus) : null,
  };
}

export function mapSharedPersonRow(row: Record<string, unknown>): SharedPersonListItem {
  return {
    personId: Number(row.person_id),
    name: String(row.name),
    imageUrl: typeof row.image_url === 'string' ? row.image_url : null,
    country: typeof row.country === 'string' ? row.country : null,
    tvmazeUrl: String(row.tvmaze_url),
    viewerInCustomLists: Boolean(row.viewer_in_custom_lists),
  };
}
