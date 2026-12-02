import { describe, expect, it } from 'vitest';
import type { CollaborationPersonSummary } from '@/types/collaboration';
import {
  buildCollaborationsHandoffTarget,
  countDistinctSeriesPeople,
  parseInitialPersonIds,
  toCollaborationPersonSummary,
} from './collaborationNavigation';

function makePerson(id: number): CollaborationPersonSummary {
  return { id, name: `Person ${id}`, imageUrl: null, country: 'US', tvmazeUrl: `https://tvmaze.com/people/${id}` };
}

describe('collaborationNavigation (UT-04, UT-05)', () => {
  it('UT-04: parses, deduplicates, ignores invalid tokens, and caps personIds at 8', () => {
    const params = new URLSearchParams('personIds=1,2,2,abc,-5,0,3,4,5,6,7,8,9,10');
    expect(parseInitialPersonIds(params)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('UT-04: supports legacy single personId query param and rejects invalid values', () => {
    expect(parseInitialPersonIds(new URLSearchParams('personId=42'))).toEqual([42]);
    expect(parseInitialPersonIds(new URLSearchParams('personId=abc'))).toEqual([]);
    expect(parseInitialPersonIds(new URLSearchParams(''))).toEqual([]);
  });

  it('UT-04: builds handoff URL and state deduplicated and capped at 8', () => {
    const people = [1, 2, 2, 3, 4, 5, 6, 7, 8, 9].map(makePerson);
    const target = buildCollaborationsHandoffTarget(people);
    expect(target.url).toBe('/collaborations?personIds=1,2,3,4,5,6,7,8');
    expect(target.state.preselectedPeople.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(buildCollaborationsHandoffTarget([]).url).toBe('/collaborations');
  });

  it('UT-05: counts distinct people across Cast and Crew including null crew', () => {
    expect(countDistinctSeriesPeople([], null)).toBe(0);
    expect(
      countDistinctSeriesPeople(
        [
          { personId: 1, name: 'Bryan Cranston', imageUrl: null, characterName: 'Walter' },
          { personId: 2, name: 'Aaron Paul', imageUrl: null, characterName: 'Jesse' },
        ],
        [
          { personId: 1, name: 'Bryan Cranston', imageUrl: null, role: 'Producer' },
          { personId: 3, name: 'Vince Gilligan', imageUrl: null, role: 'Creator' },
          { personId: 3, name: 'Vince Gilligan', imageUrl: null, role: 'Writer' },
        ],
      ),
    ).toBe(3);
  });

  it('normalizes partial person fields into CollaborationPersonSummary', () => {
    expect(toCollaborationPersonSummary({ id: 7, name: 'Anna Gunn', imageUrl: null })).toEqual({
      id: 7,
      name: 'Anna Gunn',
      imageUrl: null,
      country: null,
      tvmazeUrl: '',
    });
  });
});
