import { describe, expect, it } from 'vitest';
import type { PersonSeriesCredit } from '../types/person';
import { extractPremieredYear, sortPersonCredits, type CreditSortInput } from './personCreditSort';

function makeCredit(seriesId: number, premieredYear: string | null, seriesName = `Series ${seriesId}`): PersonSeriesCredit {
  return {
    seriesId,
    seriesName,
    imageUrl: null,
    premieredYear,
    role: 'Actor',
    creditType: 'cast',
    lists: [],
  };
}

describe('personCreditSort', () => {
  it('UT-01: sorts credits by descending premieredYear without mutating the input array', () => {
    const input: CreditSortInput[] = [
      { credit: makeCredit(1, '2017'), premiered: '2017-04-01' },
      { credit: makeCredit(2, '2026'), premiered: '2026-03-10' },
      { credit: makeCredit(3, '2018'), premiered: '2018-09-12' },
      { credit: makeCredit(4, '2025'), premiered: '2025-11-20' },
      { credit: makeCredit(5, '2026'), premiered: '2026-01-05' },
      { credit: makeCredit(6, '2022'), premiered: '2022-06-15' },
    ];
    const snapshot = [...input];
    const sorted = sortPersonCredits(input);
    expect(sorted.map((item) => item.premieredYear)).toEqual(['2026', '2026', '2025', '2022', '2018', '2017']);
    expect(input).toEqual(snapshot);
  });

  it('UT-02: breaks same-year ties by full premiered date descending and places full dates before year-only entries', () => {
    const sorted = sortPersonCredits([
      { credit: makeCredit(10, '2026'), premiered: '2026' },
      { credit: makeCredit(11, '2026'), premiered: '2026-02-10' },
      { credit: makeCredit(12, '2026'), premiered: '2026-09-15' },
    ]);
    expect(sorted.map((item) => item.seriesId)).toEqual([12, 11, 10]);
  });

  it('UT-03: preserves original relative order when full premiered dates or year-only entries are identical', () => {
    const sorted = sortPersonCredits([
      { credit: makeCredit(21, '2026', 'First Same Date'), premiered: '2026-05-01' },
      { credit: makeCredit(22, '2026', 'Second Same Date'), premiered: '2026-05-01' },
      { credit: makeCredit(23, '2024', 'First Year Only'), premiered: '2024' },
      { credit: makeCredit(24, '2024', 'Second Year Only'), premiered: '2024' },
    ]);
    expect(sorted.map((item) => item.seriesId)).toEqual([21, 22, 23, 24]);
  });

  it('UT-04: places null, empty, and invalid premiered values at the end in original relative order', () => {
    const sorted = sortPersonCredits([
      { credit: makeCredit(31, null), premiered: null },
      { credit: makeCredit(32, '2019'), premiered: '2019-07-01' },
      { credit: makeCredit(33, null), premiered: '' },
      { credit: makeCredit(34, null), premiered: 'TBD' },
      { credit: makeCredit(35, '2024'), premiered: '2024-03-01' },
      { credit: makeCredit(36, null), premiered: '2026-13-45' },
    ]);
    expect(sorted.map((item) => item.seriesId)).toEqual([35, 32, 31, 33, 34, 36]);
  });

  it('UT-05: extractPremieredYear validates YYYY-MM-DD and YYYY and rejects invalid text', () => {
    expect(extractPremieredYear('2026-09-15')).toBe('2026');
    expect(extractPremieredYear(' 2025 ')).toBe('2025');
    expect(extractPremieredYear('2024-02-29')).toBe('2024');
    expect(extractPremieredYear('2025-02-29')).toBeNull();
    expect(extractPremieredYear('2026-02-30')).toBeNull();
    expect(extractPremieredYear('2026-13-01')).toBeNull();
    expect(extractPremieredYear('')).toBeNull();
    expect(extractPremieredYear('   ')).toBeNull();
    expect(extractPremieredYear('TBD')).toBeNull();
    expect(extractPremieredYear(null)).toBeNull();
    expect(extractPremieredYear(undefined)).toBeNull();
  });
});
