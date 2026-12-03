import { describe, expect, it, vi } from 'vitest';
import type { TvmazeClient } from '../data/tvmazeClient';
import { AppError } from '../types/error';
import type { ListBadgeSummary } from '../types/list';
import type { ListMembershipService } from './listMembershipService';
import { CollaborationService } from './collaborationService';

function makePerson(id: number, name: string, countryName: string | null = 'United States') {
  return {
    id,
    name,
    url: `https://www.tvmaze.com/people/${id}`,
    country: countryName ? { name: countryName } : null,
    image: { medium: `https://img/${id}.jpg` },
  };
}

describe('CollaborationService (UT-06, UT-07)', () => {
  it('UT-06: caps suggestions and attaches user-scoped custom_list_people tags', async () => {
    const tvmaze = {
      searchPeople: vi.fn().mockResolvedValue([
        { score: 5, person: makePerson(1, 'Person One') },
        { score: 10, person: makePerson(2, 'Person Two', null) },
        { score: 1, person: makePerson(3, 'Person Three') },
      ]),
    } as unknown as TvmazeClient;
    const badge: ListBadgeSummary = { id: 'p-list-1', name: 'Favorites', icon: 'star', color: 'amber', isSystem: false, systemKey: null };
    const membershipService = {
      getPersonBadgesMap: vi.fn().mockResolvedValue(new Map([[2, [badge]]])),
    } as unknown as ListMembershipService;
    const service = new CollaborationService(tvmaze, membershipService);
    const result = await service.suggestPeople({ query: 'person', limit: 2, userId: 'user-a' });
    expect(result.total).toBe(2);
    expect(result.items).toEqual([
      { id: 2, name: 'Person Two', imageUrl: 'https://img/2.jpg', country: null, tvmazeUrl: 'https://www.tvmaze.com/people/2', lists: [badge] },
      { id: 1, name: 'Person One', imageUrl: 'https://img/1.jpg', country: 'United States', tvmazeUrl: 'https://www.tvmaze.com/people/1', lists: [] },
    ]);
    expect(membershipService.getPersonBadgesMap).toHaveBeenCalledWith('user-a', [2, 1]);
  });

  it('UT-07: degrades gracefully on partial TVmaze failure, rethrows on total failure, and throws 404 for missing person', async () => {
    const show = { id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/s/169', genres: ['Drama'], rating: { average: 9.3 } };
    const tvmaze = {
      getPerson: vi.fn().mockImplementation(async (id: number) => (id === 999 ? null : makePerson(id, `P${id}`))),
      getPersonCastCredits: vi.fn().mockImplementation(async (id: number) => {
        if (id === 2) throw new AppError('UPSTREAM_TIMEOUT', 'upstream.timeout');
        return [{ _embedded: { show, character: { id: 1, name: 'Walter' } } }];
      }),
      getPersonCrewCredits: vi.fn().mockImplementation(async (id: number) => {
        if (id === 2) return [{ type: 'Director', _embedded: { show } }];
        return [];
      }),
    } as unknown as TvmazeClient;
    const membershipService = {
      getSeriesBadgesMap: vi.fn().mockResolvedValue(new Map()),
    } as unknown as ListMembershipService;
    const service = new CollaborationService(tvmaze, membershipService);

    await expect(service.findCollaborations({ personIds: [1, 999], locale: 'en', userId: 'u1' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      messageKey: 'person.notFound',
    });

    const partial = await service.findCollaborations({ personIds: [1, 2], locale: 'en', userId: 'u1' });
    expect(partial.partialData).toBe(true);
    expect(partial.failedPersonIds).toEqual([2]);
    expect(partial.total).toBe(1);
    expect(partial.items[0].contributors).toHaveLength(2);

    const failingTvmaze = {
      getPerson: vi.fn().mockImplementation(async (id: number) => makePerson(id, `P${id}`)),
      getPersonCastCredits: vi.fn().mockRejectedValue(new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable')),
      getPersonCrewCredits: vi.fn().mockRejectedValue(new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable')),
    } as unknown as TvmazeClient;
    await expect(
      new CollaborationService(failingTvmaze, membershipService).findCollaborations({ personIds: [1, 2], locale: 'en', userId: 'u1' }),
    ).rejects.toMatchObject({ code: 'UPSTREAM_UNAVAILABLE' });
  });

  it('UT-03: supports 8 people with bounded concurrency (<= 4) and partialData degradation', async () => {
    const show = { id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/s/169', genres: ['Drama'], rating: { average: 9.3 } };
    let activeRequests = 0;
    let peakRequests = 0;
    const track = async <T>(fn: () => T): Promise<T> => {
      activeRequests += 1;
      peakRequests = Math.max(peakRequests, activeRequests);
      await new Promise((resolve) => setTimeout(resolve, 5));
      activeRequests -= 1;
      return fn();
    };
    const tvmaze = {
      getPerson: vi.fn().mockImplementation((id: number) => track(() => makePerson(id, `P${id}`))),
      getPersonCastCredits: vi.fn().mockImplementation((id: number) =>
        track(() => {
          if (id === 8) throw new AppError('UPSTREAM_TIMEOUT', 'upstream.timeout');
          return [{ _embedded: { show, character: { id, name: `Char ${id}` } } }];
        }),
      ),
      getPersonCrewCredits: vi.fn().mockImplementation(() => track(() => [])),
    } as unknown as TvmazeClient;
    const membershipService = { getSeriesBadgesMap: vi.fn().mockResolvedValue(new Map()) } as unknown as ListMembershipService;
    const res = await new CollaborationService(tvmaze, membershipService).findCollaborations({
      personIds: [1, 2, 3, 4, 5, 6, 7, 8], locale: 'en', userId: 'u1',
    });

    expect(peakRequests).toBeLessThanOrEqual(4);
    expect(res.selectedPeople).toHaveLength(8);
    expect(res.partialData).toBe(true);
    expect(res.failedPersonIds).toEqual([8]);
    expect(res.items[0].matchCount).toBe(7);
  });
});
