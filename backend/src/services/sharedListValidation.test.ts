import { describe, expect, it } from 'vitest';
import {
  validateListParam,
  validateListVisibility,
  validateRecipientUserIds,
  validateUpdateSharingBody,
} from './sharedListValidation';

const UUID_1 = '11111111-1111-4111-8111-111111111111';
const UUID_2 = '22222222-2222-4222-8222-222222222222';

describe('sharedListValidation (UT-01)', () => {
  it('validates visibility modes and rejects unknown values', () => {
    for (const vis of ['private', 'selected', 'friends', 'public']) {
      expect(validateListVisibility(vis)).toBe(vis);
    }
    expect(() => validateListVisibility('circle')).toThrowError(expect.objectContaining({ messageKey: 'sharedLists.invalidVisibility' }));
    expect(() => validateListVisibility(null)).toThrowError(expect.objectContaining({ messageKey: 'sharedLists.invalidVisibility' }));
  });

  it('validates and deduplicates recipientUserIds and clears recipients when switching away from selected', () => {
    expect(validateRecipientUserIds([UUID_1, ` ${UUID_1} `, UUID_2])).toEqual([UUID_1, UUID_2]);
    expect(() => validateRecipientUserIds('bad')).toThrowError(expect.objectContaining({ messageKey: 'sharedLists.invalidRecipients' }));
    expect(() => validateRecipientUserIds(['not-uuid'])).toThrowError(expect.objectContaining({ messageKey: 'sharedLists.invalidRecipients' }));
    expect(validateUpdateSharingBody({ visibility: 'selected', recipientUserIds: [UUID_1, UUID_2] })).toEqual({
      visibility: 'selected',
      recipientUserIds: [UUID_1, UUID_2],
    });
    expect(validateUpdateSharingBody({ visibility: 'friends', recipientUserIds: ['ignored'] })).toEqual({
      visibility: 'friends',
      recipientUserIds: [],
    });
    expect(validateListParam('  watching  ')).toBe('watching');
    expect(() => validateListParam('   ')).toThrowError(expect.objectContaining({ messageKey: 'sharedLists.notFound' }));
  });
});
