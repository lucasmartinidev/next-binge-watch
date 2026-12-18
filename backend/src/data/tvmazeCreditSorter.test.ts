import { describe, expect, it } from 'vitest';
import type { TvmazeCastCredit, TvmazeCrewCredit } from '../types/tvmaze';
import { sortTvmazeCastCredits, sortTvmazeCrewCredits } from './tvmazeCreditSorter';

function makeCast(id: number, premiered?: string | null): TvmazeCastCredit {
  return {
    _embedded: {
      show: { id, name: `Show ${id}`, premiered, url: `https://tvmaze.com/shows/${id}` },
      character: { id, name: `Char ${id}` },
    },
  };
}

function makeCrew(id: number, premiered?: string | null): TvmazeCrewCredit {
  return {
    type: 'Creator',
    _embedded: {
      show: { id, name: `Show ${id}`, premiered, url: `https://tvmaze.com/shows/${id}` },
    },
  };
}

describe('tvmazeCreditSorter (UT-02)', () => {
  it('UT-02: sorts cast credits newest-premiere-first while preserving _embedded fields without mutating input', () => {
    const input = [
      makeCast(1, null),
      makeCast(2, '2020'),
      makeCast(3, '2020-05-01'),
      makeCast(4, '2024-02-10'),
      makeCast(5, '2024-02-30'),
      makeCast(6, '2020-09-15'),
    ];
    const sorted = sortTvmazeCastCredits(input);
    expect(sorted.map((item) => item._embedded?.show?.id)).toEqual([4, 6, 3, 2, 1, 5]);
    expect(sorted[0]._embedded?.character?.name).toBe('Char 4');
    expect(input[0]._embedded?.show?.id).toBe(1);
  });

  it('UT-02: sorts crew credits newest-premiere-first preserving type and _embedded.show', () => {
    const input = [makeCrew(10, '2015-01-01'), makeCrew(20, '2023-07-12'), makeCrew(30, undefined)];
    const sorted = sortTvmazeCrewCredits(input);
    expect(sorted.map((item) => item._embedded?.show?.id)).toEqual([20, 10, 30]);
    expect(sorted[0].type).toBe('Creator');
  });
});
