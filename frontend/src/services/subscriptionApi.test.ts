import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSubscription,
  deleteSubscription,
  inactivateSubscription,
  listSubscriptions,
  updateSubscription,
} from './subscriptionApi';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const SAMPLE_SUB = {
  id: '9a7d8f12-3b2c-4e1a-9f80-112233445566',
  streamingServiceId: '550e8400-e29b-41d4-a716-446655440000',
  service: { id: '550e8400-e29b-41d4-a716-446655440000', name: 'Netflix', websiteUrl: 'https://www.netflix.com', logoUrl: null, isActive: true },
  status: 'active' as const,
  startDate: '2026-01-15',
  endDate: null,
  renewalPeriod: 'monthly' as const,
  price: 55.9,
  currency: 'BRL',
  notes: 'Standard plan',
  createdAt: '2026-12-07T22:00:00.000Z',
  updatedAt: '2026-12-07T22:00:00.000Z',
};

const SAMPLE_SUMMARY = {
  activeCount: 1,
  inactiveCount: 0,
  pricedActiveCount: 1,
  unpricedActiveCount: 0,
  estimatedMonthlySpend: 55.9,
  currency: 'BRL' as const,
  activeServiceIds: ['550e8400-e29b-41d4-a716-446655440000'],
};

describe('subscriptionApi (UT-10)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists subscriptions with optional status query filter and locale', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes({ subscriptions: [SAMPLE_SUB], summary: SAMPLE_SUMMARY }))
      .mockResolvedValueOnce(jsonRes({ subscriptions: [], summary: SAMPLE_SUMMARY }));
    const allRes = await listSubscriptions('all', 'en');
    expect(allRes.subscriptions).toHaveLength(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/subscriptions?lang=en');
    await listSubscriptions('inactive', 'pt-BR');
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('/api/subscriptions?status=inactive&lang=pt-BR');
  });

  it('sends POST, PATCH /:id, PATCH /:id/inactivate, and DELETE /:id with JSON bodies', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes({ subscription: SAMPLE_SUB }, 201))
      .mockResolvedValueOnce(jsonRes({ subscription: { ...SAMPLE_SUB, price: 69.9 } }))
      .mockResolvedValueOnce(jsonRes({ subscription: { ...SAMPLE_SUB, status: 'inactive', endDate: '2026-12-07' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const created = await createSubscription(
      { streamingServiceId: SAMPLE_SUB.streamingServiceId, startDate: '2026-01-15', renewalPeriod: 'monthly', price: 55.9 },
      'en',
    );
    expect(created.id).toBe(SAMPLE_SUB.id);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/subscriptions?lang=en');
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe('POST');
    const updated = await updateSubscription(SAMPLE_SUB.id, { price: 69.9 }, 'pt-BR');
    expect(updated.price).toBe(69.9);
    expect(fetchSpy.mock.calls[1]?.[0]).toBe(`/api/subscriptions/${SAMPLE_SUB.id}?lang=pt-BR`);
    expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe('PATCH');
    const inactivated = await inactivateSubscription(SAMPLE_SUB.id, '2026-12-07', 'en');
    expect(inactivated.status).toBe('inactive');
    expect(fetchSpy.mock.calls[2]?.[0]).toBe(`/api/subscriptions/${SAMPLE_SUB.id}/inactivate?lang=en`);
    expect(fetchSpy.mock.calls[2]?.[1]?.method).toBe('PATCH');
    await deleteSubscription(SAMPLE_SUB.id, 'pt-BR');
    expect(fetchSpy.mock.calls[3]?.[0]).toBe(`/api/subscriptions/${SAMPLE_SUB.id}?lang=pt-BR`);
    expect(fetchSpy.mock.calls[3]?.[1]?.method).toBe('DELETE');
  });
});
