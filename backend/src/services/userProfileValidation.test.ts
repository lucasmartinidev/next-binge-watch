import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import { normalizeUsernameLookup, validateProfileUpdate } from './userProfileValidation';

describe('userProfileValidation (UT-01)', () => {
  it('normalizes valid displayName, bio, avatarColor, country, and partial visibility updates', () => {
    const patch = validateProfileUpdate({
      displayName: '  Lucas Martini  ',
      bio: '  Sci-fi fan  ',
      avatarColor: 'violet',
      country: ' br ',
      audioPreference: 'dubbed_only',
      preferredAudioLanguage: 'pt-BR',
      visibility: { bio: 'public', stats: 'friends', audioPreference: 'friends', watchingProgress: 'private' },
    });
    expect(patch).toEqual({
      displayName: 'Lucas Martini',
      bio: 'Sci-fi fan',
      avatarColor: 'violet',
      country: 'BR',
      audioPreference: 'dubbed_only',
      preferredAudioLanguage: 'pt-BR',
      visibility: { bio: 'public', stats: 'friends', audioPreference: 'friends', watchingProgress: 'private' },
    });
  });

  it('clears optional fields when empty string or null is provided', () => {
    expect(validateProfileUpdate({ displayName: '   ', bio: null, country: '' })).toEqual({
      displayName: null,
      bio: null,
      country: null,
    });
  });

  it('rejects invalid displayName, bio, avatarColor, country, visibility, and empty payloads', () => {
    const cases: Array<[unknown, string]> = [
      [{ displayName: 'a'.repeat(61) }, 'profile.invalidDisplayName'],
      [{ displayName: 123 }, 'profile.invalidDisplayName'],
      [{ bio: 'b'.repeat(281) }, 'profile.invalidBio'],
      [{ bio: true }, 'profile.invalidBio'],
      [{ avatarColor: 'red' }, 'profile.invalidAvatarColor'],
      [{ country: 'BRA' }, 'profile.invalidCountry'],
      [{ country: '1A' }, 'profile.invalidCountry'],
      [{ audioPreference: 'invalid_mode' }, 'profile.invalidAudioPreference'],
      [{ preferredAudioLanguage: 'pt-br' }, 'profile.invalidPreferredAudioLanguage'],
      [{ visibility: {} }, 'profile.invalidVisibility'],
      [{ visibility: { unknownKey: 'public' } }, 'profile.invalidVisibility'],
      [{ visibility: { bio: 'everyone' } }, 'profile.invalidVisibility'],
      [{}, 'profile.invalidUpdate'],
      [null, 'profile.invalidUpdate'],
    ];
    for (const [payload, messageKey] of cases) {
      expect(() => validateProfileUpdate(payload)).toThrow(AppError);
      try {
        validateProfileUpdate(payload);
      } catch (err) {
        expect((err as AppError).messageKey).toBe(messageKey);
      }
    }
  });

  it('normalizes username lookup by trimming, stripping one leading @, and lowercasing', () => {
    expect(normalizeUsernameLookup('  @Lucas_99  ')).toBe('lucas_99');
    expect(normalizeUsernameLookup('ALICE')).toBe('alice');
    expect(normalizeUsernameLookup('   ')).toBe('');
  });
});
