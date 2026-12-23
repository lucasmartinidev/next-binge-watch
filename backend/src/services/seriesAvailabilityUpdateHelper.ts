import { AppError } from '../types/error';
import type {
  AvailabilityViewer, StoredSeriesAvailability, UpdateStoredSeriesAvailabilityInput,
} from '../types/seriesAvailability';
import type { StreamingServiceStore } from '../types/streamingService';
import { validateLanguageCodeList, validateSubtitledOnlyConsistency } from './audioPreferenceValidation';
import {
  parseOptionalAvailabilityDate, validateAvailabilityDateOrder, validateCountryCode, validateSubtitledOnlyFlag,
} from './seriesAvailabilityValidation';
import { validateUuid } from './userValidation';

export type ListSeriesAvailabilityCommand = {
  seriesId: number; viewer?: AvailabilityViewer; countryCode?: unknown;
};

export type CreateSeriesAvailabilityCommand = {
  seriesId: number; actor: AvailabilityViewer; payload: unknown;
};

export type UpdateSeriesAvailabilityCommand = {
  seriesId: number; entryId: unknown; actor: AvailabilityViewer;
  streamingServiceId?: unknown; countryCode?: unknown; availableFrom?: unknown; availableTo?: unknown;
  dubbedLanguages?: unknown; subtitleLanguages?: unknown; subtitledOnly?: unknown;
};

export type DeleteSeriesAvailabilityCommand = {
  seriesId: number; entryId: unknown; actor: AvailabilityViewer;
};

export function hasSeriesAvailabilityUpdateFields(command: UpdateSeriesAvailabilityCommand): boolean {
  return (
    command.streamingServiceId !== undefined || command.countryCode !== undefined ||
    command.availableFrom !== undefined || command.availableTo !== undefined ||
    command.dubbedLanguages !== undefined || command.subtitleLanguages !== undefined ||
    command.subtitledOnly !== undefined
  );
}

export async function resolveNextAvailabilityServiceId(
  rawServiceId: unknown,
  existingServiceId: string,
  streamingServiceStore: StreamingServiceStore,
): Promise<string> {
  if (rawServiceId === undefined) return existingServiceId;
  const nextId = validateUuid(rawServiceId);
  if (nextId === existingServiceId) return existingServiceId;
  const found = await streamingServiceStore.findById(nextId);
  if (!found) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
  if (!found.isActive) throw new AppError('VALIDATION_ERROR', 'seriesAvailability.serviceInactive');
  return nextId;
}

function resolveAvailabilityLanguages(command: UpdateSeriesAvailabilityCommand, existing: StoredSeriesAvailability) {
  const dubbedLanguages = command.dubbedLanguages !== undefined
    ? (validateLanguageCodeList(command.dubbedLanguages) ?? [])
    : existing.dubbedLanguages;
  const subtitleLanguages = command.subtitleLanguages !== undefined
    ? (validateLanguageCodeList(command.subtitleLanguages) ?? [])
    : existing.subtitleLanguages;
  const subtitledOnly = command.subtitledOnly !== undefined
    ? (validateSubtitledOnlyFlag(command.subtitledOnly) ?? false)
    : existing.subtitledOnly;
  validateSubtitledOnlyConsistency(subtitledOnly, dubbedLanguages);
  return { dubbedLanguages, subtitleLanguages, subtitledOnly };
}

export function buildAvailabilityUpdateTuple(
  command: UpdateSeriesAvailabilityCommand,
  existing: StoredSeriesAvailability,
  streamingServiceId: string,
): UpdateStoredSeriesAvailabilityInput {
  const countryCode = command.countryCode !== undefined
    ? validateCountryCode(command.countryCode, false)
    : existing.countryCode;
  const availableFrom = command.availableFrom !== undefined
    ? parseOptionalAvailabilityDate(command.availableFrom, 'seriesAvailability.invalidAvailableFrom')
    : existing.availableFrom;
  const availableTo = command.availableTo !== undefined
    ? parseOptionalAvailabilityDate(command.availableTo, 'seriesAvailability.invalidAvailableTo')
    : existing.availableTo;
  validateAvailabilityDateOrder(availableFrom, availableTo);
  const languages = resolveAvailabilityLanguages(command, existing);
  return {
    entryId: existing.id, seriesId: command.seriesId, streamingServiceId, countryCode,
    availableFrom, availableTo, ...languages, updatedByUserId: command.actor.id,
  };
}
