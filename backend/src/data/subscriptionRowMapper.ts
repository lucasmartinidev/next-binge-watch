import { AppError } from '../types/error';
import type { RenewalPeriod, SubscriptionStatus, UserSubscription } from '../types/subscription';
import { toIsoTimestamp } from './watchlistRowMapper';

const PG_UNIQUE_VIOLATION = '23505';

export function mapSubscriptionRow(row: Record<string, unknown>): UserSubscription {
  return {
    id: String(row.id),
    streamingServiceId: String(row.streaming_service_id),
    service: {
      id: String(row.streaming_service_id),
      name: String(row.service_name),
      websiteUrl: String(row.service_website_url),
      logoUrl: row.service_logo_url === null ? null : String(row.service_logo_url),
      isActive: Boolean(row.service_is_active),
    },
    status: String(row.status) as SubscriptionStatus,
    startDate: String(row.start_date),
    endDate: row.end_date === null ? null : String(row.end_date),
    renewalPeriod: String(row.renewal_period) as RenewalPeriod,
    price: row.price === null ? null : Number(row.price),
    currency: String(row.currency),
    notes: row.notes === null ? null : String(row.notes),
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export function rethrowSubscriptionPgConflict(error: unknown): never {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code
      : undefined;
  if (code === PG_UNIQUE_VIOLATION) {
    throw new AppError('CONFLICT', 'subscriptions.alreadyActive', { cause: error });
  }
  throw error;
}
