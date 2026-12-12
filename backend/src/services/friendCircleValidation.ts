import { AppError } from '../types/error';
import { FRIEND_CIRCLE_COLORS, type FriendCircleColor } from '../types/friendCircle';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_NAME_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 140;
const VALID_COLORS = new Set<string>(FRIEND_CIRCLE_COLORS);

export function validateCircleId(raw: unknown): string {
  if (typeof raw !== 'string' || !UUID_REGEX.test(raw.trim())) throw new AppError('VALIDATION_ERROR', 'circles.invalidId');
  return raw.trim();
}

export function validateCircleName(raw: unknown): string {
  if (typeof raw !== 'string') throw new AppError('VALIDATION_ERROR', 'circles.invalidName');
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_NAME_LENGTH) throw new AppError('VALIDATION_ERROR', 'circles.invalidName');
  return trimmed;
}

export function validateCircleColor(raw: unknown): FriendCircleColor {
  if (typeof raw !== 'string' || !VALID_COLORS.has(raw)) throw new AppError('VALIDATION_ERROR', 'circles.invalidColor');
  return raw as FriendCircleColor;
}

export function validateCircleDescription(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') throw new AppError('VALIDATION_ERROR', 'circles.descriptionTooLong');
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) throw new AppError('VALIDATION_ERROR', 'circles.descriptionTooLong');
  return trimmed;
}

export function validateCreateCircleInput(body: unknown): { name: string; color: FriendCircleColor; description: string | null } {
  const payload = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const color = payload.color === undefined ? 'cyan' : validateCircleColor(payload.color);
  return { name: validateCircleName(payload.name), color, description: validateCircleDescription(payload.description) };
}

export function validateUpdateCircleInput(body: unknown): { name?: string; color?: FriendCircleColor; description?: string | null } {
  const payload = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const patch: { name?: string; color?: FriendCircleColor; description?: string | null } = {};
  if ('name' in payload && payload.name !== undefined) patch.name = validateCircleName(payload.name);
  if ('color' in payload && payload.color !== undefined) patch.color = validateCircleColor(payload.color);
  if ('description' in payload) patch.description = validateCircleDescription(payload.description);
  if (Object.keys(patch).length === 0) throw new AppError('VALIDATION_ERROR', 'circles.invalidUpdate');
  return patch;
}

export function validateUuidArray(raw: unknown, errorKey: 'circles.invalidMemberIds' | 'circles.invalidCircleIds'): string[] {
  if (!Array.isArray(raw)) throw new AppError('VALIDATION_ERROR', errorKey);
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string' || !UUID_REGEX.test(item.trim())) throw new AppError('VALIDATION_ERROR', errorKey);
    seen.add(item.trim());
  }
  return [...seen];
}
