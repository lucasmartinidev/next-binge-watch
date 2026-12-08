import type { TvmazeClient } from '../data/tvmazeClient';
import type { WatchedEpisodeRepository } from '../data/watchedEpisodeRepository';
import type { StoredWatchlistRow } from '../data/watchlistRepository';
import type { ListBadgeSummary } from '../types/list';
import type { Locale } from '../types/locale';
import type { SeriesWatchStreaming } from '../types/watchStreaming';
import type { WatchlistItem } from '../types/watchlist';
import type { ListMembershipService } from './listMembershipService';
import { findNextEpisode, mapWatchlistItem } from './watchlistMapper';
import type { WatchStreamingService } from './watchStreamingService';

export type HydrateWatchlistDeps = {
  tvmaze: TvmazeClient;
  watchedEpisodeRepo: WatchedEpisodeRepository;
  membershipService?: ListMembershipService;
  watchStreamingService?: WatchStreamingService;
};

export async function safeLoadNextEpisode(
  deps: Pick<HydrateWatchlistDeps, 'tvmaze' | 'watchedEpisodeRepo'>,
  userId: string,
  seriesId: number,
) {
  try {
    const [show, watchedRows] = await Promise.all([
      deps.tvmaze.getShowWithEmbeds(seriesId),
      deps.watchedEpisodeRepo.listBySeriesId(userId, seriesId),
    ]);
    return show ? findNextEpisode(show._embedded?.episodes ?? [], new Set(watchedRows.map((r) => r.episodeId))) : null;
  } catch {
    return null;
  }
}

export async function hydrateWatchlistRows(
  deps: HydrateWatchlistDeps,
  rows: StoredWatchlistRow[],
  input: { userId: string; locale: Locale; counts: Map<number, number> },
): Promise<WatchlistItem[]> {
  const seriesIds = rows.map((row) => row.seriesId);
  const [badgesMap, streamingsMap] = await Promise.all([
    deps.membershipService ? deps.membershipService.getSeriesBadgesMap(input.userId, seriesIds, input.locale) : Promise.resolve(new Map<number, ListBadgeSummary[]>()),
    deps.watchStreamingService ? deps.watchStreamingService.getSeriesWatchStreamingsMap(input.userId, seriesIds) : Promise.resolve(new Map<number, SeriesWatchStreaming[]>()),
  ]);
  return Promise.all(
    rows.map(async (row) => {
      const watchedEpisodes = input.counts.get(row.seriesId) ?? 0;
      const nextEpisode = row.status === 'watching' ? await safeLoadNextEpisode(deps, input.userId, row.seriesId) : null;
      return mapWatchlistItem({
        row,
        watchedEpisodes,
        locale: input.locale,
        nextEpisode,
        lists: badgesMap.get(row.seriesId),
        watchStreamings: streamingsMap.get(row.seriesId),
      });
    }),
  );
}
