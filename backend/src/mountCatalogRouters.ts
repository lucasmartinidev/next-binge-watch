import type { Express } from 'express';
import type { DatabaseClient } from './data/database';
import type { ListMembershipRepository } from './data/listMembershipRepository';
import { PreferencesRepository } from './data/preferencesRepository';
import type { TvmazeClient } from './data/tvmazeClient';
import type { PostgresUserCacheInvalidator } from './data/userCacheInvalidator';
import type { UserListRepository } from './data/userListRepository';
import type { UserResponseCacheRepository } from './data/userResponseCacheRepository';
import type { WatchedEpisodeRepository } from './data/watchedEpisodeRepository';
import type { WatchlistRepository } from './data/watchlistRepository';
import { createCollaborationRouter } from './routes/collaborationRoutes';
import { createListRouter } from './routes/listRoutes';
import { createPersonRouter } from './routes/personRoutes';
import { createPreferencesRouter } from './routes/preferencesRoutes';
import { createRecommendationRouter } from './routes/recommendationRoutes';
import { createSearchRouter } from './routes/searchRoutes';
import { createSeriesRouter } from './routes/seriesRoutes';
import { createWatchlistRouter } from './routes/watchlistRoutes';
import { CollaborationService } from './services/collaborationService';
import { EpisodeTrackingService } from './services/episodeTrackingService';
import { ListMembershipService } from './services/listMembershipService';
import { PersonService } from './services/personService';
import { PreferencesService } from './services/preferencesService';
import { RecommendationService } from './services/recommendationService';
import { SearchService } from './services/searchService';
import type { SeriesAvailabilityService } from './services/seriesAvailabilityService';
import { SeriesService } from './services/seriesService';
import { UserListService } from './services/userListService';
import type { WatchStreamingService } from './services/watchStreamingService';
import { WatchlistService } from './services/watchlistService';

export type CatalogRouterContext = {
  db: DatabaseClient;
  tvmaze: TvmazeClient;
  watchlistRepo: WatchlistRepository;
  watchedEpisodeRepo: WatchedEpisodeRepository;
  userListRepo: UserListRepository;
  membershipRepo: ListMembershipRepository;
  userCacheRepo: UserResponseCacheRepository;
  cacheInvalidator: PostgresUserCacheInvalidator;
  watchStreamingService: WatchStreamingService;
  seriesAvailabilityService: SeriesAvailabilityService;
  userResponseTtlMs: number;
};

export function mountCatalogRouters(app: Express, ctx: CatalogRouterContext): void {
  const { db, tvmaze, watchlistRepo, watchedEpisodeRepo, userListRepo, membershipRepo, userCacheRepo, cacheInvalidator } = ctx;
  const membershipService = new ListMembershipService({ userListRepo, membershipRepo, watchlistRepo, watchedEpisodeRepo, tvmaze })
    .withWatchStreamingService(ctx.watchStreamingService).withCacheInvalidator(cacheInvalidator);
  const watchlistService = new WatchlistService(tvmaze, watchlistRepo, watchedEpisodeRepo)
    .withMembershipService(membershipService).withWatchStreamingService(ctx.watchStreamingService).withCacheInvalidator(cacheInvalidator);
  const userListService = new UserListService({ userListRepo, membershipRepo, watchlistService, watchedEpisodeRepo, tvmaze, membershipService })
    .withCacheInvalidator(cacheInvalidator);
  const episodeTrackingService = new EpisodeTrackingService(tvmaze, watchlistRepo, watchedEpisodeRepo).withCacheInvalidator(cacheInvalidator);
  app.use('/api', createSearchRouter(new SearchService(tvmaze, watchlistRepo, membershipService).withUserCache(userCacheRepo, ctx.userResponseTtlMs)));
  app.use('/api', createSeriesRouter(new SeriesService(tvmaze, watchlistRepo, watchedEpisodeRepo)
    .withMembershipService(membershipService).withWatchStreamingService(ctx.watchStreamingService)
    .withAvailabilityService(ctx.seriesAvailabilityService).withUserCache(userCacheRepo, ctx.userResponseTtlMs)));
  app.use('/api', createPersonRouter(new PersonService(tvmaze, membershipService).withUserCache(userCacheRepo, ctx.userResponseTtlMs)));
  app.use('/api', createWatchlistRouter(watchlistService, episodeTrackingService));
  app.use('/api', createListRouter(userListService, membershipService));
  app.use('/api', createRecommendationRouter(new RecommendationService(tvmaze, watchlistRepo, watchedEpisodeRepo).withMembershipService(membershipService)));
  app.use('/api', createCollaborationRouter(new CollaborationService(tvmaze, membershipService)));
  app.use('/api', createPreferencesRouter(new PreferencesService(new PreferencesRepository(db))));
}

