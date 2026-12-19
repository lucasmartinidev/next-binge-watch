import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger';
import type { UserCacheInvalidator } from '../types/cache';
import { AppError } from '../types/error';
import type {
  AdminListStreamingServicesQuery,
  CreateStreamingServiceCommand,
  DeleteStreamingServiceCommand,
  StreamingService,
  StreamingServiceStore,
  UpdateStoredStreamingServicePatch,
  UpdateStreamingServiceCommand,
} from '../types/streamingService';
import {
  validateCountries,
  validateOptionalHttpUrl,
  validateRequiredHttpUrl,
  validateServiceId,
  validateServiceName,
  validateStatusFilter,
} from './streamingServiceValidation';

function buildUpdatePatch(command: UpdateStreamingServiceCommand): UpdateStoredStreamingServicePatch {
  const patch: UpdateStoredStreamingServicePatch = {};
  if (command.name !== undefined) patch.name = validateServiceName(command.name);
  if (command.websiteUrl !== undefined) patch.websiteUrl = validateRequiredHttpUrl(command.websiteUrl);
  if (command.logoUrl !== undefined) patch.logoUrl = validateOptionalHttpUrl(command.logoUrl);
  if (command.countries !== undefined) patch.countries = validateCountries(command.countries);
  if (command.isActive !== undefined) {
    if (typeof command.isActive !== 'boolean') {
      throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidUpdate');
    }
    patch.isActive = command.isActive;
  }
  if (Object.keys(patch).length === 0) {
    throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidUpdate');
  }
  return patch;
}

export class StreamingServiceService {
  constructor(private readonly store: StreamingServiceStore, private readonly cacheInvalidator?: UserCacheInvalidator) {}

  async listActive(): Promise<StreamingService[]> {
    return this.store.listActive();
  }

  async listAdmin(filter: AdminListStreamingServicesQuery): Promise<StreamingService[]> {
    const status = validateStatusFilter(filter.status);
    const query = filter.query?.trim() ?? '';
    return this.store.listAdmin({ status, query });
  }

  async create(command: CreateStreamingServiceCommand): Promise<StreamingService> {
    const name = validateServiceName(command.name);
    const websiteUrl = validateRequiredHttpUrl(command.websiteUrl);
    const logoUrl = validateOptionalHttpUrl(command.logoUrl);
    const countries = validateCountries(command.countries);
    if (await this.store.findByLowerName(name.toLowerCase())) {
      throw new AppError('CONFLICT', 'streamingServices.nameTaken');
    }
    const created = await this.store.create({ id: randomUUID(), name, websiteUrl, logoUrl, countries });
    logger.info('Admin created streaming service', { actorUserId: command.actorUserId, streamingServiceId: created.id });
    return created;
  }

  async update(command: UpdateStreamingServiceCommand): Promise<StreamingService> {
    const serviceId = validateServiceId(command.serviceId);
    const patch = buildUpdatePatch(command);
    const existing = await this.store.findById(serviceId);
    if (!existing) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    if (patch.name !== undefined) {
      const conflict = await this.store.findByLowerName(patch.name.toLowerCase());
      if (conflict && conflict.id !== serviceId) {
        throw new AppError('CONFLICT', 'streamingServices.nameTaken');
      }
    }
    const updated = await this.store.update(serviceId, patch);
    if (!updated) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    await this.cacheInvalidator?.onGlobalStreamingServiceChanged();
    logger.info('Admin updated streaming service', {
      actorUserId: command.actorUserId,
      streamingServiceId: updated.id,
      isActive: updated.isActive,
    });
    return updated;
  }

  async delete(command: DeleteStreamingServiceCommand): Promise<void> {
    const serviceId = validateServiceId(command.serviceId);
    const deleted = await this.store.deleteById(serviceId);
    if (!deleted) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    await this.cacheInvalidator?.onGlobalStreamingServiceChanged();
    logger.info('Admin deleted streaming service', { actorUserId: command.actorUserId, streamingServiceId: serviceId });
  }
}
