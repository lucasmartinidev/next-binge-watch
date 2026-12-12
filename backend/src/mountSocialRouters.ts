import type { Express } from 'express';
import type { DatabaseClient } from './data/database';
import { createCircleCleanupHook, FriendCircleRepository } from './data/friendCircleRepository';
import { FriendshipRepository } from './data/friendshipRepository';
import { UserProfileRepository } from './data/userProfileRepository';
import { createFriendCircleRouter } from './routes/friendCircleRoutes';
import { createFriendshipRouter } from './routes/friendshipRoutes';
import { createUserProfileRouter } from './routes/userProfileRoutes';
import { FriendCircleService } from './services/friendCircleService';
import { FriendshipRelationshipResolver } from './services/friendshipRelationshipResolver';
import { FriendshipService } from './services/friendshipService';
import { UserProfileService } from './services/userProfileService';

export function mountSocialRouters(app: Express, db: DatabaseClient): void {
  const friendshipRepo = new FriendshipRepository(db);
  const circleRepo = new FriendCircleRepository(db);
  const relationshipResolver = new FriendshipRelationshipResolver(friendshipRepo);
  app.use('/api', createUserProfileRouter(new UserProfileService({ store: new UserProfileRepository(db), relationshipResolver })));
  app.use('/api', createFriendshipRouter(new FriendshipService({ store: friendshipRepo, cleanupHooks: [createCircleCleanupHook()] })));
  app.use('/api', createFriendCircleRouter(new FriendCircleService({ store: circleRepo, friendshipStore: friendshipRepo })));
}
