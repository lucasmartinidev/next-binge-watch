import { describe, expect, it } from 'vitest';
import type { SeriesProfile } from '../types/series';
import type { TvmazeShow } from '../types/tvmaze';
import { collectProfilePersonIds, collectSeriesPersonIds } from './seriesPersonIds';

describe('seriesPersonIds', () => {
  it('deduplicates person IDs across cast and crew and handles missing embeds or null crew', () => {
    const emptyShow = { id: 1, name: 'Empty', url: 'https://tvmaze.com/shows/1' } as TvmazeShow;
    expect(collectSeriesPersonIds(emptyShow, null)).toEqual([]);

    const showWithCast = {
      ...emptyShow,
      _embedded: {
        cast: [
          { person: { id: 10, name: 'A', url: '' }, character: { id: 1, name: 'C1' } },
          { person: { id: 20, name: 'B', url: '' }, character: { id: 2, name: 'C2' } },
        ],
      },
    } as TvmazeShow;
    expect(
      collectSeriesPersonIds(showWithCast, [
        { type: 'Creator', person: { id: 10, name: 'A', url: '' } },
        { type: 'Writer', person: { id: 30, name: 'C', url: '' } },
      ]),
    ).toEqual([10, 20, 30]);

    const profileWithNullCrew = {
      cast: [{ personId: 10, name: 'A', imageUrl: null, characterName: 'C1', lists: [] }],
      crew: null,
    } as unknown as SeriesProfile;
    expect(collectProfilePersonIds(profileWithNullCrew)).toEqual([10]);
  });
});
