import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { logger } from '../config/logger';
import { loadTimezoneConfig } from '../config/timezoneConfig';
import type { WatchStreamingStore } from '../data/watchStreamingRepository';
import type { WatchlistRepository } from '../data/watchlistRepository';
import type { UserCacheInvalidator } from '../types/cache';
import { AppError } from '../types/error';
import type { StreamingServiceStore } from '../types/streamingService';
import type { CreateStoredWatchStreamingInput, SeriesWatchStreaming } from '../types/watchStreaming';
import { getTodayCalendarDate } from './calendarDate';
import { validateUuid } from './userValidation';
import {
  buildWatchStreamingUpdateTuple, hasWatchStreamingUpdateFields, resolveNextServiceId,
  type CreateWatchStreamingCommand, type DeleteWatchStreamingCommand, type UpdateWatchStreamingCommand,
} from './watchStreamingUpdateHelper';
import { validateCreateWatchStreamingPayload } from './watchStreamingValidation';

export type WatchStreamingServiceDeps = {
  store: WatchStreamingStore;
  streamingServiceStore: StreamingServiceStore;
  watchlistRepo: Pick<WatchlistRepository, 'findBySeriesId'>;
  now?: () => Date;
  timeZone?: string;
};

export class WatchStreamingService {
  private readonly now: () => Date;
  private readonly timeZone: string;
  private cacheInvalidator?: UserCacheInvalidator;

  constructor(private readonly deps: WatchStreamingServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.timeZone = deps.timeZone ?? loadTimezoneConfig();
  }

  withCacheInvalidator(invalidator: UserCacheInvalidator): this { this.cacheInvalidator = invalidator; return this; }

  private today(): string {
    return getTodayCalendarDate(this.now(), this.timeZone);
  }

  listForSeries(userId: string, seriesId: number): Promise<SeriesWatchStreaming[]> {
    return this.deps.store.listBySeriesForUser(userId, seriesId);
  }

  getSeriesWatchStreamingsMap(userId: string, seriesIds: number[]): Promise<Map<number, SeriesWatchStreaming[]>> {
    return this.deps.store.listBySeriesIdsForUser(userId, seriesIds);
  }

  async prepareAtomicCreate(command: CreateWatchStreamingCommand): Promise<CreateStoredWatchStreamingInput> {
    const validated = validateCreateWatchStreamingPayload(command.payload, this.today());
    const service = await this.deps.streamingServiceStore.findById(validated.streamingServiceId);
    if (!service) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    if (!service.isActive) throw new AppError('VALIDATION_ERROR', 'watchStreamings.serviceInactive');
    return { id: randomUUID(), userId: command.userId, seriesId: command.seriesId, ...validated };
  }

  private logMutation(message: string, userId: string, entry: SeriesWatchStreaming): void {
    logger.info(message, {
      userId, seriesId: entry.seriesId, entryId: entry.id,
      streamingServiceId: entry.streamingServiceId, watchStatus: entry.watchStatus,
    });
  }

  async createInTransaction(input: CreateStoredWatchStreamingInput, dbClient?: PoolClient): Promise<SeriesWatchStreaming> {
    const created = await this.deps.store.create(input, dbClient);
    await this.cacheInvalidator?.onSeriesPersonalStateChanged({ userId: input.userId, seriesId: created.seriesId, affectsBadges: false });
    this.logMutation('User added series watch streaming', input.userId, created);
    return created;
  }

  async create(command: CreateWatchStreamingCommand): Promise<SeriesWatchStreaming> {
    const tracked = await this.deps.watchlistRepo.findBySeriesId(command.userId, command.seriesId);
    if (!tracked) throw new AppError('NOT_FOUND', 'watchlist.notFound');
    const input = await this.prepareAtomicCreate(command);
    return this.createInTransaction(input);
  }

  async update(command: UpdateWatchStreamingCommand): Promise<SeriesWatchStreaming> {
    const entryId = validateUuid(command.entryId);
    if (!hasWatchStreamingUpdateFields(command)) throw new AppError('VALIDATION_ERROR', 'watchStreamings.invalidUpdate');
    const existing = await this.deps.store.findByIdForUser(command.userId, command.seriesId, entryId);
    if (!existing) throw new AppError('NOT_FOUND', 'watchStreamings.notFound');
    const streamingServiceId = await resolveNextServiceId(command.streamingServiceId, existing.streamingServiceId, this.deps.streamingServiceStore);
    const input = buildWatchStreamingUpdateTuple(command, existing, { streamingServiceId, today: this.today() });
    const updated = await this.deps.store.update(input);
    if (!updated) throw new AppError('NOT_FOUND', 'watchStreamings.notFound');
    await this.cacheInvalidator?.onSeriesPersonalStateChanged({ userId: command.userId, seriesId: updated.seriesId, affectsBadges: false });
    this.logMutation('User updated series watch streaming', command.userId, updated);
    return updated;
  }

  async delete(command: DeleteWatchStreamingCommand): Promise<void> {
    const entryId = validateUuid(command.entryId);
    const existing = await this.deps.store.findByIdForUser(command.userId, command.seriesId, entryId);
    if (!existing) throw new AppError('NOT_FOUND', 'watchStreamings.notFound');
    const deleted = await this.deps.store.deleteForUser(command.userId, command.seriesId, entryId);
    if (!deleted) throw new AppError('NOT_FOUND', 'watchStreamings.notFound');
    await this.cacheInvalidator?.onSeriesPersonalStateChanged({ userId: command.userId, seriesId: existing.seriesId, affectsBadges: false });
    this.logMutation('User deleted series watch streaming', command.userId, existing);
  }
}
