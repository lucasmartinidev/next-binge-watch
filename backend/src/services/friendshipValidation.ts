import { AppError } from '../types/error';
import type { ProfileRelationshipStatus, StoredLookupCandidate } from '../types/friendship';
import type { ViewerRelationshipKind } from '../types/userProfile';
import { canViewField } from './userProfileVisibility';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_INVITE_MESSAGE_LENGTH = 200;

type ConflictKey = 'friendships.userBlockedByMe' | 'friendships.alreadyFriends' | 'friendships.requestAlreadySent' | 'friendships.incomingRequestExists';
export const FRIENDSHIP_CONFLICT_BY_STATUS: Partial<Record<ProfileRelationshipStatus, ConflictKey>> = {
  blocked_by_me: 'friendships.userBlockedByMe',
  friends: 'friendships.alreadyFriends',
  pending_outgoing: 'friendships.requestAlreadySent',
  pending_incoming: 'friendships.incomingRequestExists',
};

export function buildLookupPreview(candidate: StoredLookupCandidate, kind: ViewerRelationshipKind) {
  return {
    displayName: canViewField(candidate.visibilityDisplayName, kind) ? candidate.displayName : null,
    avatarColor: canViewField(candidate.visibilityAvatar, kind) ? candidate.avatarColor : null,
  };
}

export function normalizeExactUsernameLookup(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'friendships.invalidUsernameLookup');
  }
  const trimmed = raw.trim();
  const withoutAt = trimmed.startsWith('@') ? trimmed.slice(1).trim() : trimmed;
  if (withoutAt.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'friendships.invalidUsernameLookup');
  }
  return withoutAt.toLowerCase();
}

export function validateUserId(raw: unknown): string {
  if (typeof raw !== 'string' || !UUID_REGEX.test(raw.trim())) {
    throw new AppError('VALIDATION_ERROR', 'friendships.invalidUserId');
  }
  return raw.trim();
}

export function validateRequestId(raw: unknown): string {
  if (typeof raw !== 'string' || !UUID_REGEX.test(raw.trim())) {
    throw new AppError('VALIDATION_ERROR', 'friendships.invalidRequestId');
  }
  return raw.trim();
}

export function validateInviteMessage(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'friendships.messageTooLong');
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > MAX_INVITE_MESSAGE_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'friendships.messageTooLong');
  }
  return trimmed;
}

export function validateSendRequestInput(
  senderId: string,
  body: unknown,
): { targetUserId: string; message: string | null } {
  const payload = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const targetUserId = validateUserId(payload.targetUserId);
  if (targetUserId === senderId) {
    throw new AppError('VALIDATION_ERROR', 'friendships.cannotTargetSelf');
  }
  return { targetUserId, message: validateInviteMessage(payload.message) };
}
