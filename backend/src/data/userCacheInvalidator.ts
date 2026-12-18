import { logger } from '../config/logger';
import type { SeriesPersonalStateChangeInput, UserCacheInvalidator } from '../types/cache';
import type { UserResponseCacheRepository } from './userResponseCacheRepository';

export class PostgresUserCacheInvalidator implements UserCacheInvalidator {
  constructor(private readonly repo: UserResponseCacheRepository) {}

  async onSeriesPersonalStateChanged(input: SeriesPersonalStateChangeInput): Promise<void> {
    let deletedCount = await this.repo.deleteSeriesForUser(input.userId, input.seriesId);
    if (input.affectsBadges) {
      deletedCount += await this.repo.deleteSeriesBadgesForUser(input.userId, input.seriesId);
    }
    logger.info('User response cache invalidated', { scope: 'series_personal', userId: input.userId, seriesId: input.seriesId, affectsBadges: input.affectsBadges, deletedCount });
  }

  async onPersonListMembershipChanged(userId: string, personId: number): Promise<void> {
    const deletedCount = await this.repo.deletePersonBadgesForUser(userId, personId);
    logger.info('User response cache invalidated', { scope: 'person_membership', userId, personId, deletedCount });
  }

  async onUserListMetadataChanged(userId: string): Promise<void> {
    const deletedCount = await this.repo.deleteAllForUser(userId);
    logger.info('User response cache invalidated', { scope: 'user_list_metadata', userId, deletedCount });
  }

  async onUserSubscriptionsChanged(userId: string): Promise<void> {
    const deletedCount = await this.repo.deleteAllSeriesForUser(userId);
    logger.info('User response cache invalidated', { scope: 'user_subscriptions', userId, deletedCount });
  }

  async onSeriesAvailabilityChanged(seriesId: number): Promise<void> {
    const deletedCount = await this.repo.deleteSeriesForAllUsers(seriesId);
    logger.info('User response cache invalidated', { scope: 'series_availability', seriesId, deletedCount });
  }

  async onGlobalStreamingServiceChanged(): Promise<void> {
    const deletedCount = await this.repo.deleteAllSeriesGlobal();
    logger.info('User response cache invalidated', { scope: 'global_streaming_catalog', deletedCount });
  }

  async onUserRoleChanged(userId: string): Promise<void> {
    const deletedCount = await this.repo.deleteAllSeriesForUser(userId);
    logger.info('User response cache invalidated', { scope: 'user_role', userId, deletedCount });
  }

  async onUserDeleted(userId: string, contributedSeriesIds: number[]): Promise<void> {
    const deletedCount = await this.repo.deleteSeriesIdsForAllUsers(contributedSeriesIds);
    logger.info('User response cache invalidated', { scope: 'user_deleted', userId, contributedCount: contributedSeriesIds.length, deletedCount });
  }
}
