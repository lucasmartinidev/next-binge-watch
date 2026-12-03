import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import {
  DEFAULT_SUGGEST_LIMIT,
  parseSuggestLimit,
  parseSuggestQuery,
  validateCollaborationPersonIds,
} from './collaborationValidation';

function expectValidationKey(fn: () => unknown, expectedKey: string): void {
  try {
    fn();
    throw new Error('Expected AppError to be thrown');
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('VALIDATION_ERROR');
    expect((error as AppError).messageKey).toBe(expectedKey);
  }
}

describe('collaborationValidation (UT-01, UT-02)', () => {
  it('UT-02: trims valid query and defaults limit to 10 within bounds 1-10', () => {
    expect(parseSuggestQuery('  bryan cranston  ')).toBe('bryan cranston');
    expect(parseSuggestLimit(undefined)).toBe(DEFAULT_SUGGEST_LIMIT);
    expect(parseSuggestLimit('')).toBe(DEFAULT_SUGGEST_LIMIT);
    expect(parseSuggestLimit('1')).toBe(1);
    expect(parseSuggestLimit('10')).toBe(10);
  });

  it('UT-02: rejects empty, overlong query and out-of-range limit', () => {
    expectValidationKey(() => parseSuggestQuery('   '), 'search.queryRequired');
    expectValidationKey(() => parseSuggestQuery(123), 'search.queryRequired');
    expectValidationKey(() => parseSuggestQuery('a'.repeat(101)), 'search.queryTooLong');
    expectValidationKey(() => parseSuggestLimit('0'), 'collaborations.invalidLimit');
    expectValidationKey(() => parseSuggestLimit('11'), 'collaborations.invalidLimit');
    expectValidationKey(() => parseSuggestLimit('abc'), 'collaborations.invalidLimit');
  });

  it('UT-01: accepts 2 to 8 distinct positive integer personIds', () => {
    expect(validateCollaborationPersonIds([10, 20])).toEqual([10, 20]);
    expect(validateCollaborationPersonIds([1, 2, 3, 4, 5, 6, 7, 8])).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('UT-01: rejects non-array, < 2, > 8, non-integer, and duplicate personIds', () => {
    expectValidationKey(() => validateCollaborationPersonIds('1,2'), 'collaborations.invalidPersonIds');
    expectValidationKey(() => validateCollaborationPersonIds([1]), 'collaborations.minPeopleRequired');
    expectValidationKey(() => validateCollaborationPersonIds([1, 2, 3, 4, 5, 6, 7, 8, 9]), 'collaborations.maxPeopleExceeded');
    expectValidationKey(() => validateCollaborationPersonIds([1, 0]), 'collaborations.invalidPersonIds');
    expectValidationKey(() => validateCollaborationPersonIds([1, 2.5]), 'collaborations.invalidPersonIds');
    expectValidationKey(() => validateCollaborationPersonIds([1, '2']), 'collaborations.invalidPersonIds');
    expectValidationKey(() => validateCollaborationPersonIds([10, 20, 10]), 'collaborations.duplicatePeople');
  });
});
