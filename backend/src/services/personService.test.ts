import { describe, expect, it, vi } from 'vitest';
import type { TvmazeClient } from '../data/tvmazeClient';
import { createInMemoryListRepositories } from './inMemoryListRepositories';
import { ListMembershipService } from './listMembershipService';
import { PersonService } from './personService';

const USER_A = '11111111-1111-1111-1111-111111111111';

describe('PersonService (UT-05)', () => {
  const samplePerson = {
    id: 14229, url: 'https://www.tvmaze.com/people/14229/bryan-cranston', name: 'Bryan Cranston',
    country: { name: 'United States' }, birthday: '1956-03-07', deathday: null, gender: 'Male',
    image: { original: 'https://img.example/bc.jpg' },
  };

  it('separates cast and crew credits and degrades gracefully if crewcredits fail', async () => {
    const tvmaze = {
      getPerson: vi.fn().mockResolvedValue(samplePerson),
      getPersonCastCredits: vi.fn().mockResolvedValue([
        { _embedded: { show: { id: 169, name: 'Breaking Bad', premiered: '2008-01-20', url: 'https://tvmaze.com/s/169' }, character: { id: 1, name: 'Walter White' } } },
      ]),
      getPersonCrewCredits: vi.fn().mockRejectedValue(new Error('crew timeout')),
    } as unknown as TvmazeClient;
    const service = new PersonService(tvmaze);
    const profile = await service.getPersonProfile(14229);
    expect(profile.castCredits).toHaveLength(1);
    expect(profile.crewCredits).toBeNull();
    expect(profile.partialData).toBe(true);
  });

  it('throws NOT_FOUND when person does not exist', async () => {
    const tvmaze = { getPerson: vi.fn().mockResolvedValue(null) } as unknown as TvmazeClient;
    const service = new PersonService(tvmaze);
    await expect(service.getPersonProfile(999999)).rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
  });

  it('hydrates person lists and credit series badges only when userId is provided (UT-04)', async () => {
    const tvmaze = {
      getPerson: vi.fn().mockResolvedValue(samplePerson),
      getPersonCastCredits: vi.fn().mockResolvedValue([
        { _embedded: { show: { id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/s/169' }, character: { id: 1, name: 'Walter' } } },
      ]),
      getPersonCrewCredits: vi.fn().mockResolvedValue([]),
    } as unknown as TvmazeClient;
    const watchlistRepo = {
      listAll: vi.fn().mockResolvedValue([]),
      findBySeriesId: vi.fn().mockResolvedValue({ seriesId: 169, status: 'watched' }),
    } as never;
    const { userListRepo, membershipRepo } = createInMemoryListRepositories(watchlistRepo);
    const membershipService = new ListMembershipService({
      userListRepo, membershipRepo, watchlistRepo,
      watchedEpisodeRepo: { listBySeriesId: vi.fn().mockResolvedValue([]) } as never, tvmaze,
    });
    const service = new PersonService(tvmaze, membershipService);
    const anonProfile = await service.getPersonProfile(14229, 'pt-BR');
    expect(anonProfile.castCredits?.[0].lists).toEqual([]);
    const authProfile = await service.getPersonProfile(14229, 'pt-BR', USER_A);
    expect(authProfile.lists).toEqual([]);
    expect(authProfile.castCredits?.[0].lists[0]).toMatchObject({ systemKey: 'watched', name: 'Assistida' });
  });

  it('sorts both castCredits and crewCredits by descending premiere recency with tie-breaking and undated last (UT-06)', async () => {
    const tvmaze = {
      getPerson: vi.fn().mockResolvedValue(samplePerson),
      getPersonCastCredits: vi.fn().mockResolvedValue([
        { _embedded: { show: { id: 1, name: 'Older 2017', premiered: '2017-05-01', url: 'u1' }, character: { id: 1, name: 'A' } } },
        { _embedded: { show: { id: 2, name: 'Undated', premiered: null, url: 'u2' }, character: { id: 2, name: 'B' } } },
        { _embedded: { show: { id: 3, name: 'Early 2026', premiered: '2026-02-10', url: 'u3' }, character: { id: 3, name: 'C' } } },
        { _embedded: { show: { id: 4, name: 'Late 2026', premiered: '2026-09-15', url: 'u4' }, character: { id: 4, name: 'D' } } },
        { _embedded: { show: { id: 5, name: 'Mid 2022', premiered: '2022-03-01', url: 'u5' }, character: { id: 5, name: 'E' } } },
      ]),
      getPersonCrewCredits: vi.fn().mockResolvedValue([
        { type: 'Producer', _embedded: { show: { id: 11, name: 'Crew 2018', premiered: '2018-01-01', url: 'u11' } } },
        { type: 'Creator', _embedded: { show: { id: 12, name: 'Crew Undated', premiered: 'TBD', url: 'u12' } } },
        { type: 'Director', _embedded: { show: { id: 13, name: 'Crew 2025', premiered: '2025-11-11', url: 'u13' } } },
      ]),
    } as unknown as TvmazeClient;
    const service = new PersonService(tvmaze);
    const profile = await service.getPersonProfile(14229);
    expect(profile.castCredits?.map((c) => [c.seriesId, c.premieredYear])).toEqual([
      [4, '2026'], [3, '2026'], [5, '2022'], [1, '2017'], [2, null],
    ]);
    expect(profile.crewCredits?.map((c) => [c.seriesId, c.premieredYear])).toEqual([
      [13, '2025'], [11, '2018'], [12, null],
    ]);
  });

  it('preserves sorted surviving credits and partialData when cast credits fail upstream (UT-07)', async () => {
    const tvmaze = {
      getPerson: vi.fn().mockResolvedValue(samplePerson),
      getPersonCastCredits: vi.fn().mockRejectedValue(new Error('cast timeout')),
      getPersonCrewCredits: vi.fn().mockResolvedValue([
        { type: 'Writer', _embedded: { show: { id: 21, name: 'Old Crew', premiered: '2015-04-02', url: 'u21' } } },
        { type: 'Producer', _embedded: { show: { id: 22, name: 'New Crew', premiered: '2025-08-19', url: 'u22' } } },
      ]),
    } as unknown as TvmazeClient;
    const service = new PersonService(tvmaze);
    const profile = await service.getPersonProfile(14229);
    expect(profile.castCredits).toBeNull();
    expect(profile.partialData).toBe(true);
    expect(profile.crewCredits?.map((c) => c.seriesId)).toEqual([22, 21]);
  });

  it('retains accurate watchlist badges on sorted cast and crew credits (UT-08)', async () => {
    const tvmaze = {
      getPerson: vi.fn().mockResolvedValue(samplePerson),
      getPersonCastCredits: vi.fn().mockResolvedValue([
        { _embedded: { show: { id: 100, name: 'Old Show', premiered: '2010-01-01', url: 'u100' }, character: { id: 1, name: 'A' } } },
        { _embedded: { show: { id: 169, name: 'New Show', premiered: '2025-06-01', url: 'u169' }, character: { id: 2, name: 'B' } } },
      ]),
      getPersonCrewCredits: vi.fn().mockResolvedValue([
        { type: 'Creator', _embedded: { show: { id: 200, name: 'Crew Old', premiered: '2012-01-01', url: 'u200' } } },
        { type: 'Producer', _embedded: { show: { id: 169, name: 'Crew New', premiered: '2025-06-01', url: 'u169' } } },
      ]),
    } as unknown as TvmazeClient;
    const watchlistRepo = {
      listAll: vi.fn().mockResolvedValue([]),
      findBySeriesId: vi.fn().mockImplementation(async (_userId: string, seriesId: number) => (
        seriesId === 169 ? { seriesId: 169, status: 'watched' } : null
      )),
    } as never;
    const { userListRepo, membershipRepo } = createInMemoryListRepositories(watchlistRepo);
    const membershipService = new ListMembershipService({
      userListRepo, membershipRepo, watchlistRepo,
      watchedEpisodeRepo: { listBySeriesId: vi.fn().mockResolvedValue([]) } as never, tvmaze,
    });
    const service = new PersonService(tvmaze, membershipService);
    const profile = await service.getPersonProfile(14229, 'en', USER_A);
    expect(profile.castCredits?.map((c) => c.seriesId)).toEqual([169, 100]);
    expect(profile.castCredits?.[0].lists[0]).toMatchObject({ systemKey: 'watched', name: 'Watched' });
    expect(profile.castCredits?.[1].lists).toEqual([]);
    expect(profile.crewCredits?.map((c) => c.seriesId)).toEqual([169, 200]);
    expect(profile.crewCredits?.[0].lists[0]).toMatchObject({ systemKey: 'watched', name: 'Watched' });
    expect(profile.crewCredits?.[1].lists).toEqual([]);
  });
});
