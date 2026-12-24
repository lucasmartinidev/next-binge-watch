import { describe, expect, it } from 'vitest';
import type { PublicUserProfile } from '@/types/userProfile';
import {
  formatMemberSince,
  getProfileInitials,
  hasVisibleProfileDetails,
  resolveProfileErrorTarget,
  validateProfileFormFields,
} from './userProfileUtils';

function makePublicProfile(overrides: Partial<PublicUserProfile> = {}): PublicUserProfile {
  return {
    userId: 'u1',
    username: 'lucas',
    isOwner: false,
    displayName: null,
    avatarColor: null,
    bio: null,
    country: null,
    audioPreference: null,
    preferredAudioLanguage: null,
    memberSince: null,
    stats: null,
    subscriptions: null,
    relationship: { status: 'none', requestId: null, message: null, createdAt: null },
    ...overrides,
  };
}

describe('userProfileUtils (UT-05)', () => {
  it('derives initials from displayName or falls back to username', () => {
    expect(getProfileInitials('Lucas Martini', 'lucas')).toBe('LM');
    expect(getProfileInitials(null, 'alice-dev')).toBe('AD');
    expect(getProfileInitials(null, 'bob')).toBe('BO');
  });

  it('formats memberSince according to active locale', () => {
    const formattedEn = formatMemberSince('2026-01-15T12:00:00.000Z', 'en');
    const formattedPt = formatMemberSince('2026-01-15T12:00:00.000Z', 'pt-BR');
    expect(formattedEn).toContain('2026');
    expect(formattedPt).toContain('2026');
  });

  it('detects all-private public profiles vs profiles with visible details', () => {
    expect(hasVisibleProfileDetails(makePublicProfile())).toBe(false);
    expect(hasVisibleProfileDetails(makePublicProfile({ avatarColor: 'cyan' }))).toBe(false);
    expect(hasVisibleProfileDetails(makePublicProfile({ displayName: 'Lucas' }))).toBe(true);
    expect(hasVisibleProfileDetails(makePublicProfile({ bio: 'Hi' }))).toBe(true);
  });

  it('validates displayName length, bio length, and ISO-2 country client-side', () => {
    expect(validateProfileFormFields({ displayName: 'Lucas', bio: 'Hello', country: 'br' })).toBeNull();
    expect(validateProfileFormFields({ displayName: 'a'.repeat(61), bio: '', country: '' })).toBe('profileErrorDisplayNameTooLong');
    expect(validateProfileFormFields({ displayName: '', bio: 'b'.repeat(281), country: '' })).toBe('profileErrorBioTooLong');
    expect(validateProfileFormFields({ displayName: '', bio: '', country: 'BRA' })).toBe('profileErrorInvalidCountry');
    expect(resolveProfileErrorTarget('profileErrorDisplayNameTooLong')).toBe('displayName');
    expect(resolveProfileErrorTarget('profileErrorBioTooLong')).toBe('bio');
    expect(resolveProfileErrorTarget('profileErrorInvalidCountry')).toBe('country');
  });
});
