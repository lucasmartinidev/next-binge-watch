import type { Locale } from '@/types/locale';
import type { PublicUserProfile, UserProfile } from '@/types/userProfile';

export const PROFILE_DISPLAY_NAME_MAX = 60;
export const PROFILE_BIO_MAX = 280;
const ISO_COUNTRY_REGEX = /^[A-Z]{2}$/;

export function getProfileInitials(displayName: string | null, username: string): string {
  const source = (displayName?.trim() || username.trim()).replace(/^@/, '');
  const parts = source.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase() || '?';
}

export function formatMemberSince(isoTimestamp: string, locale: Locale): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(parsed);
}

export function hasVisibleProfileDetails(profile: UserProfile): boolean {
  if (profile.isOwner) return true;
  const pub: PublicUserProfile = profile;
  return (
    pub.displayName !== null ||
    pub.bio !== null ||
    pub.country !== null ||
    pub.audioPreference !== null ||
    pub.preferredAudioLanguage !== null ||
    pub.memberSince !== null ||
    pub.stats !== null ||
    pub.subscriptions !== null
  );
}

export type ProfileFormValidationKey =
  | 'profileErrorDisplayNameTooLong'
  | 'profileErrorBioTooLong'
  | 'profileErrorInvalidCountry';

export type ProfileErrorTarget = 'displayName' | 'bio' | 'country' | 'form' | null;

export function resolveProfileErrorTarget(key: ProfileFormValidationKey): ProfileErrorTarget {
  if (key === 'profileErrorDisplayNameTooLong') return 'displayName';
  if (key === 'profileErrorBioTooLong') return 'bio';
  return 'country';
}

export function validateProfileFormFields(input: {
  displayName: string;
  bio: string;
  country: string;
}): ProfileFormValidationKey | null {
  if (input.displayName.trim().length > PROFILE_DISPLAY_NAME_MAX) {
    return 'profileErrorDisplayNameTooLong';
  }
  if (input.bio.trim().length > PROFILE_BIO_MAX) {
    return 'profileErrorBioTooLong';
  }
  const normalizedCountry = input.country.trim().toUpperCase();
  if (normalizedCountry && !ISO_COUNTRY_REGEX.test(normalizedCountry)) {
    return 'profileErrorInvalidCountry';
  }
  return null;
}
