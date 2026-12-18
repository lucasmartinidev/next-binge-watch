import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger';
import { loadTimezoneConfig } from '../config/timezoneConfig';
import type { SeriesAvailabilityStore } from '../data/seriesAvailabilityRepository';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { UserCacheInvalidator } from '../types/cache';
import { AppError } from '../types/error';
import type { AvailabilityViewer, SeriesStreamingAvailability } from '../types/seriesAvailability';
import type { StreamingServiceStore } from '../types/streamingService';
import { getTodayCalendarDate } from './calendarDate';
import { canManageAvailability, presentSeriesAvailability, sortSeriesAvailability } from './seriesAvailabilityOrdering';
import {
  buildAvailabilityUpdateTuple,
  hasSeriesAvailabilityUpdateFields,
  resolveNextAvailabilityServiceId,
  type CreateSeriesAvailabilityCommand,
  type DeleteSeriesAvailabilityCommand,
  type ListSeriesAvailabilityCommand,
  type UpdateSeriesAvailabilityCommand,
} from './seriesAvailabilityUpdateHelper';
import { validateCountryCode, validateCreateSeriesAvailabilityPayload } from './seriesAvailabilityValidation';
import { validateUuid } from './userValidation';

export type SeriesAvailabilityServiceDeps = {
  store: SeriesAvailabilityStore;
  streamingServiceStore: StreamingServiceStore;
  tvmaze: Pick<TvmazeClient, 'getShowWithEmbeds'>;
  cacheInvalidator?: UserCacheInvalidator;
  now?: () => Date;
  timeZone?: string;
};

export class SeriesAvailabilityService {
  private readonly now: () => Date;
  private readonly timeZone: string;

  constructor(private readonly deps: SeriesAvailabilityServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.timeZone = deps.timeZone ?? loadTimezoneConfig();
  }

  private today(): string {
    return getTodayCalendarDate(this.now(), this.timeZone);
  }

  private logMutation(message: string, actor: AvailabilityViewer, entry: SeriesStreamingAvailability): void {
    logger.info(message, {
      actorUserId: actor.id,
      actorRole: actor.role,
      seriesId: entry.seriesId,
      entryId: entry.id,
      streamingServiceId: entry.streamingServiceId,
      countryCode: entry.countryCode,
    });
  }

  async listForSeries(command: ListSeriesAvailabilityCommand): Promise<SeriesStreamingAvailability[]> {
    const hasCountry = command.countryCode !== undefined && command.countryCode !== '';
    const country = hasCountry ? validateCountryCode(command.countryCode, false) : undefined;
    const rows = await this.deps.store.listBySeries(command.seriesId, command.viewer?.id, country);
    const today = this.today();
    return sortSeriesAvailability(rows.map((row) => presentSeriesAvailability(row, { today, viewer: command.viewer })));
  }

  async create(command: CreateSeriesAvailabilityCommand): Promise<SeriesStreamingAvailability> {
    const validated = validateCreateSeriesAvailabilityPayload(command.payload);
    const show = await this.deps.tvmaze.getShowWithEmbeds(command.seriesId);
    if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
    const service = await this.deps.streamingServiceStore.findById(validated.streamingServiceId);
    if (!service) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    if (!service.isActive) throw new AppError('VALIDATION_ERROR', 'seriesAvailability.serviceInactive');
    const stored = await this.deps.store.create({ id: randomUUID(), seriesId: command.seriesId, ...validated, createdByUserId: command.actor.id });
    await this.deps.cacheInvalidator?.onSeriesAvailabilityChanged(command.seriesId);
    const entry = presentSeriesAvailability(stored, { today: this.today(), viewer: command.actor });
    this.logMutation('User added series streaming availability', command.actor, entry);
    return entry;
  }

  async update(command: UpdateSeriesAvailabilityCommand): Promise<SeriesStreamingAvailability> {
    const entryId = validateUuid(command.entryId);
    if (!hasSeriesAvailabilityUpdateFields(command)) throw new AppError('VALIDATION_ERROR', 'seriesAvailability.invalidUpdate');
    const existing = await this.deps.store.findByIdForSeries(command.seriesId, entryId);
    if (!existing) throw new AppError('NOT_FOUND', 'seriesAvailability.notFound');
    if (!canManageAvailability(existing.createdByUserId, command.actor)) throw new AppError('FORBIDDEN', 'seriesAvailability.forbidden');
    const serviceId = await resolveNextAvailabilityServiceId(command.streamingServiceId, existing.streamingServiceId, this.deps.streamingServiceStore);
    const updated = await this.deps.store.update(buildAvailabilityUpdateTuple(command, existing, serviceId));
    if (!updated) throw new AppError('NOT_FOUND', 'seriesAvailability.notFound');
    await this.deps.cacheInvalidator?.onSeriesAvailabilityChanged(command.seriesId);
    const entry = presentSeriesAvailability(updated, { today: this.today(), viewer: command.actor });
    this.logMutation('User updated series streaming availability', command.actor, entry);
    return entry;
  }

  async delete(command: DeleteSeriesAvailabilityCommand): Promise<void> {
    const entryId = validateUuid(command.entryId);
    const existing = await this.deps.store.findByIdForSeries(command.seriesId, entryId);
    if (!existing) throw new AppError('NOT_FOUND', 'seriesAvailability.notFound');
    if (!canManageAvailability(existing.createdByUserId, command.actor)) throw new AppError('FORBIDDEN', 'seriesAvailability.forbidden');
    const deleted = await this.deps.store.deleteById(command.seriesId, entryId);
    if (!deleted) throw new AppError('NOT_FOUND', 'seriesAvailability.notFound');
    await this.deps.cacheInvalidator?.onSeriesAvailabilityChanged(command.seriesId);
    const entry = presentSeriesAvailability(existing, { today: this.today(), viewer: command.actor });
    this.logMutation('User deleted series streaming availability', command.actor, entry);
  }
}
