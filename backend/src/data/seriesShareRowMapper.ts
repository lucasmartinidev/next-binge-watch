import { canViewField } from '../services/userProfileVisibility';
import type { SeriesShareInboxItem } from '../types/seriesShare';
import type { ProfileAvatarColor, ProfileVisibility } from '../types/userProfile';
import type { WatchStatus } from '../types/watchlist';

function parseGenres(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((g) => String(g));
  if (typeof raw === 'string') {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((g) => String(g)) : [];
  }
  return [];
}

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

export function mapSeriesShareInboxRow(row: Record<string, unknown>): SeriesShareInboxItem {
  const visName = (row.visibility_display_name as ProfileVisibility | null) ?? 'public';
  const visAvatar = (row.visibility_avatar as ProfileVisibility | null) ?? 'public';
  const displayName = typeof row.sender_display_name === 'string' ? row.sender_display_name : null;
  const avatarColor = (row.sender_avatar_color as ProfileAvatarColor | null) ?? 'cyan';
  const viewerStatus = typeof row.viewer_status === 'string' ? (row.viewer_status as WatchStatus) : null;
  return {
    id: String(row.id),
    series: {
      id: Number(row.series_id),
      name: String(row.series_name),
      localizedName: typeof row.series_localized_name === 'string' ? row.series_localized_name : null,
      imageUrl: typeof row.series_image_url === 'string' ? row.series_image_url : null,
      genres: parseGenres(row.series_genres),
      rating: row.series_rating === null || row.series_rating === undefined ? null : Number(row.series_rating),
      tvmazeUrl: String(row.series_tvmaze_url),
    },
    sender: {
      userId: String(row.sender_id),
      username: String(row.sender_username),
      displayName: canViewField(visName, 'friend') ? displayName : null,
      avatarColor: canViewField(visAvatar, 'friend') ? avatarColor : null,
    },
    note: typeof row.note === 'string' ? row.note : null,
    isRead: row.read_at !== null && row.read_at !== undefined,
    sharedAt: toIso(row.shared_at),
    viewerInWatchlist: viewerStatus !== null,
    viewerStatus,
  };
}
