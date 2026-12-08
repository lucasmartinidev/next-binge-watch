import type { PoolClient } from 'pg';
import type {
  CreateStoredWatchStreamingInput,
  SeriesWatchStreaming,
  UpdateStoredWatchStreamingInput,
} from '../types/watchStreaming';
import type { DatabaseClient } from './database';
import {
  BATCH_LIST_WATCH_STREAMINGS_SQL,
  FIND_WATCH_STREAMING_SQL,
  INSERT_WATCH_STREAMING_SQL,
  LIST_WATCH_STREAMINGS_SQL,
  UPDATE_WATCH_STREAMING_SQL,
} from './watchStreamingQueries';
import { mapWatchStreamingRow } from './watchStreamingRowMapper';

export type WatchStreamingStore = {
  listBySeriesForUser(userId: string, seriesId: number): Promise<SeriesWatchStreaming[]>;
  listBySeriesIdsForUser(userId: string, seriesIds: number[]): Promise<Map<number, SeriesWatchStreaming[]>>;
  findByIdForUser(userId: string, seriesId: number, entryId: string): Promise<SeriesWatchStreaming | null>;
  create(input: CreateStoredWatchStreamingInput, dbClient?: PoolClient): Promise<SeriesWatchStreaming>;
  update(input: UpdateStoredWatchStreamingInput): Promise<SeriesWatchStreaming | null>;
  deleteForUser(userId: string, seriesId: number, entryId: string): Promise<boolean>;
};

export class WatchStreamingRepository implements WatchStreamingStore {
  constructor(private readonly db: DatabaseClient) {}

  async listBySeriesForUser(userId: string, seriesId: number): Promise<SeriesWatchStreaming[]> {
    const res = await this.db.query(LIST_WATCH_STREAMINGS_SQL, [userId, seriesId]);
    return res.rows.map((row) => mapWatchStreamingRow(row as Record<string, unknown>));
  }

  async listBySeriesIdsForUser(userId: string, seriesIds: number[]): Promise<Map<number, SeriesWatchStreaming[]>> {
    const grouped = new Map<number, SeriesWatchStreaming[]>();
    if (seriesIds.length === 0) return grouped;
    const res = await this.db.query(BATCH_LIST_WATCH_STREAMINGS_SQL, [userId, seriesIds]);
    for (const rawRow of res.rows) {
      const entry = mapWatchStreamingRow(rawRow as Record<string, unknown>);
      const bucket = grouped.get(entry.seriesId) ?? [];
      bucket.push(entry);
      grouped.set(entry.seriesId, bucket);
    }
    return grouped;
  }

  async findByIdForUser(userId: string, seriesId: number, entryId: string): Promise<SeriesWatchStreaming | null> {
    const res = await this.db.query(FIND_WATCH_STREAMING_SQL, [userId, seriesId, entryId]);
    return res.rows[0] ? mapWatchStreamingRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async create(input: CreateStoredWatchStreamingInput, dbClient?: PoolClient): Promise<SeriesWatchStreaming> {
    const executor = dbClient ?? this.db;
    const res = await executor.query(INSERT_WATCH_STREAMING_SQL, [
      input.id,
      input.userId,
      input.seriesId,
      input.streamingServiceId,
      input.watchStatus,
      input.startedAt,
      input.finishedAt,
    ]);
    return mapWatchStreamingRow(res.rows[0] as Record<string, unknown>);
  }

  async update(input: UpdateStoredWatchStreamingInput): Promise<SeriesWatchStreaming | null> {
    const res = await this.db.query(UPDATE_WATCH_STREAMING_SQL, [
      input.streamingServiceId,
      input.watchStatus,
      input.startedAt,
      input.finishedAt,
      new Date().toISOString(),
      input.entryId,
      input.userId,
      input.seriesId,
    ]);
    return res.rows[0] ? mapWatchStreamingRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async deleteForUser(userId: string, seriesId: number, entryId: string): Promise<boolean> {
    const res = await this.db.query(
      'DELETE FROM user_series_watch_streamings WHERE user_id = $1 AND series_id = $2 AND id = $3',
      [userId, seriesId, entryId],
    );
    return (res.rowCount ?? 0) > 0;
  }
}
