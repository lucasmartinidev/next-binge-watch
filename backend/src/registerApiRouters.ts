import type { Express } from 'express';
import type { AppDependencies } from './app';
import { loadTvmazeCacheConfig } from './config/tvmazeCacheConfig';
import { ListMembershipRepository } from './data/listMembershipRepository';
import { PreferencesRepository } from './data/preferencesRepository';
import { SeriesAvailabilityRepository } from './data/seriesAvailabilityRepository';
import { SessionRepository } from './data/sessionRepository';
import { StreamingServiceRepository } from './data/streamingServiceRepository';
import { SubscriptionRepository } from './data/subscriptionRepository';
import { TvmazeCacheRepository } from './data/tvmazeCacheRepository';
import { TvmazeClient } from './data/tvmazeClient';
import { TvmazeRateLimiter } from './data/tvmazeRateLimiter';
import { PostgresUserCacheInvalidator } from './data/userCacheInvalidator';
import { UserListRepository } from './data/userListRepository';
import { UserResponseCacheRepository } from './data/userResponseCacheRepository';
import { mountSocialRouters } from './mountSocialRouters';
import { UserRepository } from './data/userRepository';
import { WatchedEpisodeRepository } from './data/watchedEpisodeRepository';
import { WatchStreamingRepository } from './data/watchStreamingRepository';
import { WatchlistRepository } from './data/watchlistRepository';
import { attachOptionalAuth } from './routes/authMiddleware';
import { createAuthRouter } from './routes/authRoutes';
import { createCollaborationRouter } from './routes/collaborationRoutes';
import { createHealthRouter } from './routes/healthRoutes';
import { createListRouter } from './routes/listRoutes';
import { createPersonRouter } from './routes/personRoutes';
import { createPreferencesRouter } from './routes/preferencesRoutes';
import { createRecommendationRouter } from './routes/recommendationRoutes';
import { createSearchRouter } from './routes/searchRoutes';
import { createSeriesAvailabilityRouter } from './routes/seriesAvailabilityRoutes';
import { createSeriesRouter } from './routes/seriesRoutes';
import { createStreamingServiceRouter } from './routes/streamingServiceRoutes';
import { createSubscriptionRouter } from './routes/subscriptionRoutes';
import { createUserRouter } from './routes/userRoutes';
import { createWatchStreamingRouter } from './routes/watchStreamingRoutes';
import { createWatchlistRouter } from './routes/watchlistRoutes';
import { AuthService } from './services/authService';
import { CollaborationService } from './services/collaborationService';
import { EpisodeTrackingService } from './services/episodeTrackingService';
import { ListMembershipService } from './services/listMembershipService';
import { PasswordService } from './services/passwordService';
import { PersonService } from './services/personService';
import { PreferencesService } from './services/preferencesService';
import { RecommendationService } from './services/recommendationService';
import { SearchService } from './services/searchService';
import { SeriesAvailabilityService } from './services/seriesAvailabilityService';
import { SeriesService } from './services/seriesService';
import { StreamingServiceService } from './services/streamingServiceService';
import { SubscriptionService } from './services/subscriptionService';
import { UserListService } from './services/userListService';
import { UserManagementService } from './services/userManagementService';
import { WatchStreamingService } from './services/watchStreamingService';
import { WatchlistService } from './services/watchlistService';

const DEFAULT_TVMAZE_URL = 'https://api.tvmaze.com';
const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_TTL_DAYS = 7;

function mountStreamingRouters(app: Express, deps: AppDependencies, ctx: { watchlistRepo: WatchlistRepository; tvmaze: TvmazeClient; cacheInvalidator: PostgresUserCacheInvalidator }) {
  const streamingServiceRepo = new StreamingServiceRepository(deps.db);
  const availabilityRepo = new SeriesAvailabilityRepository(deps.db);
  const watchStreamingService = new WatchStreamingService({ store: new WatchStreamingRepository(deps.db), streamingServiceStore: streamingServiceRepo, watchlistRepo: ctx.watchlistRepo }).withCacheInvalidator(ctx.cacheInvalidator);
  const seriesAvailabilityService = new SeriesAvailabilityService({ store: availabilityRepo, streamingServiceStore: streamingServiceRepo, tvmaze: ctx.tvmaze, cacheInvalidator: ctx.cacheInvalidator });
  app.use('/api', createStreamingServiceRouter(new StreamingServiceService(streamingServiceRepo, ctx.cacheInvalidator)));
  app.use('/api', createSubscriptionRouter(new SubscriptionService({ store: new SubscriptionRepository(deps.db), streamingServiceStore: streamingServiceRepo, cacheInvalidator: ctx.cacheInvalidator })));
  app.use('/api', createWatchStreamingRouter(watchStreamingService));
  app.use('/api', createSeriesAvailabilityRouter(seriesAvailabilityService));
  return { watchStreamingService, seriesAvailabilityService, availabilityRepo };
}

