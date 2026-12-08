import { AppError } from '../types/error';
import type { AdminListStreamingServicesFilter, StreamingService } from '../types/streamingService';
import { toIsoTimestamp } from './watchlistRowMapper';

const PG_UNIQUE_VIOLATION = '23505';
const PG_FOREIGN_KEY_VIOLATION = '23503';
const PG_RESTRICT_VIOLATION = '23001';

export function mapStreamingServiceRow(row: Record<string, unknown>): StreamingService {
  const rawCountries = Array.isArray(row.countries) ? row.countries : [];
  return {
    id: String(row.id),
    name: String(row.name),
    websiteUrl: String(row.website_url),
    logoUrl: row.logo_url === null ? null : String(row.logo_url),
    countries: rawCountries.map((country) => String(country)),
    isActive: Boolean(row.is_active),
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export function buildAdminWhereClause(filter: AdminListStreamingServicesFilter): { clause: string; params: unknown[] } {
  const conditions: string[] = [];
  const params: unknown[] = [];
  if (filter.status === 'active') {
    conditions.push('is_active = TRUE');
  } else if (filter.status === 'inactive') {
    conditions.push('is_active = FALSE');
  }
  const trimmedQuery = filter.query?.trim() ?? '';
  if (trimmedQuery) {
    const escaped = trimmedQuery.replace(/[\\%_]/g, '\\$&');
    params.push(`%${escaped}%`);
    conditions.push(`name ILIKE $${params.length} ESCAPE '\\'`);
  }
  return { clause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

export function rethrowStreamingPgConflict(error: unknown): never {
  const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : undefined;
  if (code === PG_UNIQUE_VIOLATION) {
    throw new AppError('CONFLICT', 'streamingServices.nameTaken', { cause: error });
  }
  if (code === PG_FOREIGN_KEY_VIOLATION || code === PG_RESTRICT_VIOLATION) {
    throw new AppError('CONFLICT', 'streamingServices.inUse', { cause: error });
  }
  throw error;
}
