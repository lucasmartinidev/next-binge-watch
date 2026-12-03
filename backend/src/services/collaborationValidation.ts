import { AppError } from '../types/error';

export const MIN_COLLABORATION_PEOPLE = 2;
export const MAX_COLLABORATION_PEOPLE = 8;
export const DEFAULT_SUGGEST_LIMIT = 10;
export const MAX_SUGGEST_LIMIT = 10;
const MAX_QUERY_LENGTH = 100;

export function parseSuggestQuery(raw: unknown): string {
  const query = typeof raw === 'string' ? raw.trim() : '';
  if (query.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'search.queryRequired');
  }
  if (query.length > MAX_QUERY_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'search.queryTooLong');
  }
  return query;
}

export function parseSuggestLimit(raw: unknown): number {
  if (raw === undefined || raw === '') {
    return DEFAULT_SUGGEST_LIMIT;
  }
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.invalidLimit');
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_SUGGEST_LIMIT) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.invalidLimit');
  }
  return parsed;
}

function parsePositivePersonId(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw <= 0) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.invalidPersonIds');
  }
  return raw;
}

export function validateCollaborationPersonIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.invalidPersonIds');
  }
  if (raw.length < MIN_COLLABORATION_PEOPLE) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.minPeopleRequired');
  }
  if (raw.length > MAX_COLLABORATION_PEOPLE) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.maxPeopleExceeded');
  }
  const parsed = raw.map(parsePositivePersonId);
  if (new Set(parsed).size !== parsed.length) {
    throw new AppError('VALIDATION_ERROR', 'collaborations.duplicatePeople');
  }
  return parsed;
}
