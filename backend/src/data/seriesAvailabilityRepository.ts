import { AppError } from '../types/error';
import type {
  CreateStoredSeriesAvailabilityInput,
  StoredSeriesAvailability,
  UpdateStoredSeriesAvailabilityInput,
} from '../types/seriesAvailability';
import type { DatabaseClient } from './database';
import {
  FIND_AVAILABILITY_BY_ID_SQL,
  INSERT_AVAILABILITY_SQL,
  LIST_AVAILABILITY_BY_SERIES_COUNTRY_SQL,
  LIST_AVAILABILITY_BY_SERIES_SQL,
  UPDATE_AVAILABILITY_SQL,
} from './seriesAvailabilityQueries';
import { mapSeriesAvailabilityRow } from './seriesAvailabilityRowMapper';

export type SeriesAvailabilityStore = {
  listBySeries(seriesId: number, viewerUserId?: string, countryCode?: string): Promise<StoredSeriesAvailability[]>;
  findByIdForSeries(seriesId: number, entryId: string): Promise<StoredSeriesAvailability | null>;
  create(input: CreateStoredSeriesAvailabilityInput): Promise<StoredSeriesAvailability>;
  update(input: UpdateStoredSeriesAvailabilityInput): Promise<StoredSeriesAvailability | null>;
  deleteById(seriesId: number, entryId: string): Promise<boolean>;
};

const PG_UNIQUE_VIOLATION = '23505';

function mapUniqueConstraintError(error: unknown): never {
  if (typeof error === 'object' && error !== null && (error as { code?: unknown }).code === PG_UNIQUE_VIOLATION) {
    throw new AppError('CONFLICT', 'seriesAvailability.duplicateOpenEntry');
  }
  throw error;
}

export class SeriesAvailabilityRepository implements SeriesAvailabilityStore {
  constructor(private readonly db: DatabaseClient) {}

  async listBySeries(seriesId: number, viewerUserId?: string, countryCode?: string): Promise<StoredSeriesAvailability[]> {
    const sql = countryCode ? LIST_AVAILABILITY_BY_SERIES_COUNTRY_SQL : LIST_AVAILABILITY_BY_SERIES_SQL;
    const params = countryCode ? [seriesId, viewerUserId ?? null, countryCode] : [seriesId, viewerUserId ?? null];
    const res = await this.db.query(sql, params);
    return res.rows.map((row) => mapSeriesAvailabilityRow(row as Record<string, unknown>));
  }

  async findByIdForSeries(seriesId: number, entryId: string): Promise<StoredSeriesAvailability | null> {
    const res = await this.db.query(FIND_AVAILABILITY_BY_ID_SQL, [seriesId, null, entryId]);
    return res.rows[0] ? mapSeriesAvailabilityRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async create(input: CreateStoredSeriesAvailabilityInput): Promise<StoredSeriesAvailability> {
    try {
      const res = await this.db.query(INSERT_AVAILABILITY_SQL, [
        input.id, input.seriesId, input.streamingServiceId, input.countryCode, input.availableFrom,
        input.availableTo, input.createdByUserId, input.dubbedLanguages, input.subtitleLanguages, input.subtitledOnly,
      ]);
      return mapSeriesAvailabilityRow(res.rows[0] as Record<string, unknown>);
    } catch (error: unknown) {
      mapUniqueConstraintError(error);
    }
  }

  async update(input: UpdateStoredSeriesAvailabilityInput): Promise<StoredSeriesAvailability | null> {
    try {
      const res = await this.db.query(UPDATE_AVAILABILITY_SQL, [
        input.streamingServiceId, input.countryCode, input.availableFrom, input.availableTo,
        new Date().toISOString(), input.updatedByUserId, input.entryId, input.seriesId,
        input.dubbedLanguages, input.subtitleLanguages, input.subtitledOnly,
      ]);
      return res.rows[0] ? mapSeriesAvailabilityRow(res.rows[0] as Record<string, unknown>) : null;
    } catch (error: unknown) {
      mapUniqueConstraintError(error);
    }
  }

  async deleteById(seriesId: number, entryId: string): Promise<boolean> {
    const res = await this.db.query(
      'DELETE FROM series_streaming_availability WHERE series_id = $1 AND id = $2',
      [seriesId, entryId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async listContributedSeriesIds(userId: string): Promise<number[]> {
    const res = await this.db.query<{ series_id: number }>(
      'SELECT DISTINCT series_id FROM series_streaming_availability WHERE created_by_user_id = $1',
      [userId],
    );
    return res.rows.map((row) => Number(row.series_id));
  }
}
