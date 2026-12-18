import { logger } from '../config/logger';
import { runWithTvmazeTracker } from '../data/tvmazeCacheContext';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { UserResponseCacheRepository } from '../data/userResponseCacheRepository';
import type { CachedResult } from '../types/cache';
import { AppError } from '../types/error';
import type { ListBadgeSummary } from '../types/list';
import type { Locale } from '../types/locale';
import type { PersonProfile, PersonSeriesCredit } from '../types/person';
import type { TvmazeCastCredit, TvmazeCrewCredit, TvmazeShow } from '../types/tvmaze';
import type { ListMembershipService } from './listMembershipService';
import { type CreditSortInput, extractPremieredYear, sortPersonCredits } from './personCreditSort';

function buildCredit(show: TvmazeShow, role: string, creditType: 'cast' | 'crew'): PersonSeriesCredit {
  return {
    seriesId: show.id, seriesName: show.name,
    imageUrl: show.image?.medium ?? show.image?.original ?? null,
    premieredYear: extractPremieredYear(show.premiered),
    role, creditType, lists: [],
  };
}

function mapCastCredits(credits: TvmazeCastCredit[]): PersonSeriesCredit[] {
  const entries: CreditSortInput[] = [];
  for (const credit of credits) {
    const show = credit._embedded?.show;
    if (show) entries.push({ credit: buildCredit(show, credit._embedded?.character?.name ?? '', 'cast'), premiered: show.premiered });
  }
  return sortPersonCredits(entries);
}

function mapCrewCredits(credits: TvmazeCrewCredit[]): PersonSeriesCredit[] {
  const entries: CreditSortInput[] = [];
  for (const credit of credits) {
    const show = credit._embedded?.show;
    if (show) entries.push({ credit: buildCredit(show, credit.type, 'crew'), premiered: show.premiered });
  }
  return sortPersonCredits(entries);
}

function attachSeriesBadges(credits: PersonSeriesCredit[] | null, map: Map<number, ListBadgeSummary[]>): PersonSeriesCredit[] | null {
  return credits ? credits.map((credit) => ({ ...credit, lists: map.get(credit.seriesId) ?? [] })) : null;
}

export class PersonService {
  private userCache?: UserResponseCacheRepository;
  private userCacheTtlMs = 7 * 24 * 60 * 60 * 1000;

  constructor(private readonly tvmaze: TvmazeClient, private readonly membershipService?: ListMembershipService) {}

  withUserCache(repo: UserResponseCacheRepository, ttlMs: number): this {
    this.userCache = repo;
    this.userCacheTtlMs = ttlMs;
    return this;
  }

  async getPersonProfileWithCache(id: number, locale: Locale = 'en', userId?: string): Promise<CachedResult<PersonProfile>> {
    if (!this.userCache || !userId) {
      const tracked = await runWithTvmazeTracker(() => this.buildProfile(id, locale, userId));
      return { data: tracked.result, cacheStatus: tracked.cacheStatus };
    }
    const key = { userId, personId: id, locale };
    const cached = await this.userCache.getPersonProfile(key);
    if (cached) return { data: cached, cacheStatus: 'HIT-USER' };
    const tracked = await runWithTvmazeTracker(() => this.buildProfile(id, locale, userId));
    if (!tracked.result.partialData) {
      const referencedSeriesIds = [...new Set([...(tracked.result.castCredits ?? []), ...(tracked.result.crewCredits ?? [])].map((c) => c.seriesId))];
      await this.userCache.upsertPersonProfile({ ...key, payload: tracked.result, referencedSeriesIds, ttlMs: this.userCacheTtlMs });
    }
    return { data: tracked.result, cacheStatus: tracked.cacheStatus };
  }

  async getPersonProfile(id: number, locale: Locale = 'en', userId?: string): Promise<PersonProfile> {
    return (await this.getPersonProfileWithCache(id, locale, userId)).data;
  }

  private async buildProfile(id: number, locale: Locale = 'en', userId?: string): Promise<PersonProfile> {
    const person = await this.tvmaze.getPerson(id);
    if (!person) throw new AppError('NOT_FOUND', 'person.notFound');
    const [castResult, crewResult] = await Promise.all([this.safeLoadCastCredits(id), this.safeLoadCrewCredits(id)]);
    const rawCast = castResult.credits ? mapCastCredits(castResult.credits) : null;
    const rawCrew = crewResult.credits ? mapCrewCredits(crewResult.credits) : null;
    const [personBadges, creditBadges] = await this.loadBadges({ personId: id, cast: rawCast, crew: rawCrew, locale, userId });
    return {
      id: person.id, name: person.name,
      imageUrl: person.image?.original ?? person.image?.medium ?? null,
      country: person.country?.name ?? null, birthday: person.birthday ?? null,
      deathday: person.deathday ?? null, gender: person.gender ?? null, tvmazeUrl: person.url,
      lists: personBadges.get(id) ?? [],
      castCredits: attachSeriesBadges(rawCast, creditBadges),
      crewCredits: attachSeriesBadges(rawCrew, creditBadges),
      partialData: castResult.failed || crewResult.failed,
    };
  }

  private async loadBadges(input: {
    personId: number; cast: PersonSeriesCredit[] | null; crew: PersonSeriesCredit[] | null; locale: Locale; userId?: string;
  }): Promise<[Map<number, ListBadgeSummary[]>, Map<number, ListBadgeSummary[]>]> {
    if (!this.membershipService || !input.userId) return [new Map(), new Map()];
    const seriesIds = [...new Set([...(input.cast ?? []), ...(input.crew ?? [])].map((c) => c.seriesId))];
    return Promise.all([
      this.membershipService.getPersonBadgesMap(input.userId, [input.personId]),
      this.membershipService.getSeriesBadgesMap(input.userId, seriesIds, input.locale),
    ]);
  }

  private async safeLoadCastCredits(id: number): Promise<{ credits: TvmazeCastCredit[] | null; failed: boolean }> {
    try {
      return { credits: await this.tvmaze.getPersonCastCredits(id), failed: false };
    } catch (error: unknown) {
      logger.warn('Failed to load person cast credits', { personId: id, error: String(error) });
      return { credits: null, failed: true };
    }
  }

  private async safeLoadCrewCredits(id: number): Promise<{ credits: TvmazeCrewCredit[] | null; failed: boolean }> {
    try {
      return { credits: await this.tvmaze.getPersonCrewCredits(id), failed: false };
    } catch (error: unknown) {
      logger.warn('Failed to load person crew credits', { personId: id, error: String(error) });
      return { credits: null, failed: true };
    }
  }
}
