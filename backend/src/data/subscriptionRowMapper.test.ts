import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import { mapSubscriptionRow, rethrowSubscriptionPgConflict } from './subscriptionRowMapper';

describe('subscriptionRowMapper', () => {
  it('maps active joined rows with numeric string prices and logo URLs', () => {
    const active = mapSubscriptionRow({
      id: 'sub-1', streaming_service_id: 'svc-1', service_name: 'Netflix', service_website_url: 'https://www.netflix.com',
      service_logo_url: 'https://cdn.example.com/nf.png', service_is_active: true, status: 'active',
      start_date: '2026-01-15', end_date: null, renewal_period: 'monthly', price: '55.90', currency: 'BRL',
      notes: 'HD', created_at: new Date('2026-01-15T10:00:00.000Z'), updated_at: new Date('2026-01-15T10:00:00.000Z'),
    });
    expect(active).toMatchObject({
      price: 55.9, endDate: null, notes: 'HD',
      service: { logoUrl: 'https://cdn.example.com/nf.png', isActive: true },
    });
  });

  it('maps nullable columns and translates PG 23505 conflicts cleanly', () => {
    const unpriced = mapSubscriptionRow({
      id: 'sub-2', streaming_service_id: 'svc-2', service_name: 'Max', service_website_url: 'https://www.max.com',
      service_logo_url: null, service_is_active: false, status: 'inactive', start_date: '2024-01-01',
      end_date: '2024-06-01', renewal_period: 'yearly', price: null, currency: 'BRL', notes: null,
      created_at: '2024-01-01T00:00:00.000Z', updated_at: '2024-06-01T00:00:00.000Z',
    });
    expect(unpriced).toMatchObject({ price: null, endDate: '2024-06-01', notes: null, service: { logoUrl: null, isActive: false } });
    expect(() => rethrowSubscriptionPgConflict({ code: '23505' })).toThrowError(
      new AppError('CONFLICT', 'subscriptions.alreadyActive'),
    );
    const other = new Error('connection reset');
    expect(() => rethrowSubscriptionPgConflict(other)).toThrow(other);
  });
});
