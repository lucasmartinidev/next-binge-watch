import { AppError } from '../types/error';
import type { WatchStatus } from '../types/watchlist';
import { parseCalendarDate } from './calendarDate';
import { validateUuid } from './userValidation';

export type WatchDateTuple = {
  watchStatus: WatchStatus;
  startedAt: string | null;
  finishedAt: string | null;
};

export type ValidatedCreateWatchStreaming = {
  streamingServiceId: string;
  watchStatus: WatchStatus;
  startedAt: string | null;
  finishedAt: string | null;
};

export function validateWatchStreamingStatus(raw: unknown): WatchStatus {
  if (raw === 'want_to_watch' || raw === 'watching' || raw === 'watched') {
    return raw;
  }
  throw new AppError('VALIDATION_ERROR', 'watchStreamings.invalidStatus');
}

export function parseOptionalWatchDate(
  raw: unknown,
  invalidKey: 'watchStreamings.invalidStartedAt' | 'watchStreamings.invalidFinishedAt',
): string | null {
  if (raw === undefined || raw === null || (typeof raw === 'string' && !raw.trim())) {
    return null;
  }
  const parsed = parseCalendarDate(raw);
  if (!parsed) {
    throw new AppError('VALIDATION_ERROR', invalidKey);
  }
  return parsed;
}

export function validateStatusDateTuple(
  tuple: WatchDateTuple,
  today: string,
): { startedAt: string | null; finishedAt: string | null } {
  if (tuple.watchStatus !== 'watched' && tuple.finishedAt !== null) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.finishedAtNotAllowed');
  }
  if (tuple.watchStatus === 'want_to_watch') {
    return { startedAt: tuple.startedAt, finishedAt: null };
  }
  if (tuple.startedAt === null) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.startedAtRequired');
  }
  if (tuple.startedAt > today) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.futureStartedAt');
  }
  if (tuple.watchStatus === 'watching') {
    return { startedAt: tuple.startedAt, finishedAt: null };
  }
  if (tuple.finishedAt === null) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.finishedAtRequired');
  }
  if (tuple.finishedAt > today) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.futureFinishedAt');
  }
  if (tuple.finishedAt < tuple.startedAt) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.finishedBeforeStarted');
  }
  return { startedAt: tuple.startedAt, finishedAt: tuple.finishedAt };
}

export function validateCreateWatchStreamingPayload(raw: unknown, today: string): ValidatedCreateWatchStreaming {
  if (typeof raw !== 'object' || raw === null) {
    throw new AppError('VALIDATION_ERROR', 'watchStreamings.invalidStatus');
  }
  const obj = raw as Record<string, unknown>;
  const streamingServiceId = validateUuid(obj.streamingServiceId);
  const watchStatus = validateWatchStreamingStatus(obj.watchStatus);
  const startedAt = parseOptionalWatchDate(obj.startedAt, 'watchStreamings.invalidStartedAt');
  const finishedAt = parseOptionalWatchDate(obj.finishedAt, 'watchStreamings.invalidFinishedAt');
  const dates = validateStatusDateTuple({ watchStatus, startedAt, finishedAt }, today);
  return { streamingServiceId, watchStatus, ...dates };
}
