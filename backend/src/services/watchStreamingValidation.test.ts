import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import {
  parseOptionalWatchDate,
  validateCreateWatchStreamingPayload,
  validateStatusDateTuple,
  validateWatchStreamingStatus,
} from './watchStreamingValidation';

const TODAY = '2026-12-08';
const SVC_ID = 'e92753d9-03e8-4e96-83e8-b3b6c154e007';

describe('watchStreamingValidation (UT-01 to UT-03)', () => {
  it('UT-01: validates want_to_watch with optional past, today, or future startedAt and blocks finishedAt', () => {
    expect(validateStatusDateTuple({ watchStatus: 'want_to_watch', startedAt: null, finishedAt: null }, TODAY)).toEqual({ startedAt: null, finishedAt: null });
    expect(validateStatusDateTuple({ watchStatus: 'want_to_watch', startedAt: '2027-01-15', finishedAt: null }, TODAY)).toEqual({ startedAt: '2027-01-15', finishedAt: null });
    expect(() => validateStatusDateTuple({ watchStatus: 'want_to_watch', startedAt: '2026-01-10', finishedAt: '2026-02-01' }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.finishedAtNotAllowed'),
    );
  });

  it('UT-02: validates watching with required non-future startedAt and null finishedAt', () => {
    expect(validateStatusDateTuple({ watchStatus: 'watching', startedAt: TODAY, finishedAt: null }, TODAY)).toEqual({ startedAt: TODAY, finishedAt: null });
    expect(() => validateStatusDateTuple({ watchStatus: 'watching', startedAt: null, finishedAt: null }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.startedAtRequired'),
    );
    expect(() => validateStatusDateTuple({ watchStatus: 'watching', startedAt: '2026-12-09', finishedAt: null }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.futureStartedAt'),
    );
    expect(() => validateStatusDateTuple({ watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: TODAY }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.finishedAtNotAllowed'),
    );
  });

  it('UT-03: validates watched dates, ordering, payload UUIDs, and invalid calendar formats', () => {
    expect(validateCreateWatchStreamingPayload({ streamingServiceId: SVC_ID, watchStatus: 'watched', startedAt: '2023-01-10', finishedAt: '2023-02-05' }, TODAY)).toEqual({
      streamingServiceId: SVC_ID, watchStatus: 'watched', startedAt: '2023-01-10', finishedAt: '2023-02-05',
    });
    expect(() => validateWatchStreamingStatus('archived')).toThrowError(new AppError('VALIDATION_ERROR', 'watchStreamings.invalidStatus'));
    expect(() => validateCreateWatchStreamingPayload(null, TODAY)).toThrowError(AppError);
    expect(() => parseOptionalWatchDate('2026-02-30', 'watchStreamings.invalidStartedAt')).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.invalidStartedAt'),
    );
    expect(parseOptionalWatchDate('   ', 'watchStreamings.invalidFinishedAt')).toBeNull();
    expect(() => validateStatusDateTuple({ watchStatus: 'watched', startedAt: '2026-01-10', finishedAt: null }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.finishedAtRequired'),
    );
    expect(() => validateStatusDateTuple({ watchStatus: 'watched', startedAt: '2026-01-10', finishedAt: '2026-12-09' }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.futureFinishedAt'),
    );
    expect(() => validateStatusDateTuple({ watchStatus: 'watched', startedAt: '2026-05-01', finishedAt: '2026-04-01' }, TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'watchStreamings.finishedBeforeStarted'),
    );
  });
});
