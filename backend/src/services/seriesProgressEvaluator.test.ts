import { describe, expect, it } from 'vitest';
import type { TvmazeEpisode } from '../types/tvmaze';
import { evaluateFriendSeriesProgress } from './seriesProgressEvaluator';

function makeEpisode(id: number, season: number, number: number | null): TvmazeEpisode {
  return { id, name: `Ep ${id}`, season, number };
}

describe('evaluateFriendSeriesProgress (UT-01)', () => {
  it('returns 0% and null milestone when series has zero episodes', () => {
    expect(evaluateFriendSeriesProgress([], new Set(), null)).toEqual({
      watchStatus: 'not_in_watchlist',
      watchedEpisodes: 0,
      totalEpisodes: 0,
      progressPercent: 0,
      furthestWatchedEpisode: null,
    });
  });

  it('computes partial progress and furthest watched milestone accurately', () => {
    const episodes = [
      makeEpisode(1, 1, 1),
      makeEpisode(2, 1, 2),
      makeEpisode(3, 2, 1),
      makeEpisode(4, 2, 4),
      makeEpisode(5, 2, 5),
    ];
    const result = evaluateFriendSeriesProgress(episodes, new Set([1, 4]), 'watching');
    expect(result).toEqual({
      watchStatus: 'watching',
      watchedEpisodes: 2,
      totalEpisodes: 5,
      progressPercent: 40,
      furthestWatchedEpisode: { season: 2, number: 4 },
    });
  });

  it('skips episodes with null number when picking furthest milestone', () => {
    const episodes = [makeEpisode(1, 1, 2), makeEpisode(2, 3, null), makeEpisode(3, 3, 1)];
    const result = evaluateFriendSeriesProgress(episodes, new Set([1, 2]), 'watching');
    expect(result.furthestWatchedEpisode).toEqual({ season: 1, number: 2 });
  });

  it('returns 100% and null milestone when status is watched or all episodes watched', () => {
    const episodes = [makeEpisode(1, 1, 1), makeEpisode(2, 1, 2)];
    expect(evaluateFriendSeriesProgress(episodes, new Set([1]), 'watched')).toEqual({
      watchStatus: 'watched',
      watchedEpisodes: 2,
      totalEpisodes: 2,
      progressPercent: 100,
      furthestWatchedEpisode: null,
    });
    expect(evaluateFriendSeriesProgress(episodes, new Set([1, 2]), 'watching').furthestWatchedEpisode).toBeNull();
  });

  it('returns 0% and null milestone for want_to_watch with zero watched episodes', () => {
    const episodes = [makeEpisode(1, 1, 1), makeEpisode(2, 1, 2)];
    expect(evaluateFriendSeriesProgress(episodes, new Set(), 'want_to_watch')).toEqual({
      watchStatus: 'want_to_watch',
      watchedEpisodes: 0,
      totalEpisodes: 2,
      progressPercent: 0,
      furthestWatchedEpisode: null,
    });
  });
});
