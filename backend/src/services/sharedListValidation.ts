import { AppError } from '../types/error';
import type { ListVisibility } from '../types/list';

const VALID_VISIBILITIES = new Set<string>(['private', 'selected', 'friends', 'public']);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateListVisibility(raw: unknown): ListVisibility {
  if (typeof raw !== 'string' || !VALID_VISIBILITIES.has(raw)) {
    throw new AppError('VALIDATION_ERROR', 'sharedLists.invalidVisibility');
  }
  return raw as ListVisibility;
}

export function validateRecipientUserIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    throw new AppError('VALIDATION_ERROR', 'sharedLists.invalidRecipients');
  }
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string' || !UUID_REGEX.test(item.trim())) {
      throw new AppError('VALIDATION_ERROR', 'sharedLists.invalidRecipients');
    }
    seen.add(item.trim());
  }
  return [...seen];
}

export function validateUpdateSharingBody(body: unknown): { visibility: ListVisibility; recipientUserIds: string[] } {
  const payload = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const visibility = validateListVisibility(payload.visibility);
  if (visibility !== 'selected') {
    return { visibility, recipientUserIds: [] };
  }
  const recipientUserIds = payload.recipientUserIds === undefined ? [] : validateRecipientUserIds(payload.recipientUserIds);
  return { visibility, recipientUserIds };
}

export function validateListParam(raw: unknown): string {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new AppError('NOT_FOUND', 'sharedLists.notFound');
  }
  return raw.trim();
}
