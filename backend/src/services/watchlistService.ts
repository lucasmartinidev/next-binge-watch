import type { TvmazeClient } from '../data/tvmazeClient';
import type { WatchedEpisodeRepository } from '../data/watchedEpisodeRepository';
import type { WatchlistRepository } from '../data/watchlistRepository';
import type { UserCacheInvalidator } from '../types/cache';
import { AppError } from '../types/error';
import type { Locale } from '../types/locale';
import type { WatchStatus, WatchlistItem, WatchlistResponse } from '../types/watchlist';
import { resolveLocalizedAka } from './akaResolver';
import type { ListMembershipService } from './listMembershipService';
import { hydrateWatchlistRows } from './watchlistHydrator';
import { mapWatchlistItem } from './watchlistMapper';
import type { WatchStreamingService } from './watchStreamingService';

export class WatchlistService {
  private membershipService?: ListMembershipService;
  private watchStreamingService?: WatchStreamingService;
  private cacheInvalidator?: UserCacheInvalidator;

  constructor(private readonly tvmaze: TvmazeClient, private readonly watchlistRepo: WatchlistRepository, private readonly watchedEpisodeRepo: WatchedEpisodeRepository) {}

  withMembershipService(service: ListMembershipService): this { this.membershipService = service; return this; }
  withWatchStreamingService(service: WatchStreamingService): this { this.watchStreamingService = service; return this; }
  withCacheInvalidator(invalidator: UserCacheInvalidator): this { this.cacheInvalidator = invalidator; return this; }

  async list(input: { userId: string; status?: WatchStatus; locale: Locale }): Promise<WatchlistResponse> {
    const [rows, counts] = await Promise.all([
      this.watchlistRepo.listAll(input.userId, input.status),
      this.watchedEpisodeRepo.listAllCounts(input.userId),
    ]);
    const items = await hydrateWatchlistRows(
      { tvmaze: this.tvmaze, watchedEpisodeRepo: this.watchedEpisodeRepo, membershipService: this.membershipService, watchStreamingService: this.watchStreamingService },
      rows,
      { userId: input.userId, locale: input.locale, counts },
    );
    return { total: items.length, items };
  }

  async addSeries(input: { userId: string; seriesId: number; status: WatchStatus; locale: Locale }): Promise<WatchlistItem> {
    const show = await this.tvmaze.getShowWithEmbeds(input.seriesId);
    if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
    const localizedNamePtBr = await this.safeLoadPtBrAka(input.seriesId, input.locale);
    await this.watchlistRepo.upsert({
      userId: input.userId, seriesId: show.id, name: show.name, localizedNamePtBr,
      imageUrl: show.image?.medium ?? show.image?.original ?? null,
      status: input.status, genres: show.genres ?? [],
      rating: show.rating?.average ?? null, totalEpisodes: (show._embedded?.episodes ?? []).length, tvmazeUrl: show.url,
    });
    await this.cacheInvalidator?.onSeriesPersonalStateChanged({ userId: input.userId, seriesId: show.id, affectsBadges: true });
    return this.buildSavedWatchlistItem(input.userId, show.id, input.locale);
  }

  async updateStatus(input: { userId: string; seriesId: number; status: WatchStatus; locale: Locale }): Promise<WatchlistItem> {
    if (!(await this.watchlistRepo.updateStatus(input))) throw new AppError('NOT_FOUND', 'watchlist.notFound');
    await this.cacheInvalidator?.onSeriesPersonalStateChanged({ userId: input.userId, seriesId: input.seriesId, affectsBadges: true });
    return this.buildSavedWatchlistItem(input.userId, input.seriesId, input.locale);
  }

  async removeSeries(input: { userId: string; seriesId: number }): Promise<void> {
    if (!(await this.watchlistRepo.deleteBySeriesId(input.userId, input.seriesId))) throw new AppError('NOT_FOUND', 'watchlist.notFound');
    await this.cacheInvalidator?.onSeriesPersonalStateChanged({ userId: input.userId, seriesId: input.seriesId, affectsBadges: true });
  }

  private async buildSavedWatchlistItem(userId: string, seriesId: number, locale: Locale): Promise<WatchlistItem> {
    const [saved, watched, badges, streamings] = await Promise.all([
      this.watchlistRepo.findBySeriesId(userId, seriesId),
      this.watchedEpisodeRepo.listBySeriesId(userId, seriesId),
      this.membershipService ? this.membershipService.getSeriesBadgesMap(userId, [seriesId], locale) : Promise.resolve(new Map()),
      this.watchStreamingService ? this.watchStreamingService.getSeriesWatchStreamingsMap(userId, [seriesId]) : Promise.resolve(new Map()),
    ]);
    if (!saved) throw new AppError('NOT_FOUND', 'watchlist.notFound');
    return mapWatchlistItem({ row: saved, watchedEpisodes: watched.length, locale, lists: badges.get(seriesId), watchStreamings: streamings.get(seriesId) });
  }

  private async safeLoadPtBrAka(seriesId: number, locale: Locale): Promise<string | null> {
    if (locale !== 'pt-BR') return null;
    try { return resolveLocalizedAka(await this.tvmaze.getShowAkas(seriesId), 'pt-BR'); }
    catch { return null; }
  }
}