export function registerApiRouters(app: Express, deps: AppDependencies): void {
  const cacheConfig = deps.tvmazeCache ?? loadTvmazeCacheConfig();
  const rateLimiter = new TvmazeRateLimiter({
    maxRequests: cacheConfig.rateLimitMax,
    windowMs: cacheConfig.rateLimitWindowMs,
    maxQueue: cacheConfig.rateLimitMaxQueue,
    queueWaitMs: cacheConfig.rateLimitQueueWaitMs,
  });
  const tvmazeClient = new TvmazeClient({
    baseUrl: deps.tvmazeBaseUrl ?? DEFAULT_TVMAZE_URL,
    timeoutMs: deps.tvmazeTimeoutMs ?? DEFAULT_TIMEOUT_MS,
    cacheStore: new TvmazeCacheRepository(deps.db),
    rateLimiter,
    searchTtlMs: cacheConfig.searchTtlMs,
    entityTtlMs: cacheConfig.entityTtlMs,
    fetchFn: deps.fetchFn,
  });
  const passwordService = new PasswordService(deps.auth?.saltPepper ?? 'dev-pepper', deps.auth?.bcryptRounds ?? 10);
  const userRepo = new UserRepository(deps.db);
  const sessionRepo = new SessionRepository(deps.db);
  const sessionTtlDays = deps.auth?.sessionTtlDays ?? DEFAULT_TTL_DAYS;
  const authService = new AuthService({ userRepo, sessionRepo, passwordService, sessionTtlDays });
  const watchlistRepo = new WatchlistRepository(deps.db);
  const watchedEpisodeRepo = new WatchedEpisodeRepository(deps.db);
  const userListRepo = new UserListRepository(deps.db);
  const membershipRepo = new ListMembershipRepository(deps.db);
  app.use(createHealthRouter(deps.db));
  app.use('/api', attachOptionalAuth(authService));
  const userCacheRepo = new UserResponseCacheRepository(deps.db);
  const cacheInvalidator = new PostgresUserCacheInvalidator(userCacheRepo);
  const { watchStreamingService, seriesAvailabilityService, availabilityRepo } = mountStreamingRouters(app, deps, { watchlistRepo, tvmaze: tvmazeClient, cacheInvalidator });
  const membershipService = new ListMembershipService({ userListRepo, membershipRepo, watchlistRepo, watchedEpisodeRepo, tvmaze: tvmazeClient }).withWatchStreamingService(watchStreamingService).withCacheInvalidator(cacheInvalidator);
  const watchlistService = new WatchlistService(tvmazeClient, watchlistRepo, watchedEpisodeRepo).withMembershipService(membershipService).withWatchStreamingService(watchStreamingService).withCacheInvalidator(cacheInvalidator);
  const userListService = new UserListService({ userListRepo, membershipRepo, watchlistService, watchedEpisodeRepo, tvmaze: tvmazeClient, membershipService }).withCacheInvalidator(cacheInvalidator);
  app.use('/api', createAuthRouter({ authService, sessionTtlDays, isProduction: deps.auth?.isProduction ?? false }));
  app.use('/api', createUserRouter(new UserManagementService({ userRepo, sessionRepo, passwordService, cacheInvalidator, listContributedSeriesIds: (uid) => availabilityRepo.listContributedSeriesIds(uid) })));
  mountSocialRouters(app, deps.db, tvmazeClient);
  app.use('/api', createSearchRouter(new SearchService(tvmazeClient, watchlistRepo, membershipService).withUserCache(userCacheRepo, cacheConfig.userResponseTtlMs)));
  app.use('/api', createSeriesRouter(new SeriesService(tvmazeClient, watchlistRepo, watchedEpisodeRepo).withMembershipService(membershipService).withWatchStreamingService(watchStreamingService).withAvailabilityService(seriesAvailabilityService).withUserCache(userCacheRepo, cacheConfig.userResponseTtlMs)));
  app.use('/api', createPersonRouter(new PersonService(tvmazeClient, membershipService).withUserCache(userCacheRepo, cacheConfig.userResponseTtlMs)));
  app.use('/api', createWatchlistRouter(watchlistService, new EpisodeTrackingService(tvmazeClient, watchlistRepo, watchedEpisodeRepo).withCacheInvalidator(cacheInvalidator)));
  app.use('/api', createListRouter(userListService, membershipService));
  app.use('/api', createRecommendationRouter(new RecommendationService(tvmazeClient, watchlistRepo, watchedEpisodeRepo).withMembershipService(membershipService)));
  app.use('/api', createCollaborationRouter(new CollaborationService(tvmazeClient, membershipService)));
  app.use('/api', createPreferencesRouter(new PreferencesService(new PreferencesRepository(deps.db))));
}
