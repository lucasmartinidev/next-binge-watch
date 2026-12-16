import type { StoredSharedSeriesRow } from '../data/listShareRowMapper';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { SharedSeriesListItem } from '../types/sharedList';

const MAX_PERCENT = 100;

async function fetchTotalEpisodes(tvmaze: Pick<TvmazeClient, 'getShowWithEmbeds'>, seriesId: number): Promise<number | null> {
  try {
    const show = await tvmaze.getShowWithEmbeds(seriesId);
    const episodes = show?._embedded?.episodes;
    return Array.isArray(episodes) ? episodes.length : null;
  } catch {
    return null;
  }
}

export async function projectSharedSeriesItems(
  rows: StoredSharedSeriesRow[],
  tvmaze: Pick<TvmazeClient, 'getShowWithEmbeds'>,
): Promise<SharedSeriesListItem[]> {
  return Promise.all(
    rows.map(async (row) => {
      const ownerTotalEpisodes = await fetchTotalEpisodes(tvmaze, row.seriesId);
      const ownerProgressPercent =
        ownerTotalEpisodes !== null && ownerTotalEpisodes > 0
          ? Math.min(MAX_PERCENT, Math.round((row.ownerWatchedEpisodes / ownerTotalEpisodes) * MAX_PERCENT))
          : null;
      return {
        seriesId: row.seriesId,
        name: row.name,
        localizedName: row.localizedName,
        imageUrl: row.imageUrl,
        genres: row.genres,
        rating: row.rating,
        tvmazeUrl: row.tvmazeUrl,
        ownerStatus: row.ownerStatus,
        ownerWatchedEpisodes: row.ownerWatchedEpisodes,
        ownerTotalEpisodes,
        ownerProgressPercent,
        viewerInWatchlist: row.viewerStatus !== null,
        viewerStatus: row.viewerStatus,
      };
    }),
  );
}
