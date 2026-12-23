import type { Express } from 'express';
import type { DatabaseClient } from './data/database';
import { createCircleCleanupHook, FriendCircleRepository } from './data/friendCircleRepository';
import { FriendshipRepository } from './data/friendshipRepository';
import { createListShareCleanupHook, ListShareRepository } from './data/listShareRepository';
import { createSeriesShareCleanupHook, SeriesShareRepository } from './data/seriesShareRepository';
import { SeriesShareContextRepository } from './data/seriesShareContextRepository';
import type { TvmazeClient } from './data/tvmazeClient';
import { UserProfileRepository } from './data/userProfileRepository';
import { createFriendCircleRouter } from './routes/friendCircleRoutes';
import { createFriendshipRouter } from './routes/friendshipRoutes';
import { createSeriesShareRouter } from './routes/seriesShareRoutes';
import { createSharedListRouter } from './routes/sharedListRoutes';
import { createUserProfileRouter } from './routes/userProfileRoutes';
import { FriendCircleService } from './services/friendCircleService';
import { FriendshipRelationshipResolver } from './services/friendshipRelationshipResolver';
import { FriendshipService } from './services/friendshipService';
import type { SeriesAvailabilityService } from './services/seriesAvailabilityService';
import { SeriesShareContextService } from './services/seriesShareContextService';
import { SeriesShareService } from './services/seriesShareService';
import { SharedListService } from './services/sharedListService';
import { UserProfileService } from './services/userProfileService';

export type SocialRoutersContext = {
  db: DatabaseClient;
  tvmaze: TvmazeClient;
  availabilityService: SeriesAvailabilityService;
};

export function mountSocialRouters(app: Express, ctx: SocialRoutersContext): void {
  const { db, tvmaze, availabilityService } = ctx;
  const friendshipRepo = new FriendshipRepository(db);
  const profileRepo = new UserProfileRepository(db);
  const relationshipResolver = new FriendshipRelationshipResolver(friendshipRepo);
  const cleanupHooks = [createCircleCleanupHook(), createListShareCleanupHook(), createSeriesShareCleanupHook()];
  app.use('/api', createUserProfileRouter(new UserProfileService({ store: profileRepo, relationshipResolver })));
  app.use('/api', createFriendshipRouter(new FriendshipService({ store: friendshipRepo, cleanupHooks })));
  app.use('/api', createFriendCircleRouter(new FriendCircleService({ store: new FriendCircleRepository(db), friendshipStore: friendshipRepo })));
  app.use('/api', createSharedListRouter(new SharedListService({
    store: new ListShareRepository(db), friendshipStore: friendshipRepo, profileStore: profileRepo, relationshipResolver, tvmaze,
  })));
  const shareService = new SeriesShareService({ store: new SeriesShareRepository(db), friendshipStore: friendshipRepo, tvmaze });
  const contextService = new SeriesShareContextService({
    contextStore: new SeriesShareContextRepository(db), friendshipStore: friendshipRepo, tvmaze, availabilityService,
  });
  app.use('/api', createSeriesShareRouter(shareService, contextService));
}
