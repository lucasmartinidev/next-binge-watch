# Implementation task summary for TVmaze PostgreSQL JSONB Cache, Deduplication & Rate Limiter

## Tasks

- [x] 1.0 Create PostgreSQL JSONB migration for all 9 TVmaze cache tables and update test database reset
- [ ] 2.0 Implement search query normalization/hashing, TVmaze credit pre-sorting, and cache `.env` config
- [ ] 3.0 Implement proactive outbound `TvmazeRateLimiter` with bounded FIFO queue and global 429 cooldown
- [ ] 4.0 Implement `TvmazeCacheRepository` and `CacheCleanupScheduler` for PostgreSQL JSONB persistence and purging
- [ ] 5.0 Wire Postgres cache, normalized single-flight deduplication, rate limiter, stale-if-error, and graceful shutdown
- [ ] 6.0 Add end-to-end integration and Playwright tests verifying restart persistence, burst deduplication, and resilience
