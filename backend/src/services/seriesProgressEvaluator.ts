import type { FriendSeriesProgress, FurthestEpisodeMilestone } from '../types/seriesShareContext';
import type { TvmazeEpisode } from '../types/tvmaze';
import type { WatchStatus } from '../types/watchlist';

function compareMilestone(a: FurthestEpisodeMilestone, b: FurthestEpisodeMilestone): number {
  if (a.season !== b.season) {
    return a.season - b.season;
  }
  return a.number - b.number;
}

function findFurthestEpisode(
  episodes: TvmazeEpisode[],
  watchedIds: Set<number>,
): FurthestEpisodeMilestone | null {
  let furthest: FurthestEpisodeMilestone | null = null;
  for (const episode of episodes) {
    if (!watchedIds.has(episode.id) || episode.number === null) {
      continue;
    }
    const candidate: FurthestEpisodeMilestone = { season: episode.season, number: episode.number };
    if (furthest === null || compareMilestone(candidate, furthest) > 0) {
      furthest = candidate;
    }
  }
  return furthest;
}

export function evaluateFriendSeriesProgress(
  episodes: TvmazeEpisode[],
  watchedIds: Set<number>,
  status: WatchStatus | null,
): FriendSeriesProgress {
  const totalEpisodes = episodes.length;
  const watchedEpisodes = episodes.filter((episode) => watchedIds.has(episode.id)).length;
  const rawPercent = totalEpisodes === 0 ? 0 : Math.round((watchedEpisodes / totalEpisodes) * 100);
  const progressPercent = Math.min(100, status === 'watched' && totalEpisodes > 0 ? 100 : rawPercent);
  const effectiveWatched = status === 'watched' && totalEpisodes > 0 ? totalEpisodes : watchedEpisodes;
  const isPartial = effectiveWatched > 0 && progressPercent < 100 && status !== 'watched';
  return {
    watchStatus: status ?? 'not_in_watchlist',
    watchedEpisodes: effectiveWatched,
    totalEpisodes,
    progressPercent,
    furthestWatchedEpisode: isPartial ? findFurthestEpisode(episodes, watchedIds) : null,
  };
}
