import { AppError, type MessageKey } from '../types/error';
import type {
  ProfileAvatarColor, ProfileVisibility, ProfileVisibilityKey, ProfileVisibilitySettings, StoredUserProfilePatch,
} from '../types/userProfile';
import { validateAudioPreference, validatePreferredAudioLanguage } from './audioPreferenceValidation';

const MAX_DISPLAY_NAME_LENGTH = 60;
const MAX_BIO_LENGTH = 280;
const ISO_COUNTRY_PATTERN = /^[A-Z]{2}$/;
const ALLOWED_COLORS = new Set<ProfileAvatarColor>(['cyan', 'violet', 'pink', 'amber', 'emerald', 'orange', 'sky', 'yellow']);
const ALLOWED_VISIBILITY = new Set<ProfileVisibility>(['private', 'friends', 'public']);
const ALLOWED_VISIBILITY_KEYS = new Set<ProfileVisibilityKey>([
  'displayName', 'avatar', 'bio', 'country', 'memberSince', 'stats', 'subscriptions', 'audioPreference', 'watchingProgress',
]);

function validateOptionalText(raw: unknown, maxLength: number, errorKey: MessageKey): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') throw new AppError('VALIDATION_ERROR', errorKey);
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) throw new AppError('VALIDATION_ERROR', errorKey);
  return trimmed;
}

function validateAvatarColor(raw: unknown): ProfileAvatarColor | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string' || !ALLOWED_COLORS.has(raw as ProfileAvatarColor)) {
    throw new AppError('VALIDATION_ERROR', 'profile.invalidAvatarColor');
  }
  return raw as ProfileAvatarColor;
}

function validateCountry(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') throw new AppError('VALIDATION_ERROR', 'profile.invalidCountry');
  const normalized = raw.trim().toUpperCase();
  if (!normalized) return null;
  if (!ISO_COUNTRY_PATTERN.test(normalized)) throw new AppError('VALIDATION_ERROR', 'profile.invalidCountry');
  return normalized;
}

function validateVisibilityPatch(raw: unknown): Partial<ProfileVisibilitySettings> | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new AppError('VALIDATION_ERROR', 'profile.invalidVisibility');
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length === 0) throw new AppError('VALIDATION_ERROR', 'profile.invalidVisibility');
  const patch: Partial<ProfileVisibilitySettings> = {};
  for (const [key, value] of entries) {
    if (!ALLOWED_VISIBILITY_KEYS.has(key as ProfileVisibilityKey)) {
      throw new AppError('VALIDATION_ERROR', 'profile.invalidVisibility');
    }
    if (typeof value !== 'string' || !ALLOWED_VISIBILITY.has(value as ProfileVisibility)) {
      throw new AppError('VALIDATION_ERROR', 'profile.invalidVisibility');
    }
    patch[key as ProfileVisibilityKey] = value as ProfileVisibility;
  }
  return patch;
}

export function normalizeUsernameLookup(raw: unknown): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  const withoutAt = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  return withoutAt.toLowerCase();
}

export function validateProfileUpdate(raw: unknown): StoredUserProfilePatch {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new AppError('VALIDATION_ERROR', 'profile.invalidUpdate');
  }
  const body = raw as Record<string, unknown>;
  const patch: StoredUserProfilePatch = {};
  const displayName = validateOptionalText(body.displayName, MAX_DISPLAY_NAME_LENGTH, 'profile.invalidDisplayName');
  if (displayName !== undefined) patch.displayName = displayName;
  const bio = validateOptionalText(body.bio, MAX_BIO_LENGTH, 'profile.invalidBio');
  if (bio !== undefined) patch.bio = bio;
  const avatarColor = validateAvatarColor(body.avatarColor);
  if (avatarColor !== undefined) patch.avatarColor = avatarColor;
  const country = validateCountry(body.country);
  if (country !== undefined) patch.country = country;
  const audioPreference = validateAudioPreference(body.audioPreference);
  if (audioPreference !== undefined) patch.audioPreference = audioPreference;
  const preferredAudioLanguage = validatePreferredAudioLanguage(body.preferredAudioLanguage);
  if (preferredAudioLanguage !== undefined) patch.preferredAudioLanguage = preferredAudioLanguage;
  const visibility = validateVisibilityPatch(body.visibility);
  if (visibility !== undefined) patch.visibility = visibility;
  if (Object.keys(patch).length === 0) throw new AppError('VALIDATION_ERROR', 'profile.invalidUpdate');
  return patch;
}
