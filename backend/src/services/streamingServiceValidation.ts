import { AppError, type MessageKey } from '../types/error';
import type { StreamingServiceStatusFilter } from '../types/streamingService';
import { validateUuid } from './userValidation';

const MAX_NAME_LENGTH = 120;
const MAX_URL_LENGTH = 2048;
const ISO_COUNTRY_PATTERN = /^[A-Z]{2}$/;
const DEFAULT_COUNTRIES = ['BR'] as const;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

function parseHttpUrl(raw: string, errorKey: MessageKey): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) {
    throw new AppError('VALIDATION_ERROR', errorKey);
  }
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol) || !parsed.hostname) {
      throw new AppError('VALIDATION_ERROR', errorKey);
    }
    return trimmed;
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('VALIDATION_ERROR', errorKey);
  }
}

export function validateServiceName(raw: unknown): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed || trimmed.length > MAX_NAME_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidName');
  }
  return trimmed;
}

export function validateRequiredHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidWebsiteUrl');
  }
  return parseHttpUrl(raw, 'streamingServices.invalidWebsiteUrl');
}

export function validateOptionalHttpUrl(raw: unknown): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidLogoUrl');
  }
  if (!raw.trim()) {
    return null;
  }
  return parseHttpUrl(raw, 'streamingServices.invalidLogoUrl');
}

export function validateCountries(raw: unknown): string[] {
  if (raw === undefined) {
    return [...DEFAULT_COUNTRIES];
  }
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidCountries');
  }
  const normalized: string[] = [];
  for (const entry of raw) {
    const code = typeof entry === 'string' ? entry.trim().toUpperCase() : '';
    if (!ISO_COUNTRY_PATTERN.test(code)) {
      throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidCountries');
    }
    if (!normalized.includes(code)) {
      normalized.push(code);
    }
  }
  return normalized;
}

export function validateStatusFilter(raw: unknown): StreamingServiceStatusFilter {
  if (raw === undefined || raw === '') {
    return 'all';
  }
  if (raw === 'all' || raw === 'active' || raw === 'inactive') {
    return raw;
  }
  throw new AppError('VALIDATION_ERROR', 'streamingServices.invalidStatusFilter');
}

export function validateServiceId(raw: unknown): string {
  return validateUuid(raw);
}
