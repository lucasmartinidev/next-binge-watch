import type {
  AdminListStreamingServicesFilter,
  CreateStoredStreamingServiceInput,
  StreamingService,
  StreamingServiceStore,
  UpdateStoredStreamingServicePatch,
} from '../types/streamingService';
import type { DatabaseClient } from './database';
import {
  buildAdminWhereClause,
  mapStreamingServiceRow,
  rethrowStreamingPgConflict,
} from './streamingServiceRowMapper';

export class StreamingServiceRepository implements StreamingServiceStore {
  constructor(private readonly db: DatabaseClient) {}

  async listActive(): Promise<StreamingService[]> {
    const result = await this.db.query(
      'SELECT * FROM streaming_services WHERE is_active = TRUE ORDER BY LOWER(name) ASC',
    );
    return result.rows.map((row) => mapStreamingServiceRow(row as Record<string, unknown>));
  }

  async listAdmin(filter: AdminListStreamingServicesFilter): Promise<StreamingService[]> {
    const { clause, params } = buildAdminWhereClause(filter);
    const result = await this.db.query(
      `SELECT * FROM streaming_services ${clause} ORDER BY is_active DESC, LOWER(name) ASC`,
      params,
    );
    return result.rows.map((row) => mapStreamingServiceRow(row as Record<string, unknown>));
  }

  async findById(id: string): Promise<StreamingService | null> {
    const result = await this.db.query('SELECT * FROM streaming_services WHERE id = $1', [id]);
    return result.rows[0] ? mapStreamingServiceRow(result.rows[0] as Record<string, unknown>) : null;
  }

  async findByLowerName(lowerName: string): Promise<StreamingService | null> {
    const result = await this.db.query('SELECT * FROM streaming_services WHERE LOWER(name) = $1 LIMIT 1', [lowerName]);
    return result.rows[0] ? mapStreamingServiceRow(result.rows[0] as Record<string, unknown>) : null;
  }

  async create(input: CreateStoredStreamingServiceInput): Promise<StreamingService> {
    try {
      const result = await this.db.query(
        `INSERT INTO streaming_services (id, name, website_url, logo_url, countries, is_active)
         VALUES ($1, $2, $3, $4, $5::text[], TRUE) RETURNING *`,
        [input.id, input.name, input.websiteUrl, input.logoUrl, input.countries],
      );
      return mapStreamingServiceRow(result.rows[0] as Record<string, unknown>);
    } catch (error: unknown) {
      rethrowStreamingPgConflict(error);
    }
  }

  async update(id: string, patch: UpdateStoredStreamingServicePatch): Promise<StreamingService | null> {
    const existing = await this.findById(id);
    if (!existing) return null;
    const nextLogoUrl = patch.logoUrl === undefined ? existing.logoUrl : patch.logoUrl;
    const values = [
      patch.name ?? existing.name,
      patch.websiteUrl ?? existing.websiteUrl,
      nextLogoUrl,
      patch.countries ?? existing.countries,
      patch.isActive ?? existing.isActive,
      new Date().toISOString(),
      id,
    ];
    try {
      const sql =
        'UPDATE streaming_services SET name = $1, website_url = $2, logo_url = $3, countries = $4::text[], is_active = $5, updated_at = $6 WHERE id = $7 RETURNING *';
      const result = await this.db.query(sql, values);
      return result.rows[0] ? mapStreamingServiceRow(result.rows[0] as Record<string, unknown>) : null;
    } catch (error: unknown) {
      rethrowStreamingPgConflict(error);
    }
  }

  async deleteById(id: string): Promise<boolean> {
    try {
      const result = await this.db.query('DELETE FROM streaming_services WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    } catch (error: unknown) {
      rethrowStreamingPgConflict(error);
    }
  }
}
