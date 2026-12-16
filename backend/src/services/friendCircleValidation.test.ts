import { describe, expect, it } from 'vitest';
import {
  validateCircleColor,
  validateCircleDescription,
  validateCircleId,
  validateCircleName,
  validateCreateCircleInput,
  validateUpdateCircleInput,
  validateUuidArray,
} from './friendCircleValidation';

const UUID_1 = '11111111-1111-4111-8111-111111111111';
const UUID_2 = '22222222-2222-4222-8222-222222222222';

describe('friendCircleValidation (UT-01)', () => {
  it('validates circle IDs, trimmed names (1-50), palette colors, and descriptions (<=140)', () => {
    expect(validateCircleId(` ${UUID_1} `)).toBe(UUID_1);
    expect(() => validateCircleId('bad')).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidId' }));
    expect(validateCircleName('  English Class  ')).toBe('English Class');
    expect(() => validateCircleName('   ')).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidName' }));
    expect(() => validateCircleName('x'.repeat(51))).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidName' }));
    expect(validateCircleColor('violet')).toBe('violet');
    expect(() => validateCircleColor('neon')).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidColor' }));
    expect(validateCircleDescription('   ')).toBeNull();
    expect(validateCircleDescription('  Study group  ')).toBe('Study group');
    expect(() => validateCircleDescription('d'.repeat(141))).toThrowError(expect.objectContaining({ messageKey: 'circles.descriptionTooLong' }));
  });

  it('validates create/update payloads and deduplicated UUID arrays', () => {
    expect(validateCreateCircleInput({ name: 'Family' })).toEqual({ name: 'Family', color: 'cyan', description: null });
    expect(validateUpdateCircleInput({ description: '' })).toEqual({ description: null });
    expect(() => validateUpdateCircleInput({})).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidUpdate' }));
    expect(validateUuidArray([UUID_1, ` ${UUID_1} `, UUID_2], 'circles.invalidMemberIds')).toEqual([UUID_1, UUID_2]);
    expect(() => validateUuidArray('not-array', 'circles.invalidCircleIds')).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidCircleIds' }));
    expect(() => validateUuidArray(['bad-uuid'], 'circles.invalidMemberIds')).toThrowError(expect.objectContaining({ messageKey: 'circles.invalidMemberIds' }));
  });
});
