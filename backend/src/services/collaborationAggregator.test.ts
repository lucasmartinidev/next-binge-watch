import { describe, expect, it } from 'vitest';
import type { CollaborationPersonSummary, PersonCreditsBundle } from '../types/collaboration';
import type { TvmazeShow } from '../types/tvmaze';
import { aggregateCollaborations } from './collaborationAggregator';

function makePerson(id: number, name: string): CollaborationPersonSummary {
  return { id, name, imageUrl: null, country: 'United States', tvmazeUrl: `https://www.tvmaze.com/people/${id}` };
}

function makeShow(id: number, name: string, rating: number | null, premiered = '2008-01-20'): TvmazeShow {
  return {
    id,
    name,
    url: `https://www.tvmaze.com/shows/${id}`,
    premiered,
    rating: rating !== null ? { average: rating } : null,
    genres: ['Drama'],
    image: { medium: `https://img/${id}.jpg` },
  };
}

describe('collaborationAggregator (UT-03, UT-04, UT-05)', () => {
  it('UT-03: computes full and partial matches across cast and crew and deduplicates identical credits', () => {
    const p1 = makePerson(1, 'Bryan Cranston');
    const p2 = makePerson(2, 'Aaron Paul');
    const p3 = makePerson(3, 'Vince Gilligan');
    const breakingBad = makeShow(169, 'Breaking Bad', 9.3);
    const betterCallSaul = makeShow(618, 'Better Call Saul', 8.8);
    const soloShow = makeShow(999, 'Malcolm', 8.0);
    const credits = new Map<number, PersonCreditsBundle>([
      [1, {
        castCredits: [
          { _embedded: { show: breakingBad, character: { id: 1, name: 'Walter White' } } },
          { _embedded: { show: breakingBad, character: { id: 1, name: 'walter white' } } },
          { _embedded: { show: soloShow, character: { id: 2, name: 'Hal' } } },
        ],
        crewCredits: [{ type: 'Producer', _embedded: { show: breakingBad } }],
      }],
      [2, {
        castCredits: [
          { _embedded: { show: breakingBad, character: { id: 3, name: 'Jesse Pinkman' } } },
          { _embedded: { show: betterCallSaul, character: { id: 3, name: 'Jesse Pinkman' } } },
        ],
        crewCredits: [],
      }],
      [3, {
        castCredits: [],
        crewCredits: [
          { type: 'Creator', _embedded: { show: breakingBad } },
          { type: 'Creator', _embedded: { show: betterCallSaul } },
        ],
      }],
    ]);
    const results = aggregateCollaborations({ selectedPeople: [p1, p2, p3], creditsByPersonId: credits });
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ seriesId: 169, matchCount: 3, totalSelected: 3, isFullMatch: true });
    expect(results[0].contributors).toEqual([
      { personId: 1, personName: 'Bryan Cranston', imageUrl: null, credits: [{ creditType: 'cast', role: 'Walter White' }, { creditType: 'crew', role: 'Producer' }] },
      { personId: 2, personName: 'Aaron Paul', imageUrl: null, credits: [{ creditType: 'cast', role: 'Jesse Pinkman' }] },
      { personId: 3, personName: 'Vince Gilligan', imageUrl: null, credits: [{ creditType: 'crew', role: 'Creator' }] },
    ]);
    expect(results[1]).toMatchObject({ seriesId: 618, matchCount: 2, totalSelected: 3, isFullMatch: false });
  });

  it('UT-04: sorts by matchCount desc, rating desc (null last), seriesName asc, seriesId asc', () => {
    const p1 = makePerson(1, 'Person One');
    const p2 = makePerson(2, 'Person Two');
    const showA = makeShow(10, 'Alpha', null);
    const showB = makeShow(20, 'Beta', 8.5);
    const showC = makeShow(30, 'Gamma', 8.5);
    const showD = makeShow(40, 'Delta', 9.1);
    const makeCast = (show: TvmazeShow) => ({ _embedded: { show, character: { id: 1, name: 'Role' } } });
    const bundle = { castCredits: [makeCast(showA), makeCast(showB), makeCast(showC), makeCast(showD)], crewCredits: [] };
    const results = aggregateCollaborations({
      selectedPeople: [p1, p2],
      creditsByPersonId: new Map([[1, bundle], [2, bundle]]),
    });
    expect(results.map((r) => r.seriesId)).toEqual([40, 20, 30, 10]);
  });

  it('UT-05: returns empty list when selected people share no series', () => {
    const p1 = makePerson(1, 'Person One');
    const p2 = makePerson(2, 'Person Two');
    const results = aggregateCollaborations({
      selectedPeople: [p1, p2],
      creditsByPersonId: new Map([
        [1, { castCredits: [{ _embedded: { show: makeShow(1, 'Show 1', 8) } }], crewCredits: [] }],
        [2, { castCredits: [{ _embedded: { show: makeShow(2, 'Show 2', 8) } }], crewCredits: [] }],
      ]),
    });
    expect(results).toEqual([]);
  });
});
