import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import {
  normalizeExactUsernameLookup,
  validateInviteMessage,
  validateRequestId,
  validateSendRequestInput,
  validateUserId,
} from './friendshipValidation';

const VALID_UUID = '3f9a1b00-2222-4333-8444-555566667777';
const OTHER_UUID = '5a9e1a00-1111-4222-8333-444455556666';

describe('friendshipValidation (UT-01)', () => {
  it('normalizes exact username lookup by trimming, stripping one leading @, and lowercasing', () => {
    expect(normalizeExactUsernameLookup('  @Alice_99  ')).toBe('alice_99');
    expect(normalizeExactUsernameLookup('Bob')).toBe('bob');
    expect(() => normalizeExactUsernameLookup('')).toThrow(AppError);
    expect(() => normalizeExactUsernameLookup('   @   ')).toThrow(AppError);
    expect(() => normalizeExactUsernameLookup(123)).toThrow(AppError);
  });

  it('validates userId and requestId UUIDs', () => {
    expect(validateUserId(` ${VALID_UUID} `)).toBe(VALID_UUID);
    expect(validateRequestId(OTHER_UUID)).toBe(OTHER_UUID);
    expect(() => validateUserId('not-a-uuid')).toThrowError(expect.objectContaining({ messageKey: 'friendships.invalidUserId' }));
    expect(() => validateRequestId('')).toThrowError(expect.objectContaining({ messageKey: 'friendships.invalidRequestId' }));
  });

  it('trims optional invite messages, converts blank strings to null, and rejects >200 chars or non-strings', () => {
    expect(validateInviteMessage(undefined)).toBeNull();
    expect(validateInviteMessage(null)).toBeNull();
    expect(validateInviteMessage('   ')).toBeNull();
    expect(validateInviteMessage('  Hey from class!  ')).toBe('Hey from class!');
    expect(validateInviteMessage('a'.repeat(200))).toBe('a'.repeat(200));
    expect(() => validateInviteMessage('a'.repeat(201))).toThrowError(expect.objectContaining({ messageKey: 'friendships.messageTooLong' }));
    expect(() => validateInviteMessage(42)).toThrowError(expect.objectContaining({ messageKey: 'friendships.messageTooLong' }));
  });

  it('validates send request body and rejects self-targeting', () => {
    expect(validateSendRequestInput(VALID_UUID, { targetUserId: OTHER_UUID, message: ' Hi ' })).toEqual({
      targetUserId: OTHER_UUID,
      message: 'Hi',
    });
    expect(() => validateSendRequestInput(VALID_UUID, { targetUserId: VALID_UUID })).toThrowError(
      expect.objectContaining({ messageKey: 'friendships.cannotTargetSelf' }),
    );
    expect(() => validateSendRequestInput(VALID_UUID, null)).toThrowError(
      expect.objectContaining({ messageKey: 'friendships.invalidUserId' }),
    );
  });
});
