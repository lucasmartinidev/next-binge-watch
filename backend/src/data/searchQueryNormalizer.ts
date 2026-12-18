import { createHash } from 'node:crypto';

const COMBINING_MARKS_PATTERN = /[\u0300-\u036f]/g;
const NON_ALPHANUMERIC_PATTERN = /[^a-z0-9]+/g;

export function normalizeSearchQuery(rawQuery: string): string {
  return rawQuery
    .normalize('NFD')
    .replace(COMBINING_MARKS_PATTERN, '')
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_PATTERN, ' ')
    .trim();
}

export function hashNormalizedSearchQuery(normalizedQuery: string): string {
  return createHash('sha256').update(normalizedQuery).digest('hex');
}

export function buildSearchCacheKey(rawQuery: string): { normalizedQuery: string; queryHash: string } {
  const normalized = normalizeSearchQuery(rawQuery);
  const safeKey = normalized || rawQuery.trim().toLowerCase();
  return {
    normalizedQuery: safeKey,
    queryHash: hashNormalizedSearchQuery(safeKey),
  };
}
