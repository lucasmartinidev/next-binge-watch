import { AppError } from '../types/error';
import type { CreateSeriesShareInput } from '../types/seriesShare';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_RECIPIENTS = 50;
const MAX_NOTE_LENGTH = 280;

export function validateSeriesId(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw <= 0) {
    throw new AppError('VALIDATION_ERROR', 'seriesShares.invalidSeriesId');
  }
  return raw;
}

export function validateShareRecipients(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'seriesShares.invalidRecipients');
  }
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string' || !UUID_REGEX.test(item.trim())) {
      throw new AppError('VALIDATION_ERROR', 'seriesShares.invalidRecipients');
    }
    seen.add(item.trim());
  }
  if (seen.size === 0 || seen.size > MAX_RECIPIENTS) {
    throw new AppError('VALIDATION_ERROR', 'seriesShares.invalidRecipients');
  }
  return [...seen];
}

export function validateShareNote(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'seriesShares.noteTooLong');
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > MAX_NOTE_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'seriesShares.noteTooLong');
  }
  return trimmed;
}

export function validateShareIdParam(raw: unknown): string {
  if (typeof raw !== 'string' || !UUID_REGEX.test(raw.trim())) {
    throw new AppError('VALIDATION_ERROR', 'seriesShares.invalidShareId');
  }
  return raw.trim();
}

export function validateCreateSeriesShareBody(body: unknown): CreateSeriesShareInput {
  const payload = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  return {
    seriesId: validateSeriesId(payload.seriesId),
    recipientUserIds: validateShareRecipients(payload.recipientUserIds),
    note: validateShareNote(payload.note),
  };
}
