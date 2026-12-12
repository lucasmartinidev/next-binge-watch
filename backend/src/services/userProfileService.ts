import { logger } from '../config/logger';
import type { UserProfileStore } from '../data/userProfileRepository';
import { AppError } from '../types/error';
import type { ProfileRelationshipSummary } from '../types/friendship';
import type {
  OwnerUserProfile,
  StoredUserProfileRecord,
  UpdateUserProfileInput,
  UserProfile,
  ViewerRelationshipResolver,
} from '../types/userProfile';
import { normalizeUsernameLookup, validateProfileUpdate } from './userProfileValidation';
import {
  buildBlockedPublicProfile,
  buildOwnerProfile,
  buildPublicProfile,
  canViewField,
  DEFAULT_RELATIONSHIP_SUMMARY,
  DEFAULT_VIEWER_RELATIONSHIP_RESOLVER,
} from './userProfileVisibility';

export type GetProfileByUsernameInput = {
  viewerUserId: string;
  username: string;
};

export type UserProfileServiceDeps = {
  store: UserProfileStore;
  relationshipResolver?: ViewerRelationshipResolver;
};

const FALLBACK_BLOCKED_RELATIONSHIP: ProfileRelationshipSummary = {
  status: 'blocked_by_me',
  requestId: null,
  message: null,
  createdAt: null,
};

export class UserProfileService {
  private readonly relationshipResolver: ViewerRelationshipResolver;

  constructor(private readonly deps: UserProfileServiceDeps) {
    this.relationshipResolver = deps.relationshipResolver ?? DEFAULT_VIEWER_RELATIONSHIP_RESOLVER;
  }

  async getOwnProfile(userId: string): Promise<OwnerUserProfile> {
    const record = await this.deps.store.findByUserId(userId);
    if (!record || !record.isActive) {
      throw new AppError('NOT_FOUND', 'profile.notFound');
    }
    return this.loadOwnerProfile(record);
  }

  async getProfileByUsername(input: GetProfileByUsernameInput): Promise<UserProfile> {
    const lowerUsername = normalizeUsernameLookup(input.username);
    if (!lowerUsername) {
      throw new AppError('NOT_FOUND', 'profile.notFound');
    }
    const record = await this.deps.store.findByLowerUsername(lowerUsername);
    if (!record || !record.isActive) {
      throw new AppError('NOT_FOUND', 'profile.notFound');
    }
    const resolved = await this.relationshipResolver.resolve(input.viewerUserId, record.userId);
    if (resolved.kind === 'blocked_by_target') {
      throw new AppError('NOT_FOUND', 'profile.notFound');
    }
    if (resolved.kind === 'owner') {
      return this.loadOwnerProfile(record);
    }
    if (resolved.kind === 'blocked_by_me') {
      return buildBlockedPublicProfile(record, resolved.relationship ?? FALLBACK_BLOCKED_RELATIONSHIP);
    }
    return this.loadPublicProfile(record, resolved.kind, resolved.relationship ?? DEFAULT_RELATIONSHIP_SUMMARY);
  }

  async updateOwnProfile(userId: string, input: UpdateUserProfileInput): Promise<OwnerUserProfile> {
    const patch = validateProfileUpdate(input);
    const updated = await this.deps.store.updateForUser(userId, patch);
    if (!updated || !updated.isActive) {
      throw new AppError('NOT_FOUND', 'profile.notFound');
    }
    logger.info('User updated profile', { userId, updatedFields: Object.keys(patch) });
    return this.loadOwnerProfile(updated);
  }

  private async loadOwnerProfile(record: StoredUserProfileRecord): Promise<OwnerUserProfile> {
    const [stats, subscriptions] = await Promise.all([
      this.deps.store.getWatchingStats(record.userId),
      this.deps.store.listActiveSubscriptions(record.userId),
    ]);
    return buildOwnerProfile(record, { stats, subscriptions });
  }

  private async loadPublicProfile(
    record: StoredUserProfileRecord,
    kind: 'friend' | 'authenticated',
    relationship: ProfileRelationshipSummary,
  ): Promise<UserProfile> {
    const showStats = canViewField(record.visibility.stats, kind);
    const showSubscriptions = canViewField(record.visibility.subscriptions, kind);
    const [stats, subscriptions] = await Promise.all([
      showStats ? this.deps.store.getWatchingStats(record.userId) : Promise.resolve(null),
      showSubscriptions ? this.deps.store.listActiveSubscriptions(record.userId) : Promise.resolve(null),
    ]);
    return buildPublicProfile(record, { stats, subscriptions }, { kind, relationship });
  }
}
