import type { DatabaseClient } from './database';
import {
  ALL_TVMAZE_CACHE_TABLES,
  TVMAZE_CACHE_TABLE_MAP,
  type TvmazeCacheEndpoint,
} from './tvmazeCacheTableMap';

export type CachedEntry<T> = {
  payload: T;
  fetchedAt: Date;
  expiresAt: Date;
  isExpired: boolean;
};

export type UpsertTvmazeCacheInput<T> = {
  endpoint: TvmazeCacheEndpoint;
  key: string | number;
  payload: T;
  ttlMs: number;
  normalizedQuery?: string;
};

type CacheRow<T> = {
  payload: T;
  fetched_at: Date;
  expires_at: Date;
};

export class TvmazeCacheRepository {
  constructor(private readonly db: DatabaseClient) {}

  async get<T>(endpoint: TvmazeCacheEndpoint, key: string | number): Promise<CachedEntry<T> | null> {
    const meta = TVMAZE_CACHE_TABLE_MAP[endpoint];
    const result = await this.db.query<CacheRow<T>>(
      `SELECT payload, fetched_at, expires_at FROM ${meta.table} WHERE ${meta.pkColumn} = $1`,
      [key],
    );
    const row = result.rows[0];
    if (!row) return null;
    const fetchedAt = new Date(row.fetched_at);
    const expiresAt = new Date(row.expires_at);
    return {
      payload: row.payload,
      fetchedAt,
      expiresAt,
      isExpired: expiresAt.getTime() <= Date.now(),
    };
  }

  async upsert<T>(input: UpsertTvmazeCacheInput<T>): Promise<void> {
    const meta = TVMAZE_CACHE_TABLE_MAP[input.endpoint];
    const expiresAt = new Date(Date.now() + input.ttlMs);
    if (meta.hasNormalizedQuery) {
      await this.db.query(
        `INSERT INTO ${meta.table} (${meta.pkColumn}, normalized_query, payload, fetched_at, expires_at)
         VALUES ($1, $2, $3::jsonb, NOW(), $4)
         ON CONFLICT (${meta.pkColumn})
         DO UPDATE SET normalized_query = EXCLUDED.normalized_query, payload = EXCLUDED.payload, fetched_at = NOW(), expires_at = EXCLUDED.expires_at`,
        [input.key, input.normalizedQuery ?? '', JSON.stringify(input.payload), expiresAt],
      );
      return;
    }
    await this.db.query(
      `INSERT INTO ${meta.table} (${meta.pkColumn}, payload, fetched_at, expires_at)
       VALUES ($1, $2::jsonb, NOW(), $3)
       ON CONFLICT (${meta.pkColumn})
       DO UPDATE SET payload = EXCLUDED.payload, fetched_at = NOW(), expires_at = EXCLUDED.expires_at`,
      [input.key, JSON.stringify(input.payload), expiresAt],
    );
  }

  async purgeExpired(staleRetentionMs: number): Promise<number> {
    const cutoff = new Date(Date.now() - staleRetentionMs);
    let totalDeleted = 0;
    for (const table of ALL_TVMAZE_CACHE_TABLES) {
      const result = await this.db.query(`DELETE FROM ${table} WHERE expires_at < $1`, [cutoff]);
      totalDeleted += result.rowCount ?? 0;
    }
    return totalDeleted;
  }
}
