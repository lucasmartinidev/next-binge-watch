import { AppError } from '../types/error';
import type { StreamingServiceStore } from '../types/streamingService';
import type { SeriesWatchStreaming, UpdateStoredWatchStreamingInput } from '../types/watchStreaming';
import {
  parseOptionalWatchDate,
  validateStatusDateTuple,
  validateWatchStreamingStatus,
} from './watchStreamingValidation';
import { validateUuid } from './userValidation';

export type CreateWatchStreamingCommand = { userId: string; seriesId: number; payload: unknown };
export type DeleteWatchStreamingCommand = { userId: string; seriesId: number; entryId: unknown };

export type UpdateWatchStreamingCommand = {
  userId: string;
  seriesId: number;
  entryId: unknown;
  streamingServiceId?: unknown;
  watchStatus?: unknown;
  startedAt?: unknown;
  finishedAt?: unknown;
};

export function hasWatchStreamingUpdateFields(command: UpdateWatchStreamingCommand): boolean {
  return (
    command.streamingServiceId !== undefined ||
    command.watchStatus !== undefined ||
    command.startedAt !== undefined ||
    command.finishedAt !== undefined
  );
}

export async function resolveNextServiceId(
  rawServiceId: unknown,
  existingServiceId: string,
  streamingServiceStore: StreamingServiceStore,
): Promise<string> {
  if (rawServiceId === undefined) return existingServiceId;
  const nextId = validateUuid(rawServiceId);
  if (nextId === existingServiceId) return existingServiceId;
  const found = await streamingServiceStore.findById(nextId);
  if (!found) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
  if (!found.isActive) throw new AppError('VALIDATION_ERROR', 'watchStreamings.serviceInactive');
  return nextId;
}

export function buildWatchStreamingUpdateTuple(
  command: UpdateWatchStreamingCommand,
  existing: SeriesWatchStreaming,
  ctx: { streamingServiceId: string; today: string },
): UpdateStoredWatchStreamingInput {
  const watchStatus = command.watchStatus !== undefined
    ? validateWatchStreamingStatus(command.watchStatus)
    : existing.watchStatus;
  const startedAt = command.startedAt !== undefined
    ? parseOptionalWatchDate(command.startedAt, 'watchStreamings.invalidStartedAt')
    : existing.startedAt;
  const finishedAt = command.finishedAt !== undefined
    ? parseOptionalWatchDate(command.finishedAt, 'watchStreamings.invalidFinishedAt')
    : existing.finishedAt;
  const dates = validateStatusDateTuple({ watchStatus, startedAt, finishedAt }, ctx.today);
  return {
    userId: command.userId,
    seriesId: command.seriesId,
    entryId: existing.id,
    streamingServiceId: ctx.streamingServiceId,
    watchStatus,
    ...dates,
  };
}
