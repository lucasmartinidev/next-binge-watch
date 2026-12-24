import { logger } from '../config/logger';
import { loadTimezoneConfig } from '../config/timezoneConfig';
import { runWithTvmazeTracker } from '../data/tvmazeCacheContext';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { UserResponseCacheRepository } from '../data/userResponseCacheRepository';
import type { WatchedEpisodeRepository } from '../data/watchedEpisodeRepository';
import type { WatchlistRepository } from '../data/watchlistRepository';
import { DEFAULT_USER_CACHE_TTL_MS, type CachedResult } from '../types/cache';
import { AppError } from '../types/error';
import type { Locale } from '../types/locale';
import type { SeriesProfile } from '../types/series';
import type { AvailabilityViewer } from '../types/seriesAvailability';
import type { TvmazeAka, TvmazeCrewMember } from '../types/tvmaze';
import { resolveLocalizedAka } from './akaResolver';
import { getTodayCalendarDate } from './calendarDate';
import type { ListMembershipService } from './listMembershipService';
import type { SeriesAvailabilityService } from './seriesAvailabilityService';
import { collectProfilePersonIds, collectSeriesPersonIds } from './seriesPersonIds';
import { buildSeriesProfile } from './seriesProfileMapper';
import type { WatchStreamingService } from './watchStreamingService';

type SeriesRequestInput = { id: number; locale: Locale; userId?: string; viewer?: AvailabilityViewer };

export class SeriesService {
  private membershipService?: ListMembershipService;
  private watchStreamingService?: WatchStreamingService;
  private availabilityService?: SeriesAvailabilityService;
  private userCache?: UserResponseCacheRepository;
  private userCacheTtlMs = DEFAULT_USER_CACHE_TTL_MS;
  private timeZone = loadTimezoneConfig();

  constructor(private readonly tvmaze: TvmazeClient, private readonly watchlistRepo: WatchlistRepository, private readonly watchedEpisodeRepo: WatchedEpisodeRepository) {}

  withMembershipService(service: ListMembershipService): this { this.membershipService = service; return this; }
  withWatchStreamingService(service: WatchStreamingService): this { this.watchStreamingService = service; return this; }
  withAvailabilityService(service: SeriesAvailabilityService): this { this.availabilityService = service; return this; }
  withUserCache(repo: UserResponseCacheRepository, ttlMs: number, timeZone?: string): this {
    this.userCache = repo;
    this.userCacheTtlMs = ttlMs;
    if (timeZone) this.timeZone = timeZone;
    return this;
  }

  async getSeriesProfileWithCache(input: SeriesRequestInput): Promise<CachedResult<SeriesProfile>> {
    const viewerId = input.viewer?.id ?? input.userId;
    if (!this.userCache || !viewerId) {
      const tracked = await runWithTvmazeTracker(() => this.buildProfile(input, viewerId));
      return { data: tracked.result, cacheStatus: tracked.cacheStatus };
    }
    const key = { userId: viewerId, seriesId: input.id, locale: input.locale, calendarDate: getTodayCalendarDate(new Date(), this.timeZone) };
    const cached = await this.userCache.getSeriesProfile(key);
    if (cached) return { data: cached, cacheStatus: 'HIT-USER' };
    const tracked = await runWithTvmazeTracker(() => this.buildProfile(input, viewerId));
    if (!tracked.result.partialData) await this.userCache.upsertSeriesProfile({ ...key, payload: tracked.result, referencedPersonIds: collectProfilePersonIds(tracked.result), ttlMs: this.userCacheTtlMs });
    return { data: tracked.result, cacheStatus: tracked.cacheStatus };
  }

  async getSeriesProfile(input: SeriesRequestInput): Promise<SeriesProfile> {
    return (await this.getSeriesProfileWithCache(input)).data;
  }

  private async buildProfile(input: SeriesRequestInput, viewerId?: string): Promise<SeriesProfile> {
    const show = await this.tvmaze.getShowWithEmbeds(input.id);
    if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
    const [crewResult, akasResult, savedItem, watchedList, badgesMap, streamingsMap, streamingAvailability] = await Promise.all([
      this.safeLoadCrew(input.id),
      this.safeLoadAkas(input.id, input.locale),
      viewerId ? this.watchlistRepo.findBySeriesId(viewerId, input.id) : Promise.resolve(null),
      viewerId ? this.watchedEpisodeRepo.listBySeriesId(viewerId, input.id) : Promise.resolve([]),
      viewerId && this.membershipService ? this.membershipService.getSeriesBadgesMap(viewerId, [input.id], input.locale) : Promise.resolve(new Map()),
      viewerId && this.watchStreamingService ? this.watchStreamingService.getSeriesWatchStreamingsMap(viewerId, [input.id]) : Promise.resolve(new Map()),
      this.availabilityService ? this.availabilityService.listForSeries({ seriesId: input.id, viewer: input.viewer }) : Promise.resolve([]),
    ]);
    const personIds = collectSeriesPersonIds(show, crewResult.crew);
    const personBadges = viewerId && this.membershipService && personIds.length > 0 ? await this.membershipService.getPersonBadgesMap(viewerId, personIds) : new Map();
    return buildSeriesProfile({
      show, crew: crewResult.crew, localizedName: akasResult.akas ? resolveLocalizedAka(akasResult.akas, input.locale) : null,
      savedStatus: savedItem?.status ?? null, watchedIds: new Set(watchedList.map((row) => row.episodeId)),
      lists: badgesMap.get(input.id) ?? [], personBadges, watchStreamings: streamingsMap.get(input.id) ?? [],
      streamingAvailability, partialData: crewResult.failed || akasResult.failed,
    });
  }

  private async safeLoadCrew(id: number): Promise<{ crew: TvmazeCrewMember[] | null; failed: boolean }> {
    try { return { crew: await this.tvmaze.getShowCrew(id), failed: false }; }
    catch (error: unknown) {
      logger.warn('Failed to load show crew', { seriesId: id, error: String(error) });
      return { crew: null, failed: true };
    }
  }

  private async safeLoadAkas(id: number, locale: Locale): Promise<{ akas: TvmazeAka[] | null; failed: boolean }> {
    if (locale !== 'pt-BR') return { akas: [], failed: false };
    try { return { akas: await this.tvmaze.getShowAkas(id), failed: false }; }
    catch (error: unknown) {
      logger.warn('Failed to load show AKAs', { seriesId: id, error: String(error) });
      return { akas: null, failed: true };
    }
  }
}
