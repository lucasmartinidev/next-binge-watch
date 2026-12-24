import type { Express } from 'express';
import type { AppDependencies } from './app';
import { loadTvmazeCacheConfig, type TvmazeCacheConfig } from './config/tvmazeCacheConfig';
import { ListMembershipRepository } from './data/listMembershipRepository';
import { SeriesAvailabilityRepository } from './data/seriesAvailabilityRepository';
import { SessionRepository } from './data/sessionRepository';
import { StreamingServiceRepository } from './data/streamingServiceRepository';
import { SubscriptionRepository } from './data/subscriptionRepository';
import { TvmazeCacheRepository } from './data/tvmazeCacheRepository';
import { TvmazeClient } from './data/tvmazeClient';
import { TvmazeRateLimiter } from './data/tvmazeRateLimiter';
import { PostgresUserCacheInvalidator } from './data/userCacheInvalidator';
import { UserListRepository } from './data/userListRepository';
import { UserRepository } from './data/userRepository';
import { UserResponseCacheRepository } from './data/userResponseCacheRepository';
import { WatchedEpisodeRepository } from './data/watchedEpisodeRepository';
import { WatchStreamingRepository } from './data/watchStreamingRepository';
import { WatchlistRepository } from './data/watchlistRepository';
import { mountCatalogRouters } from './mountCatalogRouters';
import { mountSocialRouters } from './mountSocialRouters';
import { attachOptionalAuth } from './routes/authMiddleware';
import { createAuthRouter } from './routes/authRoutes';
import { createHealthRouter } from './routes/healthRoutes';
import { createSeriesAvailabilityRouter } from './routes/seriesAvailabilityRoutes';
import { createStreamingServiceRouter } from './routes/streamingServiceRoutes';
import { createSubscriptionRouter } from './routes/subscriptionRoutes';
import { createUserRouter } from './routes/userRoutes';
import { createWatchStreamingRouter } from './routes/watchStreamingRoutes';
import { AuthService } from './services/authService';
import { PasswordService } from './services/passwordService';
import { SeriesAvailabilityService } from './services/seriesAvailabilityService';
import { StreamingServiceService } from './services/streamingServiceService';
import { SubscriptionService } from './services/subscriptionService';
import { UserManagementService } from './services/userManagementService';
import { WatchStreamingService } from './services/watchStreamingService';

const DEFAULT_TVMAZE_URL = 'https://api.tvmaze.com';
const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_TTL_DAYS = 7;
const DEFAULT_BCRYPT_ROUNDS = 10;

function createTvmazeClient(deps: AppDependencies, cacheConfig: TvmazeCacheConfig): TvmazeClient {
  const rateLimiter = deps.rateLimiter ?? new TvmazeRateLimiter({
    maxRequests: cacheConfig.rateLimitMax,
    windowMs: cacheConfig.rateLimitWindowMs,
    maxQueue: cacheConfig.rateLimitMaxQueue,
    queueWaitMs: cacheConfig.rateLimitQueueWaitMs,
  });
  return new TvmazeClient({
    baseUrl: deps.tvmazeBaseUrl ?? DEFAULT_TVMAZE_URL,
    timeoutMs: deps.tvmazeTimeoutMs ?? DEFAULT_TIMEOUT_MS,
    cacheStore: new TvmazeCacheRepository(deps.db),
    rateLimiter,
    searchTtlMs: cacheConfig.searchTtlMs,
    entityTtlMs: cacheConfig.entityTtlMs,
    fetchFn: deps.fetchFn,
  });
}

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
  const tvmaze = createTvmazeClient(deps, cacheConfig);
  const passwordService = new PasswordService(deps.auth?.saltPepper ?? 'dev-pepper', deps.auth?.bcryptRounds ?? DEFAULT_BCRYPT_ROUNDS);
  const userRepo = new UserRepository(deps.db);
  const sessionRepo = new SessionRepository(deps.db);
  const sessionTtlDays = deps.auth?.sessionTtlDays ?? DEFAULT_TTL_DAYS;
  const authService = new AuthService({ userRepo, sessionRepo, passwordService, sessionTtlDays });
  const watchlistRepo = new WatchlistRepository(deps.db);
  const userCacheRepo = new UserResponseCacheRepository(deps.db);
  const cacheInvalidator = new PostgresUserCacheInvalidator(userCacheRepo);
  app.use(createHealthRouter(deps.db));
  app.use('/api', attachOptionalAuth(authService));
  const { watchStreamingService, seriesAvailabilityService, availabilityRepo } = mountStreamingRouters(app, deps, { watchlistRepo, tvmaze, cacheInvalidator });
  app.use('/api', createAuthRouter({ authService, sessionTtlDays, isProduction: deps.auth?.isProduction ?? false }));
  app.use('/api', createUserRouter(new UserManagementService({ userRepo, sessionRepo, passwordService, cacheInvalidator, listContributedSeriesIds: (uid) => availabilityRepo.listContributedSeriesIds(uid) })));
  mountSocialRouters(app, { db: deps.db, tvmaze, availabilityService: seriesAvailabilityService });
  mountCatalogRouters(app, {
    db: deps.db, tvmaze, watchlistRepo, watchedEpisodeRepo: new WatchedEpisodeRepository(deps.db),
    userListRepo: new UserListRepository(deps.db), membershipRepo: new ListMembershipRepository(deps.db),
    userCacheRepo, cacheInvalidator, watchStreamingService, seriesAvailabilityService,
    userResponseTtlMs: cacheConfig.userResponseTtlMs,
  });
}
